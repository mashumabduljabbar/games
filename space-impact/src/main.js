import { GAME_CONFIG } from './config/game.config.js';
import { getAllModernAssetPaths } from './config/assets.config.js';
import { GameEngine } from './core/GameEngine.js';
import { GAME_STATES } from './core/GameState.js';
import { InputSystem } from './systems/InputSystem.js';
import { OrientationSystem } from './systems/OrientationSystem.js';
import { PwaInstallSystem } from './systems/PwaInstallSystem.js';
import { TouchGestureGuard } from './systems/TouchGestureGuard.js';
import { StorageSystem } from './systems/StorageSystem.js';
import { HangarSystem } from './systems/HangarSystem.js';
import { ProgressionSystem } from './systems/ProgressionSystem.js';
import { ResourceSystem } from './systems/ResourceSystem.js';
import { UnitUpgradeSystem } from './systems/UnitUpgradeSystem.js';
import { MissionSystem } from './systems/MissionSystem.js';
import { CosmeticSystem } from './systems/CosmeticSystem.js';
import { UpdateSystem } from './systems/UpdateSystem.js';
import {
  RESOURCE_REWARDS,
  getEnemyCreditsReward,
  getBossCreditsReward,
  getSurvivalResourceReward,
  getAchievementResourceReward,
} from './config/upgrade.config.js';
import {
  XP_REWARDS,
  getEnemyXpReward,
  getBossXpReward,
  getSurvivalWaveXpReward,
  getAchievementXpReward,
  getDifficultyXpMultiplier,
} from './config/progression.config.js';
import { AudioSystem } from './systems/AudioSystem.js';
import { HapticSystem } from './systems/HapticSystem.js';
import { AssetManager } from './systems/AssetManager.js';
import { AssetPreloader, ASSET_PRELOAD_STATES } from './systems/AssetPreloader.js';
import { globalDialog } from './systems/DialogSystem.js';
import { BossCodexSystem } from './systems/BossCodexSystem.js';
import { BossCodexController } from './ui/BossCodexController.js';
import { AchievementSystem } from './systems/AchievementSystem.js';
import { BaseRenderer } from './renderers/BaseRenderer.js';
import { ClassicRenderer } from './renderers/ClassicRenderer.js';
import { ModernRenderer } from './renderers/ModernRenderer.js';
import { MenuController } from './ui/MenuController.js';

const canvas = document.getElementById('game-canvas');
const btnMenu = document.getElementById('btn-menu');
const btnPause = document.getElementById('btn-pause');
const btnFullscreen = document.getElementById('btn-fullscreen');
const btnOrientationLock = document.getElementById('btn-orientation-lock');
const btnRestart = document.getElementById('btn-restart');
const touchControlsEl = document.getElementById('touch-controls');
const dpadControlEl = document.getElementById('dpad-control');
const joystickBaseEl = document.getElementById('joystick-base');
const joystickKnobEl = document.getElementById('joystick-knob');
const floatingZoneEl = document.getElementById('floating-joystick-zone');
const floatingBaseEl = document.getElementById('floating-joystick-base');
const floatingKnobEl = document.getElementById('floating-joystick-knob');
const canvasFrameEl = document.getElementById('canvas-frame');
const btnBomb = document.getElementById('btn-bomb');
const bombCountBadge = document.getElementById('bomb-count-badge');
const btnSkill = document.getElementById('btn-skill');
const skillCdBadge = document.getElementById('skill-cd-badge');
const versionBadge = document.getElementById('version-badge');
const menuVersion = document.getElementById('menu-version');
const statScore = document.getElementById('stat-score');
const statFps = document.getElementById('stat-fps');
const statEntities = document.getElementById('stat-entities');
const statHits = document.getElementById('stat-hits');
const updateBanner = document.getElementById('update-banner');
const btnApplyUpdate = document.getElementById('btn-apply-update');

if (versionBadge) versionBadge.textContent = `v${GAME_CONFIG.version}`;
if (menuVersion) menuVersion.textContent = `Versi v${GAME_CONFIG.version}`;

const storage = new StorageSystem();
const hangarSystem = new HangarSystem(storage);
const progressionSystem = new ProgressionSystem(storage);
progressionSystem.runLegacyMigration();
const resourceSystem = new ResourceSystem(storage);
resourceSystem.grantStarterBonus();
const unitUpgradeSystem = new UnitUpgradeSystem({
  storage,
  resourceSystem,
  hangarSystem,
  progressionSystem,
});
const missionSystem = new MissionSystem({
  storage,
  progressionSystem,
  resourceSystem,
  hangarSystem,
  unitUpgradeSystem,
});
const cosmeticSystem = new CosmeticSystem({
  storage,
  resourceSystem,
  progressionSystem,
});
const updateSystem = new UpdateSystem({
  currentVersion: GAME_CONFIG.version,
  isGameplayActive: () => engine?.state?.current === GAME_STATES.PLAYING,
  onSaveBeforeUpdate: () => storage.save(),
});
const initialSettings = storage.getSettings();
let engine = null;
let waitingWorker = null;

const audioSystem = new AudioSystem({
  enabled: initialSettings.audioEnabled,
  sfxEnabled: initialSettings.sfxEnabled ?? initialSettings.audioEnabled,
  musicEnabled: initialSettings.musicEnabled ?? true,
  volume: initialSettings.sfxVolume,
});

const hapticSystem = new HapticSystem({
  enabled: initialSettings.hapticEnabled ?? true,
  intensity: initialSettings.hapticIntensity || 'normal',
});

const btnTestHaptic = document.getElementById('btn-test-haptic');
const hapticStatusEl = document.getElementById('haptic-support-status');
if (btnTestHaptic && hapticStatusEl) {
  if (!hapticSystem.isSupported()) {
    btnTestHaptic.disabled = true;
    hapticStatusEl.textContent = 'Getaran tidak didukung pada perangkat/browser ini.';
  } else {
    hapticStatusEl.textContent = 'Getaran didukung.';
    btnTestHaptic.addEventListener('click', () => {
      const ok = hapticSystem.test();
      hapticStatusEl.textContent = ok
        ? 'Sinyal getaran terkirim! Jika tidak terasa, cek Pengaturan HP → Suara & Getaran (aktifkan Haptik/Sentuhan & matikan Hemat Baterai).'
        : 'Browser menolak getaran (cek mode Senyap / Jangan Ganggu / Hemat Baterai).';
    });
  }
}

const assetManager = new AssetManager();
const loadingOverlayEl = document.getElementById('asset-loading-overlay');
const loadingVersionEl = document.getElementById('asset-loading-version');
const loadingFillEl = document.getElementById('asset-progress-fill');
const loadingCategoryEl = document.getElementById('asset-loading-category');
const loadingPercentEl = document.getElementById('asset-loading-percent');
const loadingCountEl = document.getElementById('asset-loading-count');
const loadingOfflineEl = document.getElementById('asset-offline-status');
const loadingErrorBoxEl = document.getElementById('asset-error-box');
const loadingErrorTextEl = document.getElementById('asset-error-text');
const btnRetryAssets = document.getElementById('btn-retry-assets');

if (loadingVersionEl) loadingVersionEl.textContent = `v${GAME_CONFIG.version}`;

