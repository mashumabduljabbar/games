import { DIFFICULTY_CONFIG } from '../config/difficulty.config.js';
import { GAME_CONFIG } from '../config/game.config.js';
import { POWERUPS_CONFIG } from '../config/weapons.config.js';
import { CLASSIC_LEVELS } from '../levels/classic/classic.levels.js';
import { MODERN_LEVELS } from '../levels/modern/modern.levels.js';

const MODE_LABELS = { classic: 'Klasik', modern: 'Modern' };
const TYPE_LABELS = {
  campaign: 'Petualangan',
  survival: 'Bertahan Hidup',
  bossRush: 'Tantangan Boss',
};

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export class MenuController {
  constructor({ storage, achievementSystem = null, onStartGame, onSettingsChanged }) {
    this.storage = storage;
    this.achievementSystem = achievementSystem;
    this.onStartGame = onStartGame;
    this.onSettingsChanged = onSettingsChanged;

    this.overlay = document.getElementById('menu-overlay');
    this.panels = document.querySelectorAll('.menu-panel[data-panel]');
    this.btnContinue = document.getElementById('menu-btn-continue');
    this.offlineStatusEl = document.getElementById('offline-status');

    this._bindNavigation();
    this._bindSetupForm();
    this._bindHighScoreFilters();
    this._bindSettingsForm();
    this.refreshAll();
  }

  showResult({ completed, summary, isNewHighScore, highScore, onReplay }) {
    const titleEl = document.getElementById('result-title');
    const badgeEl = document.getElementById('result-badge');
    const detailsEl = document.getElementById('result-details');
    const replayBtn = document.getElementById('btn-result-replay');

    if (titleEl) {
      titleEl.textContent = completed ? 'MISI SELESAI!' : 'PERMAINAN BERAKHIR';
    }
    if (badgeEl) {
      badgeEl.textContent = isNewHighScore
        ? '★ REKOR BARU TERCAPAI! ★'
        : `Skor Tertinggi Kategori: ${highScore}`;
    }
    if (detailsEl) {
      const reachedLabel =
        summary.gameType === 'survival'
          ? `Gelombang ${summary.reached}`
          : summary.gameType === 'bossRush'
            ? `${summary.bossesDefeated}/8 Boss`
            : `Level ${summary.reached}`;
      detailsEl.innerHTML = `
        <div class="stat-item"><span>Skor Akhir</span><strong>${summary.score}</strong></div>
        <div class="stat-item"><span>Skor Tertinggi</span><strong>${highScore}</strong></div>
        <div class="stat-item"><span>Capaian</span><strong>${reachedLabel}</strong></div>
        <div class="stat-item"><span>Durasi</span><strong>${Math.round(summary.durationSeconds)} dtk</strong></div>
        <div class="stat-item"><span>Musuh / Boss Dikalahkan</span><strong>${summary.enemiesDestroyed} / ${summary.bossesDefeated}</strong></div>
      `;
    }
    if (replayBtn) {
      replayBtn.onclick = () => {
        this.hide();
        if (onReplay) onReplay();
      };
    }

    this.show('result');
  }

  show(panelName = 'home') {
    if (this.overlay) {
      this.overlay.classList.remove('is-hidden');
    }
    this.openPanel(panelName);
    this.refreshAll();
  }

  hide() {
    if (this.overlay) {
      this.overlay.classList.add('is-hidden');
    }
  }

  openPanel(panelName) {
    this.panels.forEach((panel) => {
      panel.classList.toggle('is-active', panel.dataset.panel === panelName);
    });
    if (panelName === 'highscores') this._renderHighScores();
    if (panelName === 'stats') this._renderStats();
    if (panelName === 'settings') this._syncSettingsInputs();
    if (panelName === 'howto') this._renderPowerUpGuide();
    if (panelName === 'galaxymap') this._renderGalaxyMap();
    if (panelName === 'achievements') this._renderAchievements();
    if (panelName === 'profile') this._renderProfileHallOfFame();
    if (panelName === 'encyclopedia') this._renderEncyclopedia();
  }

  setOfflineStatus(text) {
    if (this.offlineStatusEl) {
      this.offlineStatusEl.textContent = text;
    }
  }

  refreshAll() {
    if (this.btnContinue) {
      const hasProgress = this.storage.hasCampaignProgress();
      this.btnContinue.disabled = !hasProgress;
      this.btnContinue.style.display = hasProgress ? '' : 'none';
    }
    this._syncSettingsInputs();
    this._renderHighScores();
    this._renderStats();
    if (this._refreshLevelOptions) this._refreshLevelOptions();
  }

  _bindNavigation() {
    document.querySelectorAll('[data-open-panel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.openPanel(btn.dataset.openPanel);
      });
    });

    if (this.btnContinue) {
      this.btnContinue.addEventListener('click', () => {
        const settings = this.storage.getSettings();
        const prog = this.storage.getCampaignProgress(settings.visualMode, settings.difficulty);
        this.hide();
        this.onStartGame({
          visualMode: settings.visualMode,
          gameType: 'campaign',
          difficulty: settings.difficulty,
          levelNumber: prog.currentLevel || prog.unlockedLevel || 1,
          isContinue: true,
        });
      });
    }
  }

  _bindSetupForm() {
    const modeSel = document.getElementById('setup-mode');
    const typeSel = document.getElementById('setup-type');
    const diffSel = document.getElementById('setup-difficulty');
    const levelSel = document.getElementById('setup-level');
    const levelField = document.getElementById('setup-level-field');
    const btnLaunch = document.getElementById('btn-launch-game');

    const settings = this.storage.getSettings();
    if (modeSel) modeSel.value = settings.visualMode;
    if (diffSel) diffSel.value = settings.difficulty;

    const refreshLevelOptions = () => {
      if (!levelSel || !levelField) return;
      const mode = modeSel ? modeSel.value : 'classic';
      const type = typeSel ? typeSel.value : 'campaign';
      const diff = diffSel ? diffSel.value : 'normal';

      const showLevel = (mode === 'classic' || mode === 'modern') && type === 'campaign';
      levelField.style.display = showLevel ? '' : 'none';

      // All 18 combinations (Classic/Modern x Campaign/Survival/Boss Rush x Easy/Normal/Hard) are now playable!
      if (typeSel) {
        const survOpt = typeSel.querySelector('option[value="survival"]');
        const brOpt = typeSel.querySelector('option[value="bossRush"]');
        if (survOpt) survOpt.disabled = false;
        if (brOpt) brOpt.disabled = false;
      }

      if (!showLevel) return;

      const levels = mode === 'modern' ? MODERN_LEVELS : CLASSIC_LEVELS;
      const prog = this.storage.getCampaignProgress(mode, diff);
      const unlocked = Math.min(levels.length, prog.unlockedLevel || 1);
      const completed = new Set(prog.completedLevels || []);

      levelSel.innerHTML = levels
        .filter((lv) => lv.number <= unlocked)
        .map((lv) => {
          const mark = completed.has(lv.number) ? ' ✓' : '';
          return `<option value="${lv.number}">${lv.name} — ${lv.subtitle}${mark}</option>`;
        })
        .join('');
    };

    modeSel?.addEventListener('change', refreshLevelOptions);
    typeSel?.addEventListener('change', refreshLevelOptions);
    diffSel?.addEventListener('change', refreshLevelOptions);
    this._refreshLevelOptions = refreshLevelOptions;
    refreshLevelOptions();

    if (btnLaunch) {
      btnLaunch.addEventListener('click', () => {
        const visualMode = modeSel ? modeSel.value : 'classic';
        const gameType = typeSel ? typeSel.value : 'campaign';
        const difficulty = diffSel ? diffSel.value : 'normal';
        const levelNumber = levelSel ? Number(levelSel.value) || 1 : 1;

        this.storage.updateSettings({ visualMode, difficulty });
        if (gameType === 'campaign') {
          this.storage.setCampaignCurrentLevel(visualMode, levelNumber, difficulty);
        }

        this.hide();
        this.onStartGame({ visualMode, gameType, difficulty, levelNumber, isContinue: false });
      });
    }
  }

  _bindHighScoreFilters() {
    document.getElementById('hs-filter-mode')?.addEventListener('change', () => this._renderHighScores());
    document.getElementById('hs-filter-type')?.addEventListener('change', () => this._renderHighScores());
    document.getElementById('hs-filter-diff')?.addEventListener('change', () => this._renderHighScores());
    document.getElementById('gmap-difficulty')?.addEventListener('change', () => this._renderGalaxyMap());
    document.getElementById('ach-filter-cat')?.addEventListener('change', () => this._renderAchievements());
  }

  _renderAchievements() {
    const listEl = document.getElementById('achievements-list');
    const sumEl = document.getElementById('ach-summary');
    if (!listEl || !this.achievementSystem) return;

    const sum = this.achievementSystem.getSummary();
    if (sumEl) sumEl.textContent = `${sum.unlocked}/${sum.total} • ${sum.percent}%`;

    const cat = document.getElementById('ach-filter-cat')?.value || 'all';
    const items = this.achievementSystem.getList(cat);
    listEl.innerHTML = items
      .map(
        (a) => `<div class="score-row" style="opacity:${a.unlocked ? 1 : 0.55}">
          <span>${a.tierInfo.badge} <strong>${a.name}</strong> (${a.tierInfo.label}) — ${a.desc}</span>
          <strong>${a.unlocked ? '✓' : '🔒'}</strong>
        </div>`
      )
      .join('');
  }

  _renderProfileHallOfFame() {
    const el = document.getElementById('profile-hof-list');
    if (!el) return;
    const s = this.storage.getStats();
    const set = this.storage.getSettings();
    const ach = this.achievementSystem ? this.achievementSystem.getSummary() : { unlocked: 0, total: 40, percent: 0 };
    const classicBest = Math.max(
      this.storage.getBestScore('classic', 'campaign', 'easy'),
      this.storage.getBestScore('classic', 'campaign', 'normal'),
      this.storage.getBestScore('classic', 'campaign', 'hard')
    );
    const modernBest = Math.max(
      this.storage.getBestScore('modern', 'campaign', 'easy'),
      this.storage.getBestScore('modern', 'campaign', 'normal'),
      this.storage.getBestScore('modern', 'campaign', 'hard')
    );
    el.innerHTML = `
      <div class="stat-item"><span>Nama Pilot</span><strong>${escapeHtml(set.playerName || 'Pilot')}</strong></div>
      <div class="stat-item"><span>Total Permainan / Durasi</span><strong>${s.gamesPlayed} • ${Math.round(s.totalDurationSeconds)} dtk</strong></div>
      <div class="stat-item"><span>Classic Campaign Best</span><strong>${classicBest}</strong></div>
      <div class="stat-item"><span>Modern Campaign Best</span><strong>${modernBest}</strong></div>
      <div class="stat-item"><span>Survival Best Wave</span><strong>Gelombang ${s.highestSurvivalWave}</strong></div>
      <div class="stat-item"><span>Boss Rush Tercepat</span><strong>${s.fastestBossRushSeconds !== null ? `${s.fastestBossRushSeconds} dtk` : '-'}</strong></div>
      <div class="stat-item"><span>Total Boss Dikalahkan</span><strong>${s.bossesDefeated}</strong></div>
      <div class="stat-item"><span>Pencapaian</span><strong>${ach.unlocked}/${ach.total} (${ach.percent}%)</strong></div>
    `;
  }

  _renderEncyclopedia() {
    const el = document.getElementById('encyclopedia-list');
    if (!el) return;
    const classicRows = CLASSIC_LEVELS.map(
      (lv) => `<div class="score-row"><span><strong>[Klasik Lv ${String(lv.number).padStart(2, '0')}] ${lv.boss.name}</strong> — ${lv.subtitle}</span><small>HP ${lv.boss.maxHp} • ${lv.boss.phases.length} Fase</small></div>`
    );
    const modernRows = MODERN_LEVELS.map(
      (lv) => `<div class="score-row"><span><strong>[Modern Lv ${String(lv.number).padStart(2, '0')}] ${lv.boss.name}</strong> — ${lv.location} (${lv.chapter})</span><small>HP ${lv.boss.maxHp} • ${lv.boss.phases.length} Fase</small></div>`
    );
    el.innerHTML = [...classicRows, ...modernRows].join('');
  }

  _renderGalaxyMap() {
    const grid = document.getElementById('galaxy-map-grid');
    if (!grid) return;
    const diff = document.getElementById('gmap-difficulty')?.value || 'normal';
    const prog = this.storage.getCampaignProgress('modern', diff);
    const unlocked = prog.unlockedLevel || 1;
    const completed = new Set(prog.completedLevels || []);

    grid.innerHTML = MODERN_LEVELS.map((lv) => {
      const isLocked = lv.number > unlocked;
      const isDone = completed.has(lv.number);
      const cls = isLocked ? 'gmap-node is-locked' : isDone ? 'gmap-node is-completed' : 'gmap-node';
      const status = isLocked ? '🔒 Terkunci' : isDone ? '✓ Selesai' : '▶ Mainkan';
      return `<button type="button" class="${cls}" data-gmap-level="${lv.number}" ${isLocked ? 'disabled' : ''}>
        <small>${lv.chapter} • Lv ${String(lv.number).padStart(2, '0')}</small>
        <strong>${lv.location}</strong>
        <small>${lv.boss.name}</small>
        <small>${status}</small>
      </button>`;
    }).join('');

    grid.querySelectorAll('[data-gmap-level]:not(:disabled)').forEach((btn) => {
      btn.addEventListener('click', () => {
        const levelNumber = Number(btn.dataset.gmapLevel) || 1;
        this.storage.updateSettings({ visualMode: 'modern', difficulty: diff });
        this.storage.setCampaignCurrentLevel('modern', levelNumber, diff);
        this.hide();
        this.onStartGame({
          visualMode: 'modern',
          gameType: 'campaign',
          difficulty: diff,
          levelNumber,
          isContinue: false,
        });
      });
    });
  }

  _bindSettingsForm() {
    const map = [
      ['set-player-name', 'playerName', 'value'],
      ['set-lcd-theme', 'lcdTheme', 'value'],
      ['set-graphics-quality', 'graphicsQuality', 'value'],
      ['set-difficulty', 'difficulty', 'value'],
      ['set-touch-controls', 'touchControls', 'value'],
      ['set-mobile-scheme', 'mobileControlScheme', 'value'],
      ['set-mobile-layout', 'mobileControlLayout', 'value'],
      ['set-mobile-sensitivity', 'mobileSensitivity', 'value'],
      ['set-mobile-size', 'mobileButtonSize', 'value'],
      ['set-mobile-opacity', 'mobileButtonOpacity', 'value'],
      ['set-sfx-volume', 'sfxVolume', 'value'],
      ['set-audio', 'sfxEnabled', 'checked'],
      ['set-music', 'musicEnabled', 'checked'],
      ['set-lcd-grid', 'lcdGrid', 'checked'],
      ['set-autofire', 'autoFire', 'checked'],
      ['set-shake', 'screenShake', 'checked'],
      ['set-haptic', 'hapticEnabled', 'checked'],
      ['set-haptic-intensity', 'hapticIntensity', 'value'],
    ];

    const btnCheckUpdate = document.getElementById('btn-check-update');
    const updateStatusEl = document.getElementById('update-check-status');
    if (btnCheckUpdate && updateStatusEl) {
      btnCheckUpdate.addEventListener('click', async () => {
        if (globalThis.navigator && globalThis.navigator.onLine === false) {
          updateStatusEl.textContent = 'Offline: pemeriksaan pembaruan membutuhkan koneksi internet.';
          return;
        }
        updateStatusEl.textContent = 'Memeriksa pembaruan...';
        try {
          const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
          if (!res.ok) throw new Error('HTTP error');
          const remote = await res.json();
          if (remote.version && remote.version !== GAME_CONFIG.version) {
            updateStatusEl.textContent = `Versi baru v${remote.version} tersedia!`;
            document.getElementById('update-banner')?.classList.remove('is-hidden');
          } else {
            updateStatusEl.textContent = `Aplikasi sudah versi terbaru (v${GAME_CONFIG.version}).`;
          }
        } catch {
          updateStatusEl.textContent = 'Tidak dapat memeriksa pembaruan (offline/jaringan tidak tersedia).';
        }
      });
    }

    map.forEach(([id, key, prop]) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        const isNum = key === 'sfxVolume' || key === 'mobileSensitivity' || key === 'mobileButtonOpacity';
        const val = isNum ? Number(el[prop]) : el[prop];
        const updated = this.storage.updateSettings({ [key]: val });
        if (this.onSettingsChanged) this.onSettingsChanged(updated);
      });
    });

    const btnResetControls = document.getElementById('btn-reset-controls');
    if (btnResetControls) {
      btnResetControls.addEventListener('click', () => {
        const updated = this.storage.resetControlSettings();
        this._syncSettingsInputs();
        if (this.onSettingsChanged) this.onSettingsChanged(updated);
      });
    }

    const btnReset = document.getElementById('btn-reset-progress');
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        const ok = globalThis.confirm(
          'Hapus seluruh skor tertinggi, statistik, dan progres? Pengaturan tetap disimpan.'
        );
        if (!ok) return;
        this.storage.resetProgress();
        this.refreshAll();
      });
    }

    const btnExport = document.getElementById('btn-export-save');
    if (btnExport) {
      btnExport.addEventListener('click', () => {
        const blob = new Blob([this.storage.exportJSON()], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const today = new Date().toISOString().slice(0, 10);
        a.download = `space-impact-backup-${today}.json`;
        a.click();
        URL.revokeObjectURL(url);
      });
    }

    const inputImport = document.getElementById('input-import-save');
    if (inputImport) {
      inputImport.addEventListener('change', async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const text = await file.text();
        const ok = this.storage.importJSON(text);
        globalThis.alert(
          ok ? 'Data simpanan berhasil diimpor.' : 'File JSON tidak valid atau rusak.'
        );
        if (ok) {
          this.refreshAll();
          if (this.onSettingsChanged) this.onSettingsChanged(this.storage.getSettings());
        }
        inputImport.value = '';
      });
    }
  }

  _syncSettingsInputs() {
    const s = this.storage.getSettings();
    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val;
    };
    const setChk = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.checked = Boolean(val);
    };

    setVal('set-player-name', s.playerName || 'Pilot');
    setVal('set-lcd-theme', s.lcdTheme);
    setVal('set-graphics-quality', s.graphicsQuality || 'medium');
    setVal('set-difficulty', s.difficulty);
    setVal('set-touch-controls', s.touchControls);
    setVal('set-mobile-scheme', s.mobileControlScheme || 'dpad');
    setVal('set-mobile-layout', s.mobileControlLayout || 'right-handed');
    setVal('set-mobile-sensitivity', s.mobileSensitivity ?? 1.0);
    setVal('set-mobile-size', s.mobileButtonSize || 'normal');
    setVal('set-mobile-opacity', s.mobileButtonOpacity ?? 0.9);
    setVal('set-sfx-volume', s.sfxVolume);
    setChk('set-audio', s.sfxEnabled ?? s.audioEnabled);
    setChk('set-music', s.musicEnabled ?? true);
    setChk('set-lcd-grid', s.lcdGrid ?? true);
    setChk('set-autofire', s.autoFire ?? false);
    setChk('set-shake', s.screenShake);
    setChk('set-haptic', s.hapticEnabled ?? true);
    setVal('set-haptic-intensity', s.hapticIntensity || 'normal');
  }

  _renderPowerUpGuide() {
    const el = document.getElementById('powerup-guide-list');
    if (!el) return;
    el.innerHTML = POWERUPS_CONFIG.types
      .map(
        (item) => `<div class="score-row">
          <span><strong>[${item.short}] ${item.label}</strong> (${item.category || item.kind}) — ${item.description || ''}</span>
          <small>${item.stackPolicy || ''}</small>
        </div>`
      )
      .join('');
  }

  _renderHighScores() {
    const listEl = document.getElementById('highscores-list');
    if (!listEl) return;

    const mode = document.getElementById('hs-filter-mode')?.value || 'classic';
    const type = document.getElementById('hs-filter-type')?.value || 'campaign';
    const diff = document.getElementById('hs-filter-diff')?.value || 'normal';
    const scores = this.storage.getCategoryHighScores(mode, type, diff);

    if (scores.length === 0) {
      listEl.innerHTML = '<p class="muted-text">Belum ada skor tertinggi pada kategori ini.</p>';
      return;
    }

    listEl.innerHTML = scores
      .map((entry, idx) => {
        const status = entry.completed ? ' ✓' : '';
        return `<div class="score-row">
          <span>#${idx + 1} ${escapeHtml(entry.playerName || 'Pilot')} (${Math.round(entry.durationSeconds || 0)}d)${status}</span>
          <strong>${entry.score}</strong>
        </div>`;
      })
      .join('');
  }

  _renderStats() {
    const stats = this.storage.getStats();
    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    setTxt('stat-total-games', stats.gamesPlayed);
    setTxt('stat-total-duration', `${Math.round(stats.totalDurationSeconds)} dtk`);
    setTxt('stat-highest-score', stats.highestScore);
    setTxt('stat-total-score', stats.totalScore);
    setTxt('stat-total-enemies', `${stats.enemiesDestroyed} / ${stats.bossesDefeated}`);
    setTxt('stat-accuracy', `${stats.accuracy}%`);
    setTxt('stat-total-powerups', stats.powerUpsCollected);
    setTxt('stat-win-loss', `${stats.wins} / ${stats.losses}`);
    setTxt('stat-highest-progress', `Lv ${stats.highestClassicLevel} / Glb ${stats.highestSurvivalWave}`);
    setTxt(
      'stat-fastest-bossrush',
      stats.fastestBossRushSeconds !== null ? `${stats.fastestBossRushSeconds} dtk` : '-'
    );
    setTxt('stat-best-combo', `x${stats.bestCombo}`);
  }
}