function renderAssetLoadingUI(snap) {
  if (!loadingOverlayEl) return;
  const shouldShow =
    snap.state === ASSET_PRELOAD_STATES.ERROR ||
    (!snap.ready && snap.mode !== 'quick');
  loadingOverlayEl.classList.toggle('is-hidden', !shouldShow);

  if (loadingFillEl) loadingFillEl.style.width = `${snap.percent || 0}%`;
  if (loadingPercentEl) loadingPercentEl.textContent = `${snap.percent || 0}%`;
  if (loadingCategoryEl) loadingCategoryEl.textContent = snap.category || 'Memuat aset...';
  if (loadingCountEl) loadingCountEl.textContent = `${snap.loaded || 0} / ${snap.total || 0} aset terverifikasi`;
  if (loadingOfflineEl) {
    loadingOfflineEl.textContent = snap.ready
      ? 'Status Offline: Siap Dimainkan Offline'
      : 'Status Offline: Memverifikasi cache lokal...';
  }
  if (loadingErrorBoxEl) {
    const hasErr = snap.state === ASSET_PRELOAD_STATES.ERROR;
    loadingErrorBoxEl.classList.toggle('is-hidden', !hasErr);
    if (hasErr && loadingErrorTextEl) {
      const sample = (snap.failed || []).slice(0, 3).map((f) => f.category).join(', ');
      loadingErrorTextEl.textContent = `${snap.failed.length} aset gagal dimuat (${sample || 'Sprite'}). Periksa koneksi internet lalu tekan Coba Lagi.`;
    }
  }
}

const assetPreloader = new AssetPreloader({
  assetManager,
  appVersion: GAME_CONFIG.version,
  onStateChange: renderAssetLoadingUI,
});

if (btnRetryAssets) {
  btnRetryAssets.addEventListener('click', () => {
    assetPreloader.retry();
  });
}

assetPreloader.start();

const classicRenderer = new ClassicRenderer(canvas, GAME_CONFIG, {
  theme: initialSettings.lcdTheme,
  lcdGrid: initialSettings.lcdGrid ?? true,
});
const modernRenderer = new ModernRenderer(canvas, GAME_CONFIG, {
  quality: initialSettings.graphicsQuality || 'medium',
  screenShake: initialSettings.screenShake ?? true,
  assetManager,
});

function getRendererForMode(visualMode) {
  return visualMode === 'modern' ? modernRenderer : classicRenderer;
}

const inputSystem = new InputSystem({
  onPauseToggle: () => {
    if (engine) {
      engine.togglePause();
    }
  },
});

engine = new GameEngine({
  config: GAME_CONFIG,
  renderer: getRendererForMode(initialSettings.visualMode),
  inputSystem,
  unitUpgradeSystem,
});
engine.setAutoFire(initialSettings.autoFire ?? false);

function applyMobileControlSettings(settings) {
  if (!touchControlsEl) return;
  touchControlsEl.classList.remove(
    'force-show',
    'force-hide',
    'layout-left-handed',
    'size-small',
    'size-normal',
    'size-large'
  );
  if (settings.touchControls === 'always') touchControlsEl.classList.add('force-show');
  if (settings.touchControls === 'hidden') touchControlsEl.classList.add('force-hide');
  if (settings.mobileControlLayout === 'left-handed') {
    touchControlsEl.classList.add('layout-left-handed');
  }
  const sz = settings.mobileButtonSize || 'normal';
  touchControlsEl.classList.add(`size-${sz}`);
  touchControlsEl.style.setProperty('--touch-opacity', String(settings.mobileButtonOpacity ?? 0.9));

  const diameterMap = { small: 100, normal: 120, large: 140 };
  const joystickDiameter = diameterMap[sz] || 120;
  if (floatingZoneEl) {
    floatingZoneEl.style.setProperty('--floating-joystick-size', `${joystickDiameter}px`);
    floatingZoneEl.style.setProperty('--touch-opacity', String(settings.mobileButtonOpacity ?? 0.9));
    floatingZoneEl.classList.toggle('layout-left-handed', settings.mobileControlLayout === 'left-handed');
  }

  const scheme = settings.mobileControlScheme || 'floating_joystick';
  dpadControlEl?.classList.toggle('is-hidden', scheme !== 'dpad');
  joystickBaseEl?.classList.toggle('is-hidden', scheme !== 'joystick');
  floatingZoneEl?.classList.toggle('is-hidden', scheme !== 'floating_joystick');

  inputSystem.setFloatingJoystickEnabled(scheme === 'floating_joystick');
  inputSystem.setDragEnabled(scheme === 'drag' || scheme === 'drag_autofire');
  inputSystem.setSensitivity(settings.mobileSensitivity ?? 1.0);
  inputSystem.setDeadzone(settings.mobileDeadzone ?? 0.1);
  inputSystem.setJoystickMaxRadius(Math.round(joystickDiameter * 0.42));
  if (engine) {
    engine.autoFire = Boolean(settings.autoFire) || scheme === 'drag_autofire';
  }
  syncMobileDeviceClasses(settings);
}

function syncMobileDeviceClasses(settings = storage.getSettings()) {
  if (typeof document === 'undefined' || !document.body) return;
  const isTouch =
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
    (typeof window !== 'undefined' && 'ontouchstart' in window) ||
    Boolean(globalThis.window?.matchMedia?.('(pointer: coarse)')?.matches) ||
    Boolean(globalThis.window?.matchMedia?.('(hover: none)')?.matches);
  const isCompactViewport =
    typeof window !== 'undefined' && (window.innerHeight <= 600 || window.innerWidth <= 1024);
  const forceShow = settings?.touchControls === 'always';
  const forceHide = settings?.touchControls === 'hidden';

  document.body.classList.toggle('is-touch-device', Boolean(isTouch || forceShow));
  document.body.classList.toggle(
    'is-mobile-gameplay',
    Boolean(!forceHide && (isTouch || isCompactViewport || forceShow))
  );
}

applyMobileControlSettings(initialSettings);

// Unlock Web Audio API synchronously on first user interaction (browser autoplay policy)
const unlockAudioOnce = () => {
  audioSystem.unlock();
};
window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
window.addEventListener('keydown', unlockAudioOnce, { passive: true });

const achievementSystem = new AchievementSystem({ storage });
const bossCodexSystem = new BossCodexSystem({ storage, assetManager });
const bossCodexController = new BossCodexController({ codexSystem: bossCodexSystem, assetManager });

const menu = new MenuController({
  storage,
  hangarSystem,
  achievementSystem,
  progressionSystem,
  resourceSystem,
  unitUpgradeSystem,
  missionSystem,
  cosmeticSystem,
  updateSystem,
  bossCodexController,
  onStartGame: (sessionOptions) => {
    if (!assetPreloader.isReady()) {
      renderAssetLoadingUI({ ...assetPreloader.getSnapshot(), mode: 'full' });
      assetPreloader.start();
      return;
    }
    audioSystem.unlock();
    const bestScore = storage.getBestScore(
      sessionOptions.visualMode,
      sessionOptions.gameType,
      sessionOptions.difficulty
    );
    engine.setRenderer(getRendererForMode(sessionOptions.visualMode));
    engine.startGame({
      ...sessionOptions,
      bestScore,
      selectedUnitId: hangarSystem.getSelectedShipId(),
    });
    const musicTheme =
      sessionOptions.visualMode === 'modern'
        ? engine.levelSystem.currentLevel?.audioTheme || 'jotunheim'
        : 'classic';
    audioSystem.startMusic(musicTheme);
    canvas.focus?.();
  },
  onSettingsChanged: (settings) => {
    applyMobileControlSettings(settings);
    classicRenderer.setTheme(settings.lcdTheme);
    classicRenderer.setLcdGrid(settings.lcdGrid ?? true);
    modernRenderer.setQuality(settings.graphicsQuality || 'medium');
    modernRenderer.setScreenShake(settings.screenShake ?? true);
    audioSystem.setEnabled(settings.audioEnabled);
    audioSystem.setSfxEnabled(settings.sfxEnabled ?? settings.audioEnabled);
    audioSystem.setMusicEnabled(settings.musicEnabled ?? true);
    audioSystem.setVolume(settings.sfxVolume);
    hapticSystem.setEnabled(settings.hapticEnabled ?? true);
    hapticSystem.setIntensity(settings.hapticIntensity || 'normal');
    if (settings.musicEnabled && engine.state.is(GAME_STATES.PLAYING)) {
      const musicTheme =
        engine.session.visualMode === 'modern'
          ? engine.levelSystem.currentLevel?.audioTheme || 'jotunheim'
          : 'classic';
      audioSystem.startMusic(musicTheme);
    }
    engine.setAutoFire(settings.autoFire ?? false);
    engine.setRenderer(getRendererForMode(settings.visualMode));
    engine.render();
  },
});

// Wire 8-bit/Modern AudioSystem & Renderer VFX to engine events
engine.eventBus.on('player:shoot', () => {
  audioSystem.playShoot();
  if (engine.renderer === modernRenderer) {
    modernRenderer.triggerMuzzleFlash();
  }
});
engine.eventBus.on('enemy:hit', () => audioSystem.playHit());
engine.eventBus.on('shield:activated', () => {
  modernRenderer.shieldVfx?.triggerFormation();
  hapticSystem.trigger('shieldActivated');
});
engine.eventBus.on('shield:refreshed', () => {
  modernRenderer.shieldVfx?.triggerRegeneration();
  hapticSystem.trigger('shieldActivated');
});
engine.eventBus.on('shield:impact', ({ player, hitX, hitY }) => {
  if (player) {
    modernRenderer.shieldVfx?.triggerImpact(player.x, player.y, hitX, hitY, '#67e8f9', modernRenderer.quality);
    const { rx, ry } = modernRenderer.shieldVfx.getUnitShieldRadii(player);
    modernRenderer.shieldVfx?.triggerBreak(player.x, player.y, rx, ry, '#22d3ee', modernRenderer.quality);
  }
  modernRenderer.triggerShake(4, 0.14);
  hapticSystem.trigger('shieldHit');
});
let xpToastTimer = null;
function showXpToast(html, isCeremony = false) {
  const el = document.getElementById('xp-toast');
  if (!el) return;
  el.innerHTML = html;
  el.classList.remove('is-hidden');
  el.classList.toggle('is-ceremony', Boolean(isCeremony));
  if (xpToastTimer) clearTimeout(xpToastTimer);
  xpToastTimer = setTimeout(() => {
    el.classList.add('is-hidden');
    el.classList.remove('is-ceremony');
  }, isCeremony ? 4200 : 2200);
}

let runXp = null;
function ensureRunXpTracker() {
  const runId = engine.runMetrics?.runId || 'run_default';
  if (!runXp || runXp.runId !== runId) {
    const snap = progressionSystem.getSnapshot();
    runXp = {
      runId,
      levelBefore: snap.level,
      rankBefore: snap.rank,
      killXp: 0,
      bossXp: 0,
      milestoneXp: 0,
      achievementXp: 0,
      totalRunXp: 0,
      creditsEarned: 0,
      crystalsEarned: 0,
      bombsUsed: 0,
      elitesDestroyed: 0,
      newlyCompletedMissions: [],
      killSeq: 0,
      leveledUp: false,
      promoted: false,
      promotedToRank: null,
      pendingCeremony: null,
    };
  }
  return runXp;
}

function handleProgressionResult(res, { bucket = 'killXp', announceToast = false, toastLabel = '' } = {}) {
  const tracker = ensureRunXpTracker();
  if (!res || !res.awarded) return;
  tracker[bucket] = (tracker[bucket] || 0) + res.xpAdded;
  tracker.totalRunXp += res.xpAdded;

  if (res.promoted) {
    tracker.leveledUp = true;
    tracker.promoted = true;
    tracker.promotedToRank = res.newRank;
    audioSystem.playRankPromotion();
    hapticSystem.trigger('rankPromotion');
    const ceremonyHtml = `<strong>🎖️ PROMOSI PANGKAT!</strong> Lv ${res.previousLevel} → <strong>Lv ${res.newLevel}</strong> • <span style="color:${res.newRank.color}">${res.newRank.name}</span>`;
    if (engine.entities?.boss && engine.entities.boss.active) {
      tracker.pendingCeremony = ceremonyHtml;
    } else {
      showXpToast(ceremonyHtml, true);
    }
  } else if (res.leveledUp) {
    tracker.leveledUp = true;
    audioSystem.playLevelUp();
    hapticSystem.trigger('levelUp');
    const lvlHtml = `<strong>⬆️ LEVEL UP!</strong> Lv ${res.previousLevel} → <strong>Lv ${res.newLevel}</strong>`;
    if (engine.entities?.boss && engine.entities.boss.active) {
      tracker.pendingCeremony = lvlHtml;
    } else {
      showXpToast(lvlHtml, true);
    }
  } else if (announceToast && res.xpAdded > 0) {
    showXpToast(`+${res.xpAdded} XP${toastLabel ? ` • ${toastLabel}` : ''}`, false);
  }
}

engine.eventBus.on('enemy:destroyed', ({ enemy }) => {
  audioSystem.playExplosion();
  if (enemy) {
    if (engine.renderer === classicRenderer) {
      classicRenderer.spawnExplosion(enemy.x, enemy.y, 1);
    } else if (engine.renderer === modernRenderer) {
      modernRenderer.spawnExplosion(enemy.x, enemy.y, '#f97316', 14);
      modernRenderer.triggerShake(4, 0.14);
    }
    const tracker = ensureRunXpTracker();
    tracker.killSeq += 1;
    const baseXP = getEnemyXpReward(enemy);
    const isElite = baseXP >= XP_REWARDS.enemies.elite;
    const res = progressionSystem.awardXP({
      rewardId: `${tracker.runId}:kill:${tracker.killSeq}`,
      baseXP,
      difficulty: engine.session.difficulty,
      applyDifficultyMultiplier: true,
      source: 'enemy_kill',
    });
    handleProgressionResult(res, {
      bucket: 'killXp',
      announceToast: isElite,
      toastLabel: isElite ? 'Musuh Elite' : '',
    });
    const credRes = resourceSystem.earn({
      txId: `${tracker.runId}:res_kill:${tracker.killSeq}`,
      credits: getEnemyCreditsReward(enemy),
      crystals: 0,
      reason: 'enemy_kill',
    });
    if (credRes.ok) tracker.creditsEarned += credRes.creditsAdded;
    if (isElite) tracker.elitesDestroyed += 1;
  }
});
engine.eventBus.on('boss:warning', () => {
  audioSystem.stopMusic();
  audioSystem.playBossWarning();
  hapticSystem.trigger('bossWarning');
});
engine.eventBus.on('boss:spawned', (payload = {}) => {
  const bossTheme = engine.session.visualMode === 'modern' ? 'modern_boss' : 'classic_boss';
  audioSystem.startMusic(bossTheme);
  hapticSystem.trigger('bossEntrance');
  if (engine.renderer === modernRenderer) {
    modernRenderer.bossCinematic?.triggerEntrance(payload.boss || engine.entities?.boss);
  }
});
engine.eventBus.on('boss:phase', (payload = {}) => {
  audioSystem.playPhaseTransition();
  hapticSystem.trigger('bossPhase');
  if (engine.renderer === modernRenderer) {
    modernRenderer.triggerShake(8, 0.25);
    modernRenderer.bossCinematic?.triggerPhase(payload.boss || engine.entities?.boss, payload.phaseIndex || 1);
  }
});
engine.eventBus.on('boss:defeated', ({ boss }) => {
  audioSystem.stopMusic();
  audioSystem.playExplosion();
  hapticSystem.trigger('bossDefeated');
  achievementSystem.unlock('first_blood');
  if (boss?.id === 'modern_14') achievementSystem.unlock('master_of_time');
  if (boss?.id === 'modern_15') achievementSystem.unlock('god_slayer');
  if (boss) {
    if (engine.renderer === classicRenderer) {
      classicRenderer.spawnExplosion(boss.x, boss.y, 2);
    } else if (engine.renderer === modernRenderer) {
      modernRenderer.spawnExplosion(boss.x, boss.y, '#facc15', 32);
      modernRenderer.triggerShake(10, 0.35);
      modernRenderer.bossCinematic?.triggerDefeat(boss);
    }
    const tracker = ensureRunXpTracker();
    const bossLevel = engine.levelSystem?.currentLevelNumber || engine.state.bossesDefeated || 1;
    const baseXP = getBossXpReward(engine.session.visualMode, bossLevel);
    const res = progressionSystem.awardXP({
      rewardId: `${tracker.runId}:boss:${boss.id || bossLevel}:${engine.state.bossesDefeated || 1}`,
      baseXP,
      difficulty: engine.session.difficulty,
      applyDifficultyMultiplier: true,
      source: 'boss_defeated',
    });
    handleProgressionResult(res, {
      bucket: 'bossXp',
      announceToast: true,
      toastLabel: boss.name || 'Boss Dikalahkan',
    });
    const bossCredRes = resourceSystem.earn({
      txId: `${tracker.runId}:res_boss:${boss.id || bossLevel}:${engine.state.bossesDefeated || 1}`,
      credits: getBossCreditsReward(engine.session.visualMode, bossLevel),
      crystals: 0,
      reason: 'boss_defeated',
    });
    if (bossCredRes.ok) tracker.creditsEarned += bossCredRes.creditsAdded;
    if (tracker.pendingCeremony) {
      showXpToast(tracker.pendingCeremony, true);
      tracker.pendingCeremony = null;
    }
  }
});
engine.eventBus.on('powerup:collected', ({ definition }) => {
  if (definition?.kind === 'life') {
    audioSystem.playExtraLife();
    hapticSystem.trigger('extraLife');
  } else if (definition?.kind === 'heal') {
    audioSystem.playHeal();
    hapticSystem.trigger('health');
  } else if (definition?.kind === 'shield') {
    audioSystem.playShieldUp();
    hapticSystem.trigger('powerup');
  } else {
    audioSystem.playPowerUp();
    hapticSystem.trigger('powerup');
  }
});
engine.eventBus.on('shield:broken', () => {
  audioSystem.playShieldBroken();
  hapticSystem.trigger('shieldBroken');
});
engine.eventBus.on('player:hp_critical', () => {
  hapticSystem.trigger('hpCritical');
});
engine.eventBus.on('player:damaged', (res) => {
  if (res.damaged) {
    audioSystem.playDamage();
    hapticSystem.trigger('playerDamaged');
    if (engine.renderer === modernRenderer) {
      modernRenderer.triggerShake(7, 0.22);
    }
  } else if (res.absorbedByShield) {
    hapticSystem.trigger('shieldHit');
  }
});
engine.eventBus.on('weapon:megabomb', () => {
  const tracker = ensureRunXpTracker();
  tracker.bombsUsed += 1;
  audioSystem.playMegaBomb();
  hapticSystem.trigger('megaBomb');
  if (engine.renderer === modernRenderer) {
    modernRenderer.triggerShake(12, 0.35);
  }
});
engine.eventBus.on('skill:activated', () => {
  audioSystem.playPowerUp();
  hapticSystem.trigger('skillActivated');
  if (engine.renderer === modernRenderer) {
    modernRenderer.triggerShake(6, 0.18);
  }
});
engine.eventBus.on('skill:ready', () => {
  hapticSystem.trigger('skillReady');
});
engine.eventBus.on('bossRush:unlock', () => {
  audioSystem.playPowerUp();
  hapticSystem.trigger('extraLife');
});
engine.eventBus.on('ultimate:activated', () => {
  audioSystem.playMegaBomb();
  hapticSystem.trigger('ultimateActivated');
  if (engine.renderer === modernRenderer) {
    modernRenderer.triggerShake(14, 0.4);
  }
});

engine.eventBus.on('level:intro', ({ mode, level }) => {
  if (mode === 'modern' && level?.audioTheme) {
    audioSystem.startMusic(level.audioTheme);
  }
});

engine.eventBus.on('escape:start', () => {
  audioSystem.startMusic('escape');
  hapticSystem.trigger('bossDefeated');
});

engine.eventBus.on('ending:start', () => {
  audioSystem.startMusic('ending');
  hapticSystem.trigger('chapterComplete');
});

engine.eventBus.on('level:completed', ({ mode, levelNumber }) => {
  audioSystem.playLevelClear();
  const totalLevels = mode === 'modern' ? 15 : 8;
  storage.completeCampaignLevel(mode, engine.session.difficulty, levelNumber, totalLevels);
  hangarSystem.syncRetroactiveUnlocks();
  const tracker = ensureRunXpTracker();
  const lvlRes = progressionSystem.awardXP({
    rewardId: `${tracker.runId}:level:${mode}:${levelNumber}`,
    baseXP: XP_REWARDS.milestones.levelComplete,
    difficulty: engine.session.difficulty,
    applyDifficultyMultiplier: true,
    source: 'level_complete',
  });
  handleProgressionResult(lvlRes, {
    bucket: 'milestoneXp',
    announceToast: true,
    toastLabel: `Level ${levelNumber} Selesai`,
  });
  const lvlCred = resourceSystem.earn({
    txId: `${tracker.runId}:res_level:${mode}:${levelNumber}`,
    credits: RESOURCE_REWARDS.milestones.levelComplete.credits,
    crystals: RESOURCE_REWARDS.milestones.levelComplete.crystals,
    reason: `Level ${levelNumber} Complete`,
  });
  if (lvlCred.ok) {
    tracker.creditsEarned += lvlCred.creditsAdded;
    tracker.crystalsEarned += lvlCred.crystalsAdded;
  }
  if (mode === 'modern' && levelNumber % 3 === 0) {
    const chapRes = progressionSystem.awardXP({
      rewardId: `${tracker.runId}:chapter:${mode}:${Math.ceil(levelNumber / 3)}`,
      baseXP: XP_REWARDS.milestones.chapterComplete,
      difficulty: engine.session.difficulty,
      applyDifficultyMultiplier: true,
      source: 'chapter_complete',
    });
    handleProgressionResult(chapRes, {
      bucket: 'milestoneXp',
      announceToast: true,
      toastLabel: `Chapter ${Math.ceil(levelNumber / 3)} Selesai`,
    });
    const chapCred = resourceSystem.earn({
      txId: `${tracker.runId}:res_chapter:${mode}:${Math.ceil(levelNumber / 3)}`,
      credits: RESOURCE_REWARDS.milestones.chapterComplete.credits,
      crystals: RESOURCE_REWARDS.milestones.chapterComplete.crystals,
      reason: `Chapter ${Math.ceil(levelNumber / 3)} Complete`,
      recordHistory: true,
    });
    if (chapCred.ok) {
      tracker.creditsEarned += chapCred.creditsAdded;
      tracker.crystalsEarned += chapCred.crystalsAdded;
    }
  }
  menu.refreshAll();
});

function finalizeRun(summary, completed) {
  if (engine.runMetrics.runRecorded) return;
  engine.runMetrics.runRecorded = true;
  audioSystem.stopMusic();

  // Record gameplay stats once (separated from player name/score saving)
  const statResult = storage.recordGameplayStats(summary);
  const newAchievements = achievementSystem.evaluateRunSummary(summary) || [];

  const tracker = ensureRunXpTracker();
  if (summary.gameType === 'survival' && (summary.reached || 0) > 0) {
    let waveBaseTotal = 0;
    for (let w = 1; w <= summary.reached; w++) {
      waveBaseTotal += getSurvivalWaveXpReward(w);
    }
    const waveRes = progressionSystem.awardXP({
      rewardId: `${tracker.runId}:survival_waves:${summary.reached}`,
      baseXP: waveBaseTotal,
      difficulty: summary.difficulty,
      applyDifficultyMultiplier: true,
      source: 'survival_waves',
    });
    handleProgressionResult(waveRes, { bucket: 'milestoneXp', announceToast: false });
    const survResReward = getSurvivalResourceReward(summary.reached);
    const survCred = resourceSystem.earn({
      txId: `${tracker.runId}:res_survival:${summary.reached}`,
      credits: survResReward.credits,
      crystals: survResReward.crystals,
      reason: `Survival Wave ${summary.reached}`,
      recordHistory: true,
    });
    if (survCred.ok) {
      tracker.creditsEarned += survCred.creditsAdded;
      tracker.crystalsEarned += survCred.crystalsAdded;
    }
  }

  if (completed) {
    let completeKey = null;
    let completeBase = 0;
    if (summary.gameType === 'campaign' && summary.visualMode === 'classic') {
      completeKey = 'classic_campaign';
      completeBase = XP_REWARDS.milestones.classicCampaignComplete;
    } else if (summary.gameType === 'campaign' && summary.visualMode === 'modern') {
      completeKey = 'modern_campaign';
      completeBase = XP_REWARDS.milestones.modernCampaignComplete;
    } else if (summary.gameType === 'bossRush' && summary.visualMode === 'classic') {
      completeKey = 'classic_bossrush';
      completeBase = XP_REWARDS.milestones.classicBossRushComplete;
    } else if (summary.gameType === 'bossRush' && summary.visualMode === 'modern') {
      completeKey = 'modern_bossrush';
      completeBase = XP_REWARDS.milestones.modernBossRushComplete;
    }
    if (completeKey && completeBase > 0) {
      const compRes = progressionSystem.awardXP({
        rewardId: `${tracker.runId}:complete:${completeKey}`,
        baseXP: completeBase,
        difficulty: summary.difficulty,
        applyDifficultyMultiplier: true,
        source: completeKey,
      });
      handleProgressionResult(compRes, { bucket: 'milestoneXp', announceToast: false });
      const resMap = {
        classic_campaign: RESOURCE_REWARDS.milestones.classicCampaignComplete,
        modern_campaign: RESOURCE_REWARDS.milestones.modernCampaignComplete,
        classic_bossrush: RESOURCE_REWARDS.milestones.classicBossRushComplete,
        modern_bossrush: RESOURCE_REWARDS.milestones.modernBossRushComplete,
      };
      const mr = resMap[completeKey];
      if (mr) {
        const mrRes = resourceSystem.earn({
          txId: `${tracker.runId}:res_complete:${completeKey}`,
          credits: mr.credits,
          crystals: mr.crystals,
          reason: `Complete ${completeKey}`,
          recordHistory: true,
        });
        if (mrRes.ok) {
          tracker.creditsEarned += mrRes.creditsAdded;
          tracker.crystalsEarned += mrRes.crystalsAdded;
        }
      }
    }
  }

  for (const ach of newAchievements) {
    const achId = typeof ach === 'string' ? ach : ach.id;
    if (!achId) continue;
    const achRes = progressionSystem.awardXP({
      rewardId: `ach:${achId}`,
      baseXP: getAchievementXpReward(ach),
      difficulty: summary.difficulty,
      applyDifficultyMultiplier: false,
      source: 'achievement',
    });
    handleProgressionResult(achRes, { bucket: 'achievementXp', announceToast: false });
    const achReward = getAchievementResourceReward(ach);
    const achCred = resourceSystem.earn({
      txId: `ach_res:${achId}`,
      credits: achReward.credits,
      crystals: achReward.crystals,
      reason: `Achievement ${achId}`,
      recordHistory: true,
    });
    if (achCred.ok) {
      tracker.creditsEarned += achCred.creditsAdded;
      tracker.crystalsEarned += achCred.crystalsAdded;
    }
  }

  const snapAfter = progressionSystem.getSnapshot();
  const accuracyPct = summary.shotsFired > 0 ? Math.round((summary.shotsHit / summary.shotsFired) * 100) : 0;
  const startingLives = engine.difficultyConfig?.startingLives ?? 3;
  const noLifeLost = completed && (summary.livesRemaining ?? 0) >= startingLives;
  const isDefaultUnit =
    summary.selectedUnitId === 'starfighter_default' || summary.selectedUnitId === 'classic_nokia_ship';
  const missionEval = missionSystem.recordGameplayEvent(
    {
      enemiesDestroyed: summary.enemiesDestroyed || 0,
      elitesDestroyed: tracker.elitesDestroyed || 0,
      bossesDefeated: summary.bossesDefeated || 0,
      levelsCompleted: completed && summary.gameType === 'campaign' ? 1 : 0,
      bombsUsed: tracker.bombsUsed || 0,
      powerUpsCollected: summary.powerUpsCollected || 0,
      skillActivations: summary.skillActivations || 0,
      ultimateActivations: summary.ultimateActivations || 0,
      specialOrBombUses: (summary.skillActivations || 0) + (tracker.bombsUsed || 0),
      noLifeLostClears: noLifeLost ? 1 : 0,
      defaultShipWins: completed && isDefaultUnit ? 1 : 0,
      noBombWins: completed && (tracker.bombsUsed || 0) === 0 ? 1 : 0,
      speedClearWins: completed && (summary.durationSeconds || 999) < 120 ? 1 : 0,
      hardGamesPlayed: summary.difficulty === 'hard' ? 1 : 0,
      hardWins: completed && summary.difficulty === 'hard' ? 1 : 0,
      classicGamesPlayed: summary.visualMode === 'classic' ? 1 : 0,
      modernGamesPlayed: summary.visualMode === 'modern' ? 1 : 0,
      bossRushPlayed: summary.gameType === 'bossRush' ? 1 : 0,
      classicBossRushWins: completed && summary.gameType === 'bossRush' && summary.visualMode === 'classic' ? 1 : 0,
      modernBossRushWins: completed && summary.gameType === 'bossRush' && summary.visualMode === 'modern' ? 1 : 0,
      hardBossRushWins: completed && summary.gameType === 'bossRush' && summary.difficulty === 'hard' ? 1 : 0,
      highAccuracyRuns: summary.shotsFired >= 10 && accuracyPct >= 60 ? 1 : 0,
      gamesPlayed: 1,
      wins: completed ? 1 : 0,
    },
    {
      survivalWaveReached: summary.gameType === 'survival' ? summary.reached || 0 : 0,
      bestRunScore: summary.score || 0,
      bestCombo: summary.bestCombo || 0,
      bossRushDefeated: summary.gameType === 'bossRush' ? summary.bossesDefeated || 0 : 0,
      modernBossRushDefeated:
        summary.gameType === 'bossRush' && summary.visualMode === 'modern' ? summary.bossesDefeated || 0 : 0,
    }
  );
  const missionView = missionSystem.getMissionCenterView();
  progressionSystem.recordSessionSummary({
    runId: tracker.runId,
    visualMode: summary.visualMode,
    gameMode: summary.gameType,
    difficulty: summary.difficulty,
    xpEarned: tracker.totalRunXp,
    levelBefore: tracker.levelBefore,
    levelAfter: snapAfter.level,
    promotedToRankId: tracker.promotedToRank ? tracker.promotedToRank.id : null,
  });

  const xpSummary = {
    killXp: tracker.killXp,
    bossXp: tracker.bossXp,
    milestoneXp: tracker.milestoneXp,
    achievementXp: tracker.achievementXp,
    difficultyMultiplier: getDifficultyXpMultiplier(summary.difficulty),
    totalRunXp: tracker.totalRunXp,
    levelBefore: tracker.levelBefore,
    levelAfter: snapAfter.level,
    rankBefore: tracker.rankBefore,
    rankAfter: snapAfter.rank,
    leveledUp: snapAfter.level > tracker.levelBefore,
    promoted: snapAfter.rank.id !== tracker.rankBefore.id,
    isMaxLevel: snapAfter.isMaxLevel,
    progressPercent: snapAfter.progressPercent,
    currentLevelXP: snapAfter.currentLevelXP,
    nextLevelXP: snapAfter.nextLevelXP,
  };

  if (statResult.isNewHighScore) {
    audioSystem.playNewRecord();
  } else if (completed) {
    audioSystem.playLevelClear();
  } else {
    audioSystem.playGameOver();
  }

  menu.refreshAll();
  const canRetryEscape = !completed && Boolean(engine.escapeSnapshot);
  menu.showResult({
    completed,
    summary,
    isNewHighScore: statResult.isNewHighScore,
    highScore: statResult.highScore,
    newAchievements,
    xpSummary,
    resourceSummary: {
      creditsEarned: tracker.creditsEarned,
      crystalsEarned: tracker.crystalsEarned,
      balance: resourceSystem.getBalance(),
    },
    missionSummary: {
      progressedCount: missionEval.progressed.length,
      newlyCompleted: missionEval.newlyCompleted,
      claimableCount: missionView.claimableCount,
    },
    onSaveScore: (playerName) => {
      const saveRes = storage.saveScoreEntry({ ...summary, playerName });
      if (saveRes.ok) {
        menu.refreshAll();
      }
      return saveRes;
    },
    onReplay: () => {
      if (canRetryEscape) {
        engine.retryEscape();
      } else {
        engine.restartGame();
      }
    },
  });
}

engine.eventBus.on('campaign:victory', (summary) => finalizeRun(summary, true));
engine.eventBus.on('player:gameover', (summary) => finalizeRun(summary, false));

// Attach keyboard & touch controls
inputSystem.attachKeyboard(window, document);

const touchButtons = document.querySelectorAll('.touch-btn[data-action]');
touchButtons.forEach((button) => {
  const action = button.dataset.action;
  if (action) {
    inputSystem.bindTouchButton(button, action);
  }
});
inputSystem.bindCircularDPad(dpadControlEl);
inputSystem.bindJoystick(joystickBaseEl, joystickKnobEl);
inputSystem.bindTouchDrag(canvas);

const orientationModal = document.getElementById('orientation-modal');
const orientationModalStatus = document.getElementById('orientation-modal-status');
const btnOrientationClose = document.getElementById('btn-orientation-close');

function handleResize() {
  syncMobileDeviceClasses();
  if (engine?.renderer) {
    engine.renderer.resize();
    engine.render();
  }
}

// Responsive OrientationSystem (initialized BEFORE syncOrientationButton to prevent TDZ crash)
const orientationSystem = new OrientationSystem({
  preference: initialSettings.orientationPreference || 'auto',
  onChange: () => {
    // Clear any stuck touch pointers during rotation without resetting gameplay state
    inputSystem.reset();
    handleResize();
  },
});
orientationSystem.attach();

if (typeof ResizeObserver !== 'undefined' && canvasFrameEl) {
  const frameObserver = new ResizeObserver(() => {
    if (engine?.renderer) {
      engine.renderer.resize();
      engine.render();
    }
  });
  frameObserver.observe(canvasFrameEl);
}

if (btnFullscreen && orientationSystem.isFullscreenSupported()) {
  btnFullscreen.style.display = '';
  btnFullscreen.addEventListener('click', () => {
    orientationSystem.toggleFullscreen(document.documentElement);
  });
}

function syncOrientationButton() {
  if (!btnOrientationLock) return;
  const label = orientationSystem.getLockStatusLabel();
  btnOrientationLock.title = `Orientasi Layar: ${label}`;
  btnOrientationLock.textContent = orientationSystem.getShortBadge();
  if (orientationModalStatus) {
    orientationModalStatus.textContent = `Status aktif: ${label}`;
  }
}

syncOrientationButton();

if (btnOrientationLock) {
  btnOrientationLock.addEventListener('click', () => {
    syncOrientationButton();
    if (orientationModal) {
      orientationModal.classList.remove('is-hidden');
    }
  });
}

if (btnOrientationClose && orientationModal) {
  btnOrientationClose.addEventListener('click', () => {
    orientationModal.classList.add('is-hidden');
  });
}

if (orientationModal) {
  orientationModal.querySelectorAll('[data-orient-choice]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const choice = btn.dataset.orientChoice || 'auto';
      // Reset held touch inputs before orientation change to prevent stuck movement
      inputSystem.reset?.();
      await orientationSystem.applyOrientationPreference(choice, { allowFullscreenAttempt: true });
      inputSystem.setVirtualRotationDegrees(orientationSystem.state.virtualRotationDegrees || 0);
      storage.updateSettings({ orientationPreference: choice });
      syncOrientationButton();
      orientationModal.classList.add('is-hidden');
    });
  });
}

// Sync UI buttons with game state
function syncControls(state) {
  if (btnPause) {
    btnPause.disabled = state !== GAME_STATES.PLAYING && state !== GAME_STATES.PAUSED;
    btnPause.textContent = state === GAME_STATES.PAUSED ? 'Lanjutkan' : 'Jeda';
  }
}

function openPauseOverlay() {
  const isModernBossRush = Boolean(engine.bossRush && engine.bossRush.active);
  const currentUnitName = engine.player.shipConfig?.name || 'Starfighter Mk.I';
  const totalBosses = engine.levelSystem?.expandedBossRush ? 20 : 15;
  const bossNum = Math.min(totalBosses, (engine.state.bossesDefeated || 0) + 1);

  const getUnitsForCurrentMode = () => {
    if (isModernBossRush) {
      return engine.bossRush.getAllUnitsWithSessionStatus();
    }
    const activeId = engine.session?.selectedUnitId || 'starfighter_default';
    return hangarSystem.getAllUnitsWithStatus(storage).map((u) => ({
      ...u,
      active: u.id === activeId,
    }));
  };

  const units = getUnitsForCurrentMode();
  const unlockedCount = units.filter((u) => u.unlocked).length;

  menu.showPauseMenu({
    isModernBossRush,
    canSwap: true,
    currentUnitName,
    bossProgress: isModernBossRush ? `Boss ${bossNum}/${totalBosses}` : `Level ${engine.levelSystem?.currentLevelNumber || 1}`,
    unlockedCount,
    totalCount: units.length || 21,
    onResume: () => {
      if (engine.state.is(GAME_STATES.PAUSED)) {
        engine.togglePause();
      }
    },
    onOpenSwap: () => {
      const latestUnits = getUnitsForCurrentMode();
      menu.showBossRushSwap({
        units: latestUnits,
        currentUnitName: engine.player.shipConfig?.name || 'Starfighter Mk.I',
        onSelectUnit: (unitId) => {
          const res = engine.swapUnitUniversal(unitId, { useBossRushRules: isModernBossRush });
          if (res.ok) {
            audioSystem.playPowerUp();
            updateDebugHud();
            openPauseOverlay();
          }
        },
        onBack: () => openPauseOverlay(),
      });
    },
    onQuit: () => {
      engine.stopLoop();
      engine.state.setState(GAME_STATES.IDLE);
      audioSystem.stopMusic();
      menu.show('home');
    },
  });
}

engine.eventBus.on('state:change', ({ current }) => {
  syncControls(current);
  const isPlaying = current === GAME_STATES.PLAYING;
  const isInGameplaySession = isPlaying || current === GAME_STATES.PAUSED;
  document.body.classList.toggle('is-playing', isPlaying);
  document.body.classList.toggle('is-gameplay-active', isInGameplaySession);
  syncMobileDeviceClasses();
  handleResize();
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => handleResize());
  }
  if (current === GAME_STATES.PAUSED) {
    audioSystem.stopMusic();
    hapticSystem.stop();
    openPauseOverlay();
  } else if (current === GAME_STATES.IDLE) {
    audioSystem.stopMusic();
    hapticSystem.stop();
  } else if (current === GAME_STATES.PLAYING) {
    menu.hide();
    const theme = engine.entities.boss
      ? engine.session.visualMode === 'modern'
        ? 'modern_boss'
        : 'classic_boss'
      : engine.session.visualMode === 'modern'
        ? engine.levelSystem.currentLevel?.audioTheme || 'jotunheim'
        : 'classic';
    audioSystem.startMusic(theme);
  }
});

// Throttled debug HUD updates
let lastHudUpdate = 0;
function updateDebugHud() {
  const now = performance.now();
  if (now - lastHudUpdate < 200) return;
  lastHudUpdate = now;

  const stats = engine.getDebugStats();
  if (statScore) statScore.textContent = String(stats.score);
  if (statFps) statFps.textContent = String(stats.fps);
  if (statEntities) statEntities.textContent = String(stats.entities);
  if (statHits) statHits.textContent = String(stats.hits);
  if (bombCountBadge) bombCountBadge.textContent = `×${stats.bombs}`;
  if (btnBomb) {
    const empty = stats.bombs <= 0;
    btnBomb.disabled = empty;
    btnBomb.classList.toggle('is-empty', empty);
    const hud = engine.characterCombat.getHudState(engine.player);
    const lbl = btnBomb.querySelector('.btn-label');
    const bombIcon = document.getElementById('bomb-btn-icon');
    if (hud) {
      if (lbl) lbl.textContent = 'ULT';
      if (bombIcon && hud.ultimateIcon && bombIcon.getAttribute('src') !== hud.ultimateIcon) {
        bombIcon.setAttribute('src', hud.ultimateIcon);
      }
      btnBomb.title = `${hud.ultimateName} (×${stats.bombs})`;
      btnBomb.setAttribute('aria-label', `${hud.ultimateName}, amunisi ${stats.bombs}`);
    } else {
      if (lbl) lbl.textContent = 'BOM';
      if (bombIcon && bombIcon.getAttribute('src') !== './assets/ui/mobile/icon-bomb.png') {
        bombIcon.setAttribute('src', './assets/ui/mobile/icon-bomb.png');
      }
      btnBomb.title = `Mega Bomb (×${stats.bombs})`;
      btnBomb.setAttribute('aria-label', `Mega Bomb, amunisi ${stats.bombs}`);
    }
  }
  if (btnSkill) {
    const hud = engine.characterCombat.getHudState(engine.player);
    if (hud) {
      btnSkill.style.display = '';
      btnSkill.disabled = !hud.skillReady;
      btnSkill.classList.toggle('is-empty', !hud.skillReady);
      btnSkill.classList.toggle('is-ready-glow', hud.skillReady);
      btnSkill.title = `${hud.skillName}${hud.skillCooldown > 0 ? ` (${hud.skillCooldown}d)` : ' (Siap)'}`;
      btnSkill.setAttribute('aria-label', `${hud.skillName}${hud.skillCooldown > 0 ? `, cooldown ${hud.skillCooldown} detik` : ', siap digunakan'}`);
      const skillIcon = document.getElementById('skill-btn-icon');
      if (skillIcon && hud.skillIcon && skillIcon.getAttribute('src') !== hud.skillIcon) {
        skillIcon.setAttribute('src', hud.skillIcon);
      }
      const cdRing = document.getElementById('skill-cd-ring');
      if (cdRing) {
        const maxCd = Math.max(1, hud.skillCooldownMax || 12);
        const pct = hud.skillReady ? 100 : Math.max(0, Math.min(100, Math.round((1 - hud.skillCooldown / maxCd) * 100)));
        cdRing.style.setProperty('--cd-pct', `${pct}%`);
      }
      if (skillCdBadge) {
        skillCdBadge.textContent = hud.skillActive > 0
          ? `${hud.skillActive}d!`
          : hud.skillCooldown > 0
            ? `${hud.skillCooldown}d`
            : 'SIAP';
      }
    } else {
      btnSkill.style.display = 'none';
    }
  }
}

engine.eventBus.on('engine:tick', updateDebugHud);

if (btnMenu) {
  btnMenu.addEventListener('click', () => {
    if (engine.state.is(GAME_STATES.PLAYING)) {
      engine.pauseGame();
    }
    menu.show('home');
  });
}

if (btnPause) {
  btnPause.addEventListener('click', () => {
    engine.togglePause();
  });
}

if (btnRestart) {
  btnRestart.addEventListener('click', () => {
    menu.hide();
    engine.restartGame();
  });
}

// Auto-pause & suspend audio when tab becomes inactive
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (engine.state.is(GAME_STATES.PLAYING)) {
      engine.pauseGame();
    }
    audioSystem.suspend();
    hapticSystem.stop();
  } else {
    audioSystem.resume();
  }
});

// PWA Service Worker registration with safe update flow & dynamic offline readiness (v1.11.7)
const btnRetryOffline = document.getElementById('btn-retry-offline');
const offlineIndicatorEl = document.getElementById('offline-status');

function setOfflineFooter(stateObj, { showRetry = false } = {}) {
  const payload =
    typeof stateObj === 'string'
      ? { state: 'checking', label: stateObj }
      : stateObj;
  menu.setOfflineStatus(payload);
  if (btnRetryOffline) {
    btnRetryOffline.classList.toggle('is-hidden', !showRetry);
  }
}

if (offlineIndicatorEl) {
  offlineIndicatorEl.addEventListener('click', () => {
    menu.openPanel('settings');
    const diagPanel = document.getElementById('app-diagnostics-panel');
    diagPanel?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
  });
}

let _pendingOfflineRecovery = false;

async function verifyOfflineReadiness(registration, { autoRecover = true } = {}) {
  setOfflineFooter({ state: 'validating', label: 'Memvalidasi Aset' }, { showRetry: false });

  try {
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      if (est.quota && est.usage && est.quota - est.usage < 2 * 1024 * 1024) {
        updateSystem.state.lastError = 'Penyimpanan perangkat tidak mencukupi untuk cache offline.';
        setOfflineFooter({ state: 'error', label: 'Penyimpanan Tidak Mencukupi' }, { showRetry: true });
        return;
      }
    }
  } catch {
    // ignore storage estimate error
  }

  if (registration?.waiting) {
    setOfflineFooter({ state: 'updating', label: 'Memperbarui', percent: 90 }, { showRetry: false });
    return;
  }

  const diag = await updateSystem.getDiagnostics();
  if (diag.totalAssetsCount > 0 && diag.missingAssetsCount === 0 && diag.swVersion === GAME_CONFIG.version) {
    _pendingOfflineRecovery = false;
    setOfflineFooter({ state: 'ready', label: 'Siap Offline' }, { showRetry: false });
    return;
  }

  if (diag.totalAssetsCount > 0 && diag.missingAssetsCount > 0) {
    const pct = diag.percent ?? Math.round((diag.cachedAssetsCount / Math.max(1, diag.totalAssetsCount)) * 100);
    if (registration?.installing) {
      setOfflineFooter({ state: 'downloading', label: 'Mengunduh Aset', percent: pct }, { showRetry: false });
      return;
    }
    if (!navigator.onLine) {
      _pendingOfflineRecovery = true;
      setOfflineFooter({ state: 'incomplete', label: 'Unduhan Tertunda' }, { showRetry: true });
      return;
    }
    if (autoRecover) {
      setOfflineFooter({ state: 'downloading', label: 'Mengunduh Aset', percent: pct }, { showRetry: false });
      const rec = await updateSystem.recoverMissingAssets();
      if (rec?.ok && rec.data?.missingCount === 0) {
        _pendingOfflineRecovery = false;
        setOfflineFooter({ state: 'ready', label: 'Siap Offline' }, { showRetry: false });
        return;
      }
      if (rec?.data?.failedAssets?.some((f) => f.reason === 'QUOTA_EXCEEDED')) {
        setOfflineFooter({ state: 'error', label: 'Penyimpanan Tidak Mencukupi' }, { showRetry: true });
        return;
      }
    }
    _pendingOfflineRecovery = true;
    setOfflineFooter({ state: 'incomplete', label: 'Offline Belum Siap' }, { showRetry: true });
    return;
  }

  updateSystem.state.lastError = 'Cache offline belum tervalidasi.';
  setOfflineFooter({ state: 'error', label: 'Offline Belum Siap' }, { showRetry: true });
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    setOfflineFooter({ state: 'unsupported', label: 'Mode Offline Tidak Didukung' }, { showRetry: false });
    return;
  }

  setOfflineFooter({ state: 'checking', label: 'Memeriksa' }, { showRetry: false });

  const readyTimeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('SW_READY_TIMEOUT')), 8000)
  );

  navigator.serviceWorker
    .register('./sw.js', { scope: './' })
    .then((registration) => {
      updateSystem.attachRegistration(registration);

      if (registration.waiting) {
        waitingWorker = registration.waiting;
        updateBanner?.classList.remove('is-hidden');
      }

      if (registration.installing) {
        setOfflineFooter({ state: 'downloading', label: 'Menyiapkan Aset', percent: 15 }, { showRetry: false });
      }

      registration.addEventListener('updatefound', () => {
        const nextWorker = registration.installing;
        if (!nextWorker) return;
        setOfflineFooter({ state: 'downloading', label: 'Menyiapkan Aset', percent: 25 }, { showRetry: false });
        nextWorker.addEventListener('statechange', () => {
          if (nextWorker.state === 'installed' && navigator.serviceWorker.controller) {
            waitingWorker = nextWorker;
            updateBanner?.classList.remove('is-hidden');
            setOfflineFooter({ state: 'updating', label: 'Memperbarui', percent: 95 }, { showRetry: false });
          } else if (nextWorker.state === 'activated') {
            verifyOfflineReadiness(registration);
          } else if (nextWorker.state === 'redundant') {
            updateSystem.state.lastError = 'Instalasi Service Worker dibatalkan (redundant).';
            setOfflineFooter({ state: 'error', label: 'Coba Lagi' }, { showRetry: true });
          }
        });
      });

      return Promise.race([navigator.serviceWorker.ready, readyTimeout]).then(() => registration);
    })
    .then((registration) => verifyOfflineReadiness(registration))
    .catch((err) => {
      // Do not falsely fail if a worker is still actively installing
      if (updateSystem.registration?.installing) {
        setOfflineFooter({ state: 'downloading', label: 'Menyiapkan Aset', percent: 50 }, { showRetry: false });
        return;
      }
      updateSystem.state.lastError = err?.message || 'Gagal menyiapkan mode offline';
      const label =
        err?.name === 'QuotaExceededError'
          ? 'Penyimpanan Penuh'
          : 'Coba Lagi';
      setOfflineFooter({ state: 'error', label }, { showRetry: true });
    });

  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing || updateSystem._reloading) return;
    refreshing = true;
    window.location.reload();
  });
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data?.type === 'CACHE_RECOVERY_PROGRESS' && event.data?.data) {
      const p = event.data.data;
      if (p.phase === 'downloading') {
        setOfflineFooter({ state: 'downloading', label: 'Mengunduh Aset', percent: p.percent ?? 0 }, { showRetry: false });
      } else if (p.phase === 'validating') {
        setOfflineFooter({ state: 'validating', label: 'Memvalidasi Aset' }, { showRetry: false });
      } else if (p.phase === 'quota_exceeded') {
        setOfflineFooter({ state: 'error', label: 'Penyimpanan Tidak Mencukupi' }, { showRetry: true });
      } else if (p.phase === 'complete' && p.missingCount === 0) {
        _pendingOfflineRecovery = false;
        setOfflineFooter({ state: 'ready', label: 'Siap Offline' }, { showRetry: false });
      }
    }
  });

  window.addEventListener('online', () => {
    if (_pendingOfflineRecovery && updateSystem.registration) {
      verifyOfflineReadiness(updateSystem.registration, { autoRecover: true });
    }
  });

  window.addEventListener('offline', () => {
    if (_pendingOfflineRecovery) {
      setOfflineFooter({ state: 'incomplete', label: 'Unduhan Tertunda' }, { showRetry: true });
    }
  });
}

if (btnRetryOffline) {
  btnRetryOffline.textContent = 'Lanjutkan Unduhan';
  btnRetryOffline.addEventListener('click', () => {
    if (updateSystem.registration?.active) {
      verifyOfflineReadiness(updateSystem.registration, { autoRecover: true });
    } else {
      registerServiceWorker();
    }
  });
}

if (btnApplyUpdate) {
  btnApplyUpdate.addEventListener('click', async () => {
    if (engine.state.is(GAME_STATES.PLAYING)) {
      engine.pauseGame();
    }
    btnApplyUpdate.disabled = true;
    btnApplyUpdate.textContent = 'Memperbarui...';
    const result = await updateSystem.applyUpdate();
    if (!result?.ok) {
      btnApplyUpdate.disabled = false;
      btnApplyUpdate.textContent = 'Coba Lagi';
      setOfflineFooter(updateSystem.getState().message || 'Gagal menerapkan pembaruan', { showRetry: true });
    }
  });
}

const btnExitApp = document.getElementById('btn-exit-app');
const btnInstallPwa = document.getElementById('btn-install-pwa');
const iosInstallModal = document.getElementById('ios-install-modal');
const btnCloseIosInstall = document.getElementById('btn-close-ios-install');
const btnPreviewControls = document.getElementById('btn-preview-controls');

inputSystem.bindFloatingJoystick(floatingZoneEl, floatingBaseEl, floatingKnobEl);

const gestureGuard = new TouchGestureGuard({
  gameplayElements: [canvasFrameEl, canvas, touchControlsEl, floatingZoneEl],
  isGameplayActive: () => engine.state.is(GAME_STATES.PLAYING),
});
gestureGuard.attach();

const pwaInstallSystem = new PwaInstallSystem({
  installButton: btnInstallPwa,
  iosModal: iosInstallModal,
  onStatusChange: () => {
    // Keep footer dedicated to dynamic offline readiness state (v1.11.7 Section 14)
  },
});
pwaInstallSystem.init();

if (btnCloseIosInstall) {
  btnCloseIosInstall.addEventListener('click', () => {
    pwaInstallSystem.closeIosGuide();
  });
}

if (iosInstallModal) {
  iosInstallModal.addEventListener('click', (e) => {
    if (e.target === iosInstallModal) {
      pwaInstallSystem.closeIosGuide();
    }
  });
}

if (btnPreviewControls) {
  btnPreviewControls.addEventListener('click', () => {
    const active = document.body.classList.toggle('preview-controls-mode');
    btnPreviewControls.textContent = active ? '✕ Tutup Preview' : '👁 Preview Kontrol';
    if (active) {
      touchControlsEl?.classList.add('force-show');
    } else {
      applyMobileControlSettings(storage.getSettings());
    }
  });
}
if (btnExitApp) {
  btnExitApp.addEventListener('click', async () => {
    if (engine.state.is(GAME_STATES.PLAYING)) {
      const ok = await globalDialog.confirm(
        'Keluar dari Permainan?',
        'Audio dan simulasi permainan saat ini akan dihentikan.',
        { confirmText: 'Ya, Keluar', cancelText: 'Batal' }
      );
      if (!ok) return;
      engine.pauseGame();
    }
    audioSystem.stopMusic();
    hapticSystem.stop();
    inputSystem.reset();
    await globalDialog.info(
      'Progres Tersimpan Aman',
      'Progres lokal Anda aman. Anda dapat menutup tab atau aplikasi PWA ini dari browser/perangkat.'
    );
  });
}

syncControls(engine.state.current);
handleResize();
engine.startLoop();
registerServiceWorker();

window.__SPACE_IMPACT__ = {
  engine,
  inputSystem,
  orientationSystem,
  assetPreloader,
  classicRenderer,
  modernRenderer,
  audioSystem,
  storage,
  menu,
  GAME_CONFIG,
};
