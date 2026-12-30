import { DIFFICULTY_CONFIG } from '../config/difficulty.config.js';
import { GAME_CONFIG } from '../config/game.config.js';
import { POWERUPS_CONFIG } from '../config/weapons.config.js';
import { CLASSIC_LEVELS } from '../levels/classic/classic.levels.js';
import { MODERN_LEVELS } from '../levels/modern/modern.levels.js';
import { getShipConfig } from '../config/ships.config.js';
import { getCharacterCombatConfig } from '../config/character-combat.config.js';
import {
  UPGRADE_ATTRIBUTES,
  getMaxUpgradeLevelForPlayerLevel,
} from '../config/upgrade.config.js';
import { formatCountdown } from '../systems/CalendarSystem.js';
import { MISSION_STATUS } from '../config/missions.config.js';
import { getBossRushVariant } from '../config/boss-attacks.config.js';
import { globalDialog } from '../systems/DialogSystem.js';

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
  constructor({
    storage,
    hangarSystem = null,
    achievementSystem = null,
    progressionSystem = null,
    resourceSystem = null,
    unitUpgradeSystem = null,
    missionSystem = null,
    cosmeticSystem = null,
    updateSystem = null,
    bossCodexController = null,
    onStartGame,
    onSettingsChanged,
  }) {
    this.storage = storage;
    this.hangarSystem = hangarSystem;
    this.achievementSystem = achievementSystem;
    this.progressionSystem = progressionSystem;
    this.resourceSystem = resourceSystem;
    this.unitUpgradeSystem = unitUpgradeSystem;
    this.missionSystem = missionSystem;
    this.cosmeticSystem = cosmeticSystem;
    this.updateSystem = updateSystem;
    this.bossCodexController = bossCodexController;
    this._workshopUnitId = null;
    this._missionTab = 'daily';
    this._shopCategory = 'skin';
    this.onStartGame = onStartGame;
    this.onSettingsChanged = onSettingsChanged;

    this.overlay = document.getElementById('menu-overlay');
    this.panels = document.querySelectorAll('.menu-panel[data-panel]');
    this.btnContinue = document.getElementById('menu-btn-continue');
    this.offlineStatusEl = document.getElementById('offline-status');

    this._historyPage = 1;
    this._hangarTab = 'ships';
    this._bindNavigation();
    this._bindSetupForm();
    this._bindHighScoreFilters();
    this._bindHistoryControls();
    this._bindSettingsForm();
    this.refreshAll();
  }

  showResult({
    completed,
    summary,
    isNewHighScore,
    highScore,
    newAchievements = [],
    xpSummary = null,
    resourceSummary = null,
    missionSummary = null,
    onSaveScore,
    onReplay,
  }) {
    const titleEl = document.getElementById('result-title');
    const badgeEl = document.getElementById('result-badge');
    const detailsEl = document.getElementById('result-details');
    const achEl = document.getElementById('result-achievements');
    const nameInput = document.getElementById('result-player-name');
    const saveStatusEl = document.getElementById('result-save-status');
    const saveBtn = document.getElementById('btn-result-save');
    const replayBtn = document.getElementById('btn-result-replay');
    const hsBtn = document.getElementById('btn-result-highscores');
    const histBtn = document.getElementById('btn-result-history');
    const homeBtn = document.getElementById('btn-result-home');

    const modeLabel = MODE_LABELS[summary.visualMode] || 'Klasik';
    const typeLabel =
      summary.gameType === 'bossRush' && summary.visualMode === 'modern' && summary.bossRushVariant
        ? getBossRushVariant(summary.bossRushVariant).label
        : TYPE_LABELS[summary.gameType] || 'Petualangan';
    const diffLabel =
      summary.difficulty === 'easy' ? 'Mudah' : summary.difficulty === 'hard' ? 'Sulit' : 'Normal';
    const totalBosses =
      summary.visualMode === 'modern'
        ? getBossRushVariant(summary.bossRushVariant).bossCount
        : 8;
    const reachedLabel =
      summary.gameType === 'survival'
        ? `Gelombang ${summary.reached}`
        : summary.gameType === 'bossRush'
          ? `${summary.bossesDefeated}/${totalBosses} Boss`
          : `Level ${summary.reached}`;
    const accuracy =
      summary.shotsFired > 0 ? Math.round((summary.shotsHit / summary.shotsFired) * 100) : 0;

    if (titleEl) {
      titleEl.textContent = completed ? 'MISI SELESAI!' : 'PERMAINAN BERAKHIR';
    }
    if (badgeEl) {
      badgeEl.textContent = isNewHighScore
        ? '★ REKOR BARU TERCAPAI! ★'
        : `Skor Tertinggi Kategori: ${highScore}`;
    }
    if (detailsEl) {
      detailsEl.innerHTML = `
        <div class="stat-item"><span>Skor Akhir</span><strong>${summary.score}</strong></div>
        <div class="stat-item"><span>Mode &amp; Jenis</span><strong>${modeLabel} • ${typeLabel}</strong></div>
        <div class="stat-item"><span>Kesulitan</span><strong>${diffLabel}</strong></div>
        <div class="stat-item"><span>Capaian</span><strong>${reachedLabel}</strong></div>
        <div class="stat-item"><span>Musuh / Boss</span><strong>${summary.enemiesDestroyed} / ${summary.bossesDefeated}</strong></div>
        <div class="stat-item"><span>Durasi</span><strong>${Math.round(summary.durationSeconds)} dtk</strong></div>
        <div class="stat-item"><span>Akurasi / Combo</span><strong>${accuracy}% • x${summary.bestCombo || 1}</strong></div>
        ${
          summary.combatRanking
            ? `<div class="stat-item"><span>Peringkat Tempur</span><strong>Grade ${escapeHtml(summary.combatRanking.grade)} (${escapeHtml(summary.combatRanking.label)})</strong></div>`
            : ''
        }
      `;
    }
    const xpBoxEl = document.getElementById('result-xp-box');
    if (xpBoxEl) {
      if (xpSummary) {
        const promoBanner = xpSummary.promoted
          ? `<div class="xp-ceremony-banner">🎖️ <strong>PROMOSI PANGKAT!</strong> <img src="${xpSummary.rankBefore.badgePath}" alt="" class="rank-badge-xs"> ${escapeHtml(xpSummary.rankBefore.name)} → <img src="${xpSummary.rankAfter.badgePath}" alt="" class="rank-badge-xs"> <strong style="color:${xpSummary.rankAfter.color}">${escapeHtml(xpSummary.rankAfter.name)}</strong></div>`
          : xpSummary.leveledUp
            ? `<div class="xp-ceremony-banner">⬆️ <strong>LEVEL UP!</strong> Lv ${xpSummary.levelBefore} → <strong>Lv ${xpSummary.levelAfter}</strong></div>`
            : '';
        const progressLabel = xpSummary.isMaxLevel
          ? 'MAX LEVEL (100)'
          : `${xpSummary.currentLevelXP.toLocaleString('id-ID')} / ${xpSummary.nextLevelXP.toLocaleString('id-ID')} XP (${xpSummary.progressPercent}%)`;
        xpBoxEl.innerHTML = `
          ${promoBanner}
          <div class="xp-summary-head">
            <span><strong>+${xpSummary.totalRunXp.toLocaleString('id-ID')} XP</strong> (Kesulitan ×${xpSummary.difficultyMultiplier.toFixed(2)})</span>
            <span>Lv ${xpSummary.levelBefore} → <strong>Lv ${xpSummary.levelAfter}</strong></span>
          </div>
          <div class="xp-bar-track"><div class="xp-bar-fill" style="width:${xpSummary.progressPercent}%"></div></div>
          <div class="xp-breakdown-row">
            <span>Kill: +${xpSummary.killXp}</span>
            <span>Boss: +${xpSummary.bossXp}</span>
            <span>Misi/Wave: +${xpSummary.milestoneXp}</span>
            <span>Ach: +${xpSummary.achievementXp}</span>
            <span>${progressLabel}</span>
          </div>
          ${
            resourceSummary
              ? `<div class="xp-breakdown-row" style="margin-top:6px;border-top:1px solid rgba(148,163,184,0.2);padding-top:6px;">
                  <span>🪙 Galactic Credits: <strong>+${resourceSummary.creditsEarned.toLocaleString('id-ID')}</strong></span>
                  <span>💎 Cosmic Crystal: <strong>+${resourceSummary.crystalsEarned}</strong></span>
                  <span>Saldo: 🪙 ${resourceSummary.balance.credits.toLocaleString('id-ID')} • 💎 ${resourceSummary.balance.crystals}</span>
                </div>`
              : ''
          }
          ${
            missionSummary && (missionSummary.progressedCount > 0 || missionSummary.newlyCompleted.length > 0 || missionSummary.claimableCount > 0)
              ? `<div class="xp-breakdown-row" style="margin-top:4px;">
                  <span>📋 Progres Misi: <strong>${missionSummary.progressedCount}</strong></span>
                  ${missionSummary.newlyCompleted.length > 0 ? `<span>✅ Baru Selesai: <strong>${missionSummary.newlyCompleted.map((m) => escapeHtml(m.name)).join(', ')}</strong></span>` : ''}
                  ${missionSummary.claimableCount > 0 ? `<span>🎁 Hadiah Siap Diklaim: <strong>${missionSummary.claimableCount}</strong></span>` : ''}
                </div>`
              : ''
          }
        `;
      } else {
        xpBoxEl.innerHTML = '';
      }
    }
    if (achEl) {
      achEl.innerHTML =
        newAchievements.length > 0
          ? `<strong>🏆 Pencapaian Baru:</strong> ${newAchievements.map((a) => escapeHtml(a.title || a)).join(', ')}`
          : '';
    }

    const lastName = this.storage.getSettings().playerName || 'Pilot';
    if (nameInput) nameInput.value = lastName;
    if (saveStatusEl) saveStatusEl.textContent = '';

    let isSaved = this.storage.hasRunInHistory(summary.runId);
    if (saveBtn) {
      saveBtn.disabled = isSaved;
      saveBtn.textContent = isSaved ? '✓ Skor Tersimpan' : '💾 Simpan Skor';
      saveBtn.onclick = () => {
        if (isSaved || !onSaveScore) return;
        const playerName = nameInput ? nameInput.value : lastName;
        const res = onSaveScore(playerName);
        if (res && res.ok) {
          isSaved = true;
          saveBtn.disabled = true;
          saveBtn.textContent = '✓ Skor Tersimpan';
          if (saveStatusEl) saveStatusEl.textContent = res.message || 'Skor berhasil disimpan';
        } else if (saveStatusEl) {
          saveStatusEl.textContent = res?.message || 'Gagal menyimpan skor. Silakan coba lagi.';
        }
      };
    }

    const confirmLeaveIfUnsaved = async () => {
      if (isSaved || (summary.score <= 0 && !completed)) return true;
      return globalDialog.confirm(
        'Skor Belum Disimpan',
        'Skor sesi ini belum disimpan. Keluar tanpa menyimpan skor?',
        { confirmText: 'Keluar Tanpa Simpan', cancelText: 'Kembali' }
      );
    };

    if (replayBtn) {
      replayBtn.onclick = async () => {
        if (!(await confirmLeaveIfUnsaved())) return;
        this.hide();
        if (onReplay) onReplay();
      };
    }
    if (hsBtn) {
      hsBtn.onclick = async () => {
        if (!(await confirmLeaveIfUnsaved())) return;
        this.openPanel('highscores');
      };
    }
    if (histBtn) {
      histBtn.onclick = async () => {
        if (!(await confirmLeaveIfUnsaved())) return;
        this.openPanel('history');
      };
    }
    if (homeBtn) {
      homeBtn.onclick = async () => {
        if (!(await confirmLeaveIfUnsaved())) return;
        this.openPanel('home');
      };
    }

    this.show('result');
  }

  showPauseMenu({
    isModernBossRush = false,
    currentUnitName = 'Starfighter Mk.I',
    bossProgress = '',
    unlockedCount = 1,
    totalCount = 16,
    onResume,
    onOpenSwap,
    onQuit,
  }) {
    const infoEl = document.getElementById('pause-info');
    const resumeBtn = document.getElementById('btn-pause-resume');
    const swapBtn = document.getElementById('btn-pause-swap');
    const quitBtn = document.getElementById('btn-pause-quit');

    if (infoEl) {
      infoEl.textContent = isModernBossRush
        ? `Unit Aktif: ${currentUnitName} • ${bossProgress} • ${unlockedCount}/${totalCount} Unit Terbuka`
        : `Unit Aktif: ${currentUnitName}`;
    }
    if (swapBtn) {
      swapBtn.style.display = isModernBossRush ? '' : 'none';
      swapBtn.onclick = () => {
        if (onOpenSwap) onOpenSwap();
      };
    }
    if (resumeBtn) {
      resumeBtn.onclick = () => {
        this.hide();
        if (onResume) onResume();
      };
    }
    if (quitBtn) {
      quitBtn.onclick = async () => {
        const ok = await globalDialog.confirm(
          'Akhiri Permainan?',
          'Akhiri permainan saat ini dan kembali ke Menu Utama?',
          { confirmText: 'Akhiri Permainan', cancelText: 'Lanjut Main' }
        );
        if (!ok) return;
        if (onQuit) onQuit();
      };
    }

    this.show('pause');
  }

  showBossRushSwap({ units = [], currentUnitName = '', onSelectUnit, onBack }) {
    const summaryEl = document.getElementById('br-swap-summary');
    const grid = document.getElementById('br-swap-grid');
    const backBtn = document.getElementById('btn-br-swap-back');
    if (!grid) return;

    const unlockedCount = units.filter((u) => u.unlocked).length;
    if (summaryEl) {
      summaryEl.textContent = `Unit Aktif: ${currentUnitName} • ${unlockedCount}/${units.length} Unit Terbuka pada sesi Boss Rush ini`;
    }

    grid.innerHTML = units
      .map((unit) => {
        const cls = !unit.unlocked
          ? 'gmap-node is-locked'
          : unit.selected
            ? 'gmap-node is-completed'
            : 'gmap-node';
        const status = !unit.unlocked
          ? `🔒 ${unit.bossRushUnlockLabel}`
          : unit.selected
            ? '✓ Sedang Digunakan'
            : '▶ Pilih & Gunakan';
        const tierBadge = `${unit.tierMeta?.icon || '◆'} ${unit.tier || 'Common'}`;
        return `<button type="button" class="${cls}" data-br-unit="${unit.id}" ${!unit.unlocked ? 'disabled' : ''}>
          <img src="${unit.spritePath}" alt="${escapeHtml(unit.name)}" style="width:112px;height:72px;object-fit:contain;margin:0 auto 4px;" loading="lazy">
          <strong>${escapeHtml(unit.name)}</strong>
          <small>${escapeHtml(tierBadge)} • ${escapeHtml(unit.specialization || unit.role)}</small>
          <small>${escapeHtml(status)}</small>
        </button>`;
      })
      .join('');

    grid.querySelectorAll('[data-br-unit]:not(:disabled)').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (onSelectUnit) onSelectUnit(btn.dataset.brUnit);
      });
    });

    if (backBtn) {
      backBtn.onclick = () => {
        if (onBack) onBack();
      };
    }

    this.show('bossrush-swap');
  }

  show(panelName = 'home') {
    if (this.overlay) {
      this.overlay.classList.remove('is-hidden');
    }
    this.openPanel(panelName);
    this.refreshAll();
  }

  hide() {
    if (this.bossCodexController) {
      this.bossCodexController.stopPreview();
    }
    if (this.overlay) {
      this.overlay.classList.add('is-hidden');
    }
  }

  openPanel(panelName) {
    if (panelName !== 'codex' && this.bossCodexController) {
      this.bossCodexController.stopPreview();
    }
    this.panels.forEach((panel) => {
      panel.classList.toggle('is-active', panel.dataset.panel === panelName);
    });
    const card = this.overlay?.querySelector('.menu-card');
    if (card) {
      const wide =
        panelName === 'hangar' ||
        panelName === 'bossrush-swap' ||
        panelName === 'galaxymap' ||
        panelName === 'codex';
      card.classList.toggle('is-wide', wide);
      card.classList.toggle('is-codex', panelName === 'codex');
    }
    if (panelName === 'highscores') this._renderHighScores();
    if (panelName === 'history') this._renderScoreHistory();
    if (panelName === 'stats') this._renderStats();
    if (panelName === 'settings') this._syncSettingsInputs();
    if (panelName === 'howto') this._renderPowerUpGuide();
    if (panelName === 'galaxymap') this._renderGalaxyMap();
    if (panelName === 'hangar') this._renderHangar();
    if (panelName === 'missions') this._renderMissions();
    if (panelName === 'settings') this._renderUpdateManager();
    if (panelName === 'achievements') this._renderAchievements();
    if (panelName === 'profile') this._renderProfileHallOfFame();
    if (panelName === 'encyclopedia') this._renderEncyclopedia();
    if (panelName === 'codex' && this.bossCodexController) this.bossCodexController.open();
  }

  setOfflineStatus(statusOrText) {
    if (!this.offlineStatusEl) return;
    if (typeof statusOrText === 'string') {
      const labelEl = this.offlineStatusEl.querySelector?.('.offline-label');
      if (labelEl) labelEl.textContent = statusOrText;
      else this.offlineStatusEl.textContent = statusOrText;
      return;
    }

    const { state = 'checking', label = 'Memeriksa', percent = null } = statusOrText || {};
    this.offlineStatusEl.dataset.state = state;
    const iconEl = this.offlineStatusEl.querySelector?.('.offline-icon');
    const labelEl = this.offlineStatusEl.querySelector?.('.offline-label');
    const barEl = this.offlineStatusEl.querySelector?.('.offline-mini-bar');
    const fillEl = this.offlineStatusEl.querySelector?.('.offline-mini-fill');

    if (iconEl) {
      const isSpin = state === 'checking' || state === 'validating';
      iconEl.className = isSpin ? 'offline-icon offline-spinner' : 'offline-icon';
      iconEl.textContent =
        isSpin ? '' :
        state === 'ready' ? '✓' :
        state === 'incomplete' ? '⚠' :
        state === 'error' ? '✕' :
        state === 'downloading' || state === 'updating' ? '⬇' : '';
    }
    if (labelEl) {
      labelEl.textContent =
        (state === 'downloading' || state === 'updating') && typeof percent === 'number'
          ? `${label} (${Math.max(0, Math.min(100, Math.round(percent)))}%)`
          : label;
    }
    if (barEl && fillEl) {
      const showBar = state === 'downloading' || state === 'updating';
      barEl.classList.toggle('is-hidden', !showBar);
      if (showBar && typeof percent === 'number') {
        fillEl.style.width = `${Math.max(0, Math.min(100, Math.round(percent)))}%`;
      }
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
    const brVariantSel = document.getElementById('setup-bossrush-variant');
    const brVariantField = document.getElementById('setup-bossrush-variant-field');
    const brHintEl = document.getElementById('setup-bossrush-hint');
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

      const showBrVariant = mode === 'modern' && type === 'bossRush';
      if (brVariantField) {
        brVariantField.style.display = showBrVariant ? '' : 'none';
      }
      if (showBrVariant && brVariantSel) {
        const modernProg = this.storage.getCampaignProgress('modern', diff);
        const completedCh6 = Array.isArray(modernProg?.completedLevels) && modernProg.completedLevels.includes(20);
        const optStdExp = brVariantSel.querySelector('option[value="standard_expanded"]');
        const optAdvExp = brVariantSel.querySelector('option[value="advanced_expanded"]');
        if (optStdExp) {
          optStdExp.disabled = !completedCh6;
          optStdExp.textContent = completedCh6
            ? 'Standard Expanded — 20 Boss'
            : 'Standard Expanded — 20 Boss 🔒 (Tamatkan Chapter VI Lv 20)';
        }
        if (optAdvExp) {
          optAdvExp.disabled = !completedCh6;
          optAdvExp.textContent = completedCh6
            ? 'Advanced Expanded — 20 Boss (HP 150%, Serangan Unik & Power-Up)'
            : 'Advanced Expanded — 20 Boss 🔒 (Tamatkan Chapter VI Lv 20)';
        }
        if (!completedCh6 && (brVariantSel.value === 'standard_expanded' || brVariantSel.value === 'advanced_expanded')) {
          brVariantSel.value = 'standard_original';
        }
        if (brHintEl) {
          brHintEl.textContent = completedCh6
            ? 'Seluruh 4 varian Boss Rush (Standard & Advanced, 15 & 20 Boss) telah terbuka!'
            : 'Standard Original & Advanced Original (15 Boss) tersedia sejak awal. Varian Expanded (20 Boss) terbuka setelah menamatkan Chapter VI Lv 20.';
        }
      }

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
        const bossRushVariant =
          visualMode === 'modern' && gameType === 'bossRush' && brVariantSel
            ? brVariantSel.value
            : 'standard_original';

        this.storage.updateSettings({ visualMode, difficulty });
        if (gameType === 'campaign') {
          this.storage.setCampaignCurrentLevel(visualMode, levelNumber, difficulty);
        }

        this.hide();
        this.onStartGame({ visualMode, gameType, difficulty, levelNumber, bossRushVariant, isContinue: false });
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
    const headerEl = document.getElementById('profile-header-card');
    const el = document.getElementById('profile-hof-list');
    const histEl = document.getElementById('profile-xp-history');
    if (!el) return;
    const s = this.storage.getStats();
    const set = this.storage.getSettings();
    const ach = this.achievementSystem ? this.achievementSystem.getSummary() : { unlocked: 0, total: 40, percent: 0 };
    const hangarSum = this.hangarSystem ? this.hangarSystem.getSummary() : { unlocked: 1, total: 16 };
    const prog = this.progressionSystem ? this.progressionSystem.getSnapshot() : null;
    const classicProg = this.storage.getCampaignProgress('classic', set.difficulty || 'normal');
    const modernProg = this.storage.getCampaignProgress('modern', set.difficulty || 'normal');
    const pilotName = set.playerName || 'Pilot';
    const initials = pilotName.slice(0, 2).toUpperCase();

    if (headerEl && prog) {
      const nextLabel = prog.isMaxLevel
        ? 'MAX LEVEL — Multiverse Legend'
        : `${prog.currentLevelXP.toLocaleString('id-ID')} / ${prog.nextLevelXP.toLocaleString('id-ID')} XP (Kurang ${prog.xpToNextLevel.toLocaleString('id-ID')} XP)`;
      headerEl.innerHTML = `
        <div class="pilot-avatar" aria-hidden="true">${escapeHtml(initials)}</div>
        <div class="pilot-meta">
          <div class="pilot-title-row">
            <strong>${escapeHtml(pilotName)}</strong>
            <span class="rank-pill" style="border-color:${prog.rank.color};color:${prog.rank.color}">
              <img src="${prog.rank.badgePath}" alt="${escapeHtml(prog.rank.name)}" class="rank-badge-sm" />
              ${escapeHtml(prog.rank.name)} • Lv ${prog.level}${prog.isMaxLevel ? ' (MAX)' : ''}
            </span>
          </div>
          <div class="xp-bar-track"><div class="xp-bar-fill" style="width:${prog.progressPercent}%"></div></div>
          <div class="muted-text" style="font-size:0.78rem;margin-top:4px;">
            Total XP: <strong>${prog.totalXP.toLocaleString('id-ID')}</strong> • ${nextLabel}
          </div>
        </div>
      `;
    }

    const firstPlayedStr = prog?.firstPlayedAt
      ? new Date(prog.firstPlayedAt).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' })
      : '-';

    el.innerHTML = `
      <div class="stat-item"><span>Total Permainan (M / K)</span><strong>${s.gamesPlayed} (${s.wins}M / ${s.losses}K)</strong></div>
      <div class="stat-item"><span>Total Kill / Boss</span><strong>${s.enemiesDestroyed} / ${s.bossesDefeated}</strong></div>
      <div class="stat-item"><span>Total Skor Sepanjang Waktu</span><strong>${(s.totalScore || 0).toLocaleString('id-ID')}</strong></div>
      <div class="stat-item"><span>Waktu Bermain</span><strong>${Math.round(s.totalDurationSeconds)} dtk</strong></div>
      <div class="stat-item"><span>Classic / Modern Campaign</span><strong>${classicProg.completedLevels.length}/8 • ${modernProg.completedLevels.length}/15</strong></div>
      <div class="stat-item"><span>Survival Wave Tertinggi</span><strong>Gelombang ${s.highestSurvivalWave}</strong></div>
      <div class="stat-item"><span>Boss Rush Terbaik</span><strong>${s.fastestBossRushSeconds !== null ? `${s.fastestBossRushSeconds} dtk` : '-'}</strong></div>
      <div class="stat-item"><span>Koleksi Unit / Pencapaian</span><strong>${hangarSum.unlocked}/${hangarSum.total} • ${ach.unlocked}/${ach.total}</strong></div>
      <div class="stat-item"><span>Pertama Bermain</span><strong>${firstPlayedStr}</strong></div>
    `;

    if (histEl && prog) {
      const items = prog.xpHistory.slice(0, 20);
      if (items.length === 0) {
        histEl.innerHTML = '<div class="score-row"><span>Belum ada riwayat XP.</span></div>';
      } else {
        histEl.innerHTML = items
          .map((item) => {
            const dt = new Date(item.timestamp).toLocaleString('id-ID', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });
            const mLbl = MODE_LABELS[item.visualMode] || item.visualMode;
            const gLbl = TYPE_LABELS[item.gameMode] || item.gameMode;
            const promo = item.promotedToRankName ? ` • 🎖️ ${escapeHtml(item.promotedToRankName)}` : '';
            return `<div class="score-row"><span><strong>+${item.xpEarned} XP</strong> • ${mLbl} ${gLbl} (${item.difficulty}) • Lv ${item.levelBefore}→${item.levelAfter}${promo}</span><small>${dt}</small></div>`;
          })
          .join('');
      }
    }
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

    const CHAR_REWARDS = {
      6: '⚡ Hadiah: Thor',
      8: '⚡ Hadiah: Iron Man Mk 85',
      9: '⚡ Hadiah: Captain Marvel',
      14: '⚡ Hadiah: Kang',
      15: '👑 Hadiah Ultimate: God Emperor Doom (Campaign Complete)',
    };

    grid.innerHTML = MODERN_LEVELS.map((lv) => {
      const isLocked = lv.number > unlocked;
      const isDone = completed.has(lv.number);
      const cls = isLocked ? 'gmap-node is-locked' : isDone ? 'gmap-node is-completed' : 'gmap-node';
      const status = isLocked ? '🔒 Terkunci' : isDone ? '✓ Selesai' : '▶ Mainkan';
      const reward = CHAR_REWARDS[lv.number] ? `<small>${CHAR_REWARDS[lv.number]}</small>` : '';
      return `<button type="button" class="${cls}" data-gmap-level="${lv.number}" ${isLocked ? 'disabled' : ''}>
        <small>${lv.chapter} • Lv ${String(lv.number).padStart(2, '0')}</small>
        <strong>${lv.location}</strong>
        <small>${lv.boss.name}</small>
        ${reward}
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
      ['set-orientation', 'orientationPreference', 'value'],
      ['set-mobile-scheme', 'mobileControlScheme', 'value'],
      ['set-mobile-layout', 'mobileControlLayout', 'value'],
      ['set-mobile-sensitivity', 'mobileSensitivity', 'value'],
      ['set-mobile-deadzone', 'mobileDeadzone', 'value'],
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

    // Note: btn-check-update is wired exclusively via _renderUpdateManager() -> UpdateSystem (v1.11.6)

    map.forEach(([id, key, prop]) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        const isNum =
          key === 'sfxVolume' ||
          key === 'mobileSensitivity' ||
          key === 'mobileDeadzone' ||
          key === 'mobileButtonOpacity';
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
      btnReset.addEventListener('click', async () => {
        const ok = await globalDialog.confirm(
          'Reset Semua Progres?',
          'Hapus seluruh skor tertinggi, statistik, dan progres? Pengaturan tetap disimpan.',
          { confirmText: 'Ya, Reset', cancelText: 'Batal', type: 'warning' }
        );
        if (!ok) return;
        this.storage.resetProgress();
        this.refreshAll();
        await globalDialog.success('Progres Direset', 'Skor tertinggi, statistik, dan progres telah direset.');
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
        if (ok) {
          await globalDialog.success('Impor Berhasil', 'Data simpanan berhasil diimpor.');
        } else {
          await globalDialog.error('Impor Gagal', 'File JSON tidak valid atau rusak.');
        }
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
    setVal('set-orientation', s.orientationPreference || 'auto');
    setVal('set-mobile-scheme', s.mobileControlScheme || 'floating_joystick');
    setVal('set-mobile-layout', s.mobileControlLayout || 'right-handed');
    setVal('set-mobile-sensitivity', s.mobileSensitivity ?? 1.0);
    setVal('set-mobile-deadzone', s.mobileDeadzone ?? 0.1);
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

  _renderHangar() {
    const grid = document.getElementById('hangar-grid');
    const summaryEl = document.getElementById('hangar-summary');
    const nextEl = document.getElementById('hangar-next-reward');
    const compareBox = document.getElementById('hangar-compare-box');
    const workshopBox = document.getElementById('hangar-workshop-box');
    const customBox = document.getElementById('hangar-custom-box');
    const shopBox = document.getElementById('hangar-shop-box');
    const tabShips = document.getElementById('btn-hangar-tab-ships');
    const tabChars = document.getElementById('btn-hangar-tab-chars');
    const tabWorkshop = document.getElementById('btn-hangar-tab-workshop');
    const tabCustom = document.getElementById('btn-hangar-tab-custom');
    const tabShop = document.getElementById('btn-hangar-tab-shop');
    const tabCompare = document.getElementById('btn-hangar-tab-compare');
    if (!grid || !this.hangarSystem) return;

    const setTab = (tab) => {
      this._hangarTab = tab;
      this._renderHangar();
    };
    if (tabShips) {
      tabShips.classList.toggle('btn-primary', this._hangarTab === 'ships');
      tabShips.onclick = () => setTab('ships');
    }
    if (tabChars) {
      tabChars.classList.toggle('btn-primary', this._hangarTab === 'characters');
      tabChars.onclick = () => setTab('characters');
    }
    if (tabWorkshop) {
      tabWorkshop.classList.toggle('btn-primary', this._hangarTab === 'workshop');
      tabWorkshop.onclick = () => setTab('workshop');
    }
    if (tabCustom) {
      tabCustom.classList.toggle('btn-primary', this._hangarTab === 'custom');
      tabCustom.onclick = () => setTab('custom');
    }
    if (tabShop) {
      tabShop.classList.toggle('btn-primary', this._hangarTab === 'shop');
      tabShop.onclick = () => setTab('shop');
    }
    if (tabCompare) {
      tabCompare.classList.toggle('btn-primary', this._hangarTab === 'compare');
      tabCompare.onclick = () => setTab('compare');
    }

    this.hangarSystem.syncRetroactiveUnlocks();
    const summary = this.hangarSystem.getSummary();
    if (tabShips) tabShips.textContent = `🚀 Pesawat (${summary.shipsTotal})`;
    if (tabChars) tabChars.textContent = `⚡ Karakter (${summary.charactersTotal})`;
    const pct = Math.round((summary.unlocked / Math.max(1, summary.total)) * 100);
    if (summaryEl) {
      const prog = this.progressionSystem ? this.progressionSystem.getSnapshot() : null;
      const bal = this.resourceSystem ? this.resourceSystem.getBalance() : null;
      const rankTag = prog ? ` • 🎖️ Lv ${prog.level} ${prog.rank.name}` : '';
      const resTag = bal ? ` • 🪙 ${bal.credits.toLocaleString('id-ID')} • 💎 ${bal.crystals}` : '';
      summaryEl.textContent = `Koleksi: ${summary.unlocked}/${summary.total} (${pct}%) • Aktif: ${summary.selected.name}${rankTag}${resTag}`;
    }

    const allUnits = this.hangarSystem.getAllUnitsWithStatus();
    const nextLocked = allUnits.find((u) => !u.unlocked);
    if (nextEl) {
      nextEl.textContent = nextLocked
        ? `Hadiah berikutnya: ${nextLocked.name} (${nextLocked.tier}) — ${nextLocked.unlockLabel}`
        : '★ Seluruh 16 Unit Multiverse telah terbuka! ★';
    }

    if (workshopBox) workshopBox.style.display = this._hangarTab === 'workshop' ? 'block' : 'none';
    if (customBox) customBox.style.display = this._hangarTab === 'custom' ? 'block' : 'none';
    if (shopBox) shopBox.style.display = this._hangarTab === 'shop' ? 'block' : 'none';

    if (this._hangarTab === 'workshop') {
      if (compareBox) compareBox.style.display = 'none';
      grid.style.display = 'none';
      this._renderWorkshop(workshopBox, allUnits);
      return;
    }
    if (this._hangarTab === 'custom') {
      if (compareBox) compareBox.style.display = 'none';
      grid.style.display = 'none';
      this._renderCustomization(customBox, allUnits);
      return;
    }
    if (this._hangarTab === 'shop') {
      if (compareBox) compareBox.style.display = 'none';
      grid.style.display = 'none';
      this._renderCosmeticShop(shopBox);
      return;
    }

    if (this._hangarTab === 'compare') {
      if (compareBox) compareBox.style.display = '';
      grid.style.display = 'none';
      this._renderUnitComparison(allUnits);
      return;
    }

    if (compareBox) compareBox.style.display = 'none';
    grid.style.display = '';

    const units =
      this._hangarTab === 'characters'
        ? this.hangarSystem.getCharactersWithStatus()
        : this.hangarSystem.getAllShipsWithStatus();

    grid.innerHTML = units
      .map((unit) => {
        const cls = !unit.unlocked
          ? 'gmap-node is-locked'
          : unit.selected
            ? 'gmap-node is-completed'
            : 'gmap-node';
        const actionLabel = unit.type === 'character' ? '▶ Gunakan Karakter' : '▶ Pilih Pesawat';
        const status = !unit.unlocked
          ? `🔒 ${unit.unlockLabel}`
          : unit.selected
            ? '✓ Terpilih'
            : actionLabel;
        const tierBadge = `${unit.tierMeta?.icon || '◆'} ${unit.tier || 'Common'}`;
        const a = unit.attributes || {};
        const attrLine = `HP ${Math.round((a.maxHpMultiplier || 1) * 100)}% • SPD ${Math.round((a.movementSpeedMultiplier || 1) * 100)}% • ATK ${Math.round((a.damageMultiplier || 1) * 100)}% • FR ${Math.round((a.fireRateMultiplier || 1) * 100)}% • DEF ${Math.round((a.defenseMultiplier || 1) * 100)}%`;
        const combatCfg = unit.type === 'character' ? getCharacterCombatConfig(unit.id) : null;
        const combatLine = combatCfg
          ? `<small>Skill: ${escapeHtml(combatCfg.specialSkill.name)} (CD ${combatCfg.specialSkill.cooldown}d) • Ult: ${escapeHtml(combatCfg.ultimate.name)}</small>`
          : '';
        return `<button type="button" class="${cls}" data-ship-id="${unit.id}" ${!unit.unlocked ? 'disabled' : ''}>
          <img src="${unit.spritePath}" alt="${escapeHtml(unit.name)}" style="width:112px;height:72px;object-fit:contain;margin:0 auto 4px;" loading="lazy">
          <strong>${escapeHtml(unit.name)}</strong>
          <small>${escapeHtml(tierBadge)} • ${escapeHtml(unit.specialization || unit.role)}</small>
          <small>${attrLine}</small>
          ${combatLine}
          <small>${escapeHtml(status)}</small>
        </button>`;
      })
      .join('');

    grid.querySelectorAll('[data-ship-id]:not(:disabled)').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = this.hangarSystem.selectShip(btn.dataset.shipId);
        if (res.ok) {
          this._renderHangar();
        }
      });
    });
  }

  _renderUnitComparison(allUnits) {
    const selA = document.getElementById('cmp-unit-a');
    const selB = document.getElementById('cmp-unit-b');
    const out = document.getElementById('hangar-compare-result');
    if (!selA || !selB || !out) return;

    if (selA.options.length !== allUnits.length) {
      const opts = allUnits
        .map((u) => `<option value="${u.id}">${escapeHtml(u.name)} (${u.tier})</option>`)
        .join('');
      selA.innerHTML = opts;
      selB.innerHTML = opts;
      selA.value = allUnits[0]?.id || '';
      selB.value = allUnits[11]?.id || allUnits[1]?.id || '';
      selA.onchange = () => this._renderUnitComparison(allUnits);
      selB.onchange = () => this._renderUnitComparison(allUnits);
    }

    const uA = allUnits.find((u) => u.id === selA.value) || allUnits[0];
    const uB = allUnits.find((u) => u.id === selB.value) || allUnits[1];
    if (!uA || !uB) return;

    const pct = (v) => Math.round((v || 1) * 100);
    const diff = (a, b) => {
      const d = pct(b) - pct(a);
      return d === 0 ? '0%' : d > 0 ? `+${d}%` : `${d}%`;
    };
    const aA = uA.attributes || {};
    const aB = uB.attributes || {};

    out.innerHTML = `
      <div class="stat-item"><span>Tier &amp; Role</span><strong>${escapeHtml(uA.tier)} vs ${escapeHtml(uB.tier)}</strong></div>
      <div class="stat-item"><span>HP</span><strong>${pct(aA.maxHpMultiplier)}% vs ${pct(aB.maxHpMultiplier)}% (${diff(aA.maxHpMultiplier, aB.maxHpMultiplier)})</strong></div>
      <div class="stat-item"><span>Speed</span><strong>${pct(aA.movementSpeedMultiplier)}% vs ${pct(aB.movementSpeedMultiplier)}% (${diff(aA.movementSpeedMultiplier, aB.movementSpeedMultiplier)})</strong></div>
      <div class="stat-item"><span>Attack</span><strong>${pct(aA.damageMultiplier)}% vs ${pct(aB.damageMultiplier)}% (${diff(aA.damageMultiplier, aB.damageMultiplier)})</strong></div>
      <div class="stat-item"><span>Fire Rate</span><strong>${pct(aA.fireRateMultiplier)}% vs ${pct(aB.fireRateMultiplier)}% (${diff(aA.fireRateMultiplier, aB.fireRateMultiplier)})</strong></div>
      <div class="stat-item"><span>Defense</span><strong>${pct(aA.defenseMultiplier)}% vs ${pct(aB.defenseMultiplier)}% (${diff(aA.defenseMultiplier, aB.defenseMultiplier)})</strong></div>
    `;
  }

  _bindHistoryControls() {
    const ids = ['hist-search', 'hist-mode', 'hist-diff', 'hist-date', 'hist-sort'];
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const evt = id === 'hist-search' ? 'input' : 'change';
      el.addEventListener(evt, () => {
        this._historyPage = 1;
        this._renderScoreHistory();
      });
    });

    const prevBtn = document.getElementById('btn-hist-prev');
    const nextBtn = document.getElementById('btn-hist-next');
    const clearBtn = document.getElementById('btn-clear-history');

    prevBtn?.addEventListener('click', () => {
      if (this._historyPage > 1) {
        this._historyPage -= 1;
        this._renderScoreHistory();
      }
    });
    nextBtn?.addEventListener('click', () => {
      this._historyPage += 1;
      this._renderScoreHistory();
    });
    clearBtn?.addEventListener('click', async () => {
      const ok = await globalDialog.confirm(
        'Hapus Riwayat Permainan?',
        'Hapus seluruh Riwayat Permainan? Progres Campaign, Pencapaian, dan Skor Tertinggi TIDAK akan terhapus.',
        { confirmText: 'Hapus Riwayat', cancelText: 'Batal', type: 'warning' }
      );
      if (!ok) return;
      this.storage.clearScoreHistory();
      this._historyPage = 1;
      this._renderScoreHistory();
      await globalDialog.success('Riwayat Dihapus', 'Seluruh riwayat permainan telah dibersihkan.');
    });
  }

  _renderScoreHistory() {
    const listEl = document.getElementById('history-list');
    if (!listEl) return;

    const search = document.getElementById('hist-search')?.value || '';
    const visualMode = document.getElementById('hist-mode')?.value || 'all';
    const difficulty = document.getElementById('hist-diff')?.value || 'all';
    const date = document.getElementById('hist-date')?.value || '';
    const sortBy = document.getElementById('hist-sort')?.value || 'newest';

    const pageRes = this.storage.getScoreHistory({
      search,
      visualMode,
      difficulty,
      date,
      sortBy,
      page: this._historyPage,
      pageSize: 10,
    });
    this._historyPage = pageRes.page;

    const pageInfo = document.getElementById('hist-page-info');
    const prevBtn = document.getElementById('btn-hist-prev');
    const nextBtn = document.getElementById('btn-hist-next');
    if (pageInfo) pageInfo.textContent = `Hal ${pageRes.page}/${pageRes.totalPages} (${pageRes.total})`;
    if (prevBtn) prevBtn.disabled = pageRes.page <= 1;
    if (nextBtn) nextBtn.disabled = pageRes.page >= pageRes.totalPages;

    if (pageRes.items.length === 0) {
      listEl.innerHTML = '<p class="muted-text">Belum ada riwayat permainan yang cocok.</p>';
      return;
    }

    const UNIT_LABELS = {
      starfighter_default: 'Starfighter',
      classic_nokia_ship: 'Classic Fighter',
    };

    listEl.innerHTML = pageRes.items
      .map((item) => {
        const mode = MODE_LABELS[item.visualMode] || item.visualMode;
        const type = TYPE_LABELS[item.gameType] || item.gameType;
        const diff =
          item.difficulty === 'easy' ? 'Mudah' : item.difficulty === 'hard' ? 'Sulit' : 'Normal';
        const stage =
          item.gameType === 'survival' ? `Glb ${item.wave || item.reached}` : `Lv ${item.level || item.reached}`;
        const unitCfg = getShipConfig(item.selectedUnitId);
        const unit =
          item.selectedUnitId === 'classic_nokia_ship'
            ? 'Classic Fighter (Pesawat)'
            : `${escapeHtml(unitCfg.name)} (${unitCfg.type === 'character' ? 'Karakter' : 'Pesawat'})`;
        const status = item.completed ? '✓ Selesai' : '✗ Gagal';
        const ts = String(item.timestamp || item.date || '').replace('T', ' ').slice(0, 16);
        return `<div class="score-row">
          <span>
            <strong>${escapeHtml(item.playerName || 'Pilot')}</strong> • ${mode} ${type} (${diff}) • ${stage} • ${unit}
            <br><small>${ts} • ${Math.round(item.durationSeconds || 0)} dtk • ${status}</small>
          </span>
          <strong>${item.score}</strong>
        </div>`;
      })
      .join('');
  }

  _renderWorkshop(container, allUnits) {
    if (!container || !this.unitUpgradeSystem || !this.resourceSystem) return;
    const bal = this.resourceSystem.getBalance();
    const playerLevel = this.progressionSystem ? this.progressionSystem.getSnapshot().level : 1;
    const maxAllowed = getMaxUpgradeLevelForPlayerLevel(playerLevel);

    if (!this._workshopUnitId || !allUnits.some((u) => u.id === this._workshopUnitId)) {
      this._workshopUnitId = this.storage.getSettings().selectedUnitId || allUnits[0]?.id || 'starfighter_default';
    }
    const unit = allUnits.find((u) => u.id === this._workshopUnitId) || allUnits[0];
    const cmp = this.unitUpgradeSystem.getUnitStatComparison(unit.id);
    const resetPrev = this.unitUpgradeSystem.getResetPreview(unit.id);

    const optionsHtml = allUnits
      .map(
        (u) =>
          `<option value="${escapeHtml(u.id)}" ${u.id === unit.id ? 'selected' : ''}>${escapeHtml(u.name)} (${escapeHtml(u.tier)})${u.unlocked ? '' : ' 🔒'}</option>`
      )
      .join('');

    const attrRowsHtml = UPGRADE_ATTRIBUTES.map((attr) => {
      const lvl = cmp.levels[attr.id] || 0;
      const check = this.unitUpgradeSystem.canUpgrade(unit.id, attr.id);
      const baseV = cmp.base[attr.statKey];
      const curV = cmp.current[attr.statKey];
      const nextV = cmp.nextByAttr[attr.id];
      const maxV = cmp.max[attr.statKey];
      const costText = check.cost
        ? `🪙 ${check.cost.credits}${check.cost.crystals > 0 ? ` + 💎 ${check.cost.crystals}` : ''}`
        : lvl >= 10
          ? 'MAX'
          : '';
      return `
        <div class="workshop-attr-row">
          <div class="workshop-attr-info">
            <strong>${attr.icon} ${escapeHtml(attr.label)}</strong> — <span>Lv ${lvl}/10</span>
            <div class="workshop-attr-stats">
              Dasar: ${baseV.toFixed(2)}× → Saat Ini: <strong>${curV.toFixed(2)}×</strong>${lvl < 10 ? ` → Berikutnya: ${nextV.toFixed(2)}×` : ''} (Maks: ${maxV.toFixed(2)}×)
            </div>
            ${!check.ok ? `<div class="muted-text" style="font-size:0.72rem;">${escapeHtml(check.message)}</div>` : ''}
          </div>
          <button type="button" class="btn ${check.ok ? 'btn-primary' : ''}" data-ws-upgrade="${attr.id}" ${check.ok ? '' : 'disabled'}>
            ${lvl >= 10 ? 'MAX' : `Tingkatkan (${costText})`}
          </button>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="workshop-bar">
        <span>🪙 Galactic Credits: <strong>${bal.credits.toLocaleString('id-ID')}</strong> • 💎 Cosmic Crystal: <strong>${bal.crystals}</strong></span>
        <span>Level Pilot: <strong>Lv ${playerLevel}</strong> (Maks Upgrade: Lv ${maxAllowed}/10)</span>
      </div>
      <div class="workshop-unit-head">
        <img src="${escapeHtml(unit.spritePath || './assets/modern/ships/starfighter.png')}" alt="${escapeHtml(unit.name)}" class="workshop-unit-img" />
        <div style="flex:1;min-width:0;">
          <label class="field">
            <span>Pilih Unit (${escapeHtml(unit.tier)})</span>
            <select id="ws-unit-select">${optionsHtml}</select>
          </label>
        </div>
      </div>
      <div class="workshop-attr-list">${attrRowsHtml}</div>
      <div class="panel-actions" style="margin-top:10px;">
        <button type="button" class="btn" id="btn-ws-reset" ${resetPrev.canReset ? '' : 'disabled'}>
          🔄 Reset Upgrade (Refund 🪙 ${resetPrev.refundCredits.toLocaleString('id-ID')}, 💎 0)
        </button>
      </div>
      <p id="ws-status-msg" class="muted-text" aria-live="polite" style="margin-top:6px;"></p>
      <div class="workshop-rule-note">
        ℹ️ <strong>Aturan Mode:</strong> Upgrade permanen aktif pada <strong>Modern Campaign</strong> &amp; <strong>Modern Survival</strong>. <strong>Classic Mode</strong> dan <strong>Modern Boss Rush</strong> menggunakan statistik dasar unit.
      </div>
    `;

    const sel = container.querySelector('#ws-unit-select');
    if (sel) {
      sel.onchange = () => {
        this._workshopUnitId = sel.value;
        this._renderHangar();
      };
    }

    container.querySelectorAll('[data-ws-upgrade]').forEach((btn) => {
      btn.onclick = () => {
        const attrId = btn.dataset.wsUpgrade;
        const res = this.unitUpgradeSystem.upgradeUnit(unit.id, attrId);
        this._renderHangar();
        const msgEl = container.querySelector('#ws-status-msg');
        if (msgEl) {
          msgEl.textContent = res.ok
            ? `✓ ${unit.name} (${attrId}) berhasil ditingkatkan ke Lv ${res.newLevel}!`
            : res.message || 'Upgrade gagal.';
        }
      };
    });

    const resetBtn = container.querySelector('#btn-ws-reset');
    if (resetBtn) {
      resetBtn.onclick = async () => {
        if (!resetPrev.canReset) return;
        const confirmed = await globalDialog.confirm(
          `Reset Upgrade ${unit.name}?`,
          `Anda akan menerima refund 75% Galactic Credits (🪙 ${resetPrev.refundCredits.toLocaleString('id-ID')}) dan 0 Cosmic Crystal.`,
          { confirmText: 'Reset Upgrade', cancelText: 'Batal', type: 'warning' }
        );
        if (!confirmed) return;
        const res = this.unitUpgradeSystem.resetUnitUpgrades(unit.id);
        this._renderHangar();
        const msgEl = container.querySelector('#ws-status-msg');
        if (msgEl && res.ok) {
          msgEl.textContent = `✓ Upgrade ${unit.name} direset. Refund: 🪙 ${res.refundCredits.toLocaleString('id-ID')}.`;
        }
      };
    }
  }

  _renderMissions() {
    if (!this.missionSystem) return;
    const summaryEl = document.getElementById('missions-summary');
    const listEl = document.getElementById('missions-list');
    const msgEl = document.getElementById('missions-status-msg');
    const claimAllBtn = document.getElementById('btn-missions-claim-all');
    if (!listEl) return;

    const view = this.missionSystem.getMissionCenterView();
    const tabBtns = document.querySelectorAll('[data-mission-tab]');
    tabBtns.forEach((btn) => {
      const tab = btn.dataset.missionTab;
      btn.classList.toggle('btn-primary', tab === this._missionTab);
      btn.onclick = () => {
        this._missionTab = tab;
        this._renderMissions();
      };
    });

    if (summaryEl) {
      const resetTxt =
        this._missionTab === 'daily'
          ? `Reset Harian: ${formatCountdown(view.daily.remainingSeconds)} (${view.daily.periodId})`
          : this._missionTab === 'weekly' || this._missionTab === 'challenges'
            ? `Reset Mingguan: ${formatCountdown(view.weekly.remainingSeconds)} (${view.weekly.periodId})`
            : 'Misi Permanen & Riwayat';
      summaryEl.textContent = `${resetTxt} • Hadiah Siap Klaim: ${view.claimableCount}`;
    }

    if (claimAllBtn) {
      claimAllBtn.disabled = view.claimableCount <= 0;
      claimAllBtn.onclick = () => {
        const res = this.missionSystem.claimAll();
        if (msgEl) {
          msgEl.textContent =
            res.claimedCount > 0
              ? `✓ ${res.claimedCount} hadiah diklaim (+${res.totalXp} XP, +${res.totalCredits} Credits, +${res.totalCrystals} Crystal)!`
              : 'Tidak ada hadiah misi yang siap diklaim.';
        }
        this.refreshAll();
        this._renderMissions();
      };
    }

    const renderMissionCards = (kind, missions) => {
      return missions
        .map((m) => {
          const isComp = m.status === MISSION_STATUS.COMPLETED;
          const isClaimed = m.status === MISSION_STATUS.CLAIMED;
          const statusLbl = isClaimed ? '✓ Diklaim' : isComp ? 'Siap Klaim' : `${m.progress}/${m.target}`;
          return `
            <div class="mission-card ${isComp ? 'is-completed' : ''} ${isClaimed ? 'is-claimed' : ''}">
              <div class="mission-info">
                <strong>${m.icon || '📋'} ${escapeHtml(m.name)}</strong>
                <div class="muted-text" style="font-size:0.78rem;">${escapeHtml(m.desc)}${m.rule ? ` • <em>${escapeHtml(m.rule)}</em>` : ''}</div>
                <div class="xp-bar-track" style="margin-top:6px;"><div class="xp-bar-fill" style="width:${m.percent}%"></div></div>
                <div class="mission-rewards">
                  <span>Progres: ${m.progress}/${m.target} (${m.percent}%)</span>
                  ${m.xp ? `<span>+${m.xp} XP</span>` : ''}
                  ${m.credits ? `<span>🪙 +${m.credits}</span>` : ''}
                  ${m.crystals ? `<span>💎 +${m.crystals}</span>` : ''}
                </div>
              </div>
              <button type="button" class="btn ${isComp ? 'btn-primary' : ''}" data-claim-kind="${kind}" data-claim-id="${escapeHtml(m.id)}" ${isComp ? '' : 'disabled'}>
                ${isComp ? 'Klaim' : statusLbl}
              </button>
            </div>
          `;
        })
        .join('');
    };

    if (this._missionTab === 'login') {
      const login = view.login;
      listEl.innerHTML = `
        <div class="login-grid">
          ${login.rewards
            .map(
              (r) => `
              <div class="login-day-card ${r.isToday ? 'is-today' : ''} ${r.claimed ? 'is-claimed' : ''}">
                <strong>${escapeHtml(r.label)}</strong>
                <div style="margin:6px 0;">
                  ${r.xp ? `<div>+${r.xp} XP</div>` : ''}
                  ${r.credits ? `<div>🪙 +${r.credits}</div>` : ''}
                  ${r.crystals ? `<div>💎 +${r.crystals}</div>` : ''}
                </div>
                <small>${r.claimed ? '✓ Diklaim' : r.isToday ? 'Hari Ini' : 'Terkunci'}</small>
              </div>
            `
            )
            .join('')}
        </div>
        <div class="panel-actions" style="margin-top:10px;">
          <button type="button" class="btn btn-primary" id="btn-claim-login" ${login.canClaim ? '' : 'disabled'}>
            ${login.canClaim ? `🎁 Klaim Hadiah Hari ${login.currentCycleDay}` : login.alreadyClaimedToday ? '✓ Sudah Diklaim Hari Ini' : 'Tidak Tersedia'}
          </button>
        </div>
      `;
      const btnLogin = listEl.querySelector('#btn-claim-login');
      if (btnLogin) {
        btnLogin.onclick = () => {
          const res = this.missionSystem.claimDailyLogin();
          if (msgEl) {
            msgEl.textContent = res.ok
              ? `✓ Hadiah Login ${res.reward.label} berhasil diklaim!`
              : 'Hadiah login hari ini sudah diklaim.';
          }
          this.refreshAll();
          this._renderMissions();
        };
      }
      return;
    }

    if (this._missionTab === 'history') {
      const inboxHtml =
        view.unclaimedInbox.length > 0
          ? `<h4 style="margin:4px 0;">Hadiah Tertunda (${view.unclaimedInbox.length})</h4>` +
            view.unclaimedInbox
              .map(
                (i) => `
                <div class="mission-card is-completed">
                  <div class="mission-info">
                    <strong>🎁 ${escapeHtml(i.name)}</strong> (${escapeHtml(i.periodId)})
                    <div class="mission-rewards">
                      ${i.xp ? `<span>+${i.xp} XP</span>` : ''}
                      ${i.credits ? `<span>🪙 +${i.credits}</span>` : ''}
                      ${i.crystals ? `<span>💎 +${i.crystals}</span>` : ''}
                    </div>
                  </div>
                  <button type="button" class="btn btn-primary" data-claim-kind="inbox" data-claim-id="${escapeHtml(i.claimKey)}">Klaim</button>
                </div>`
              )
              .join('')
          : '';
      const histHtml =
        view.history.length > 0
          ? view.history
              .slice(0, 30)
              .map(
                (h) => `
                <div class="score-row">
                  <span><strong>${escapeHtml(h.name)}</strong> (${escapeHtml(h.kind)} • ${escapeHtml(h.periodId)})</span>
                  <small>+${h.xp || 0} XP • 🪙${h.credits || 0}${h.crystals ? ` • 💎${h.crystals}` : ''}</small>
                </div>`
              )
              .join('')
          : '<div class="score-row"><span>Belum ada riwayat klaim misi.</span></div>';
      listEl.innerHTML = inboxHtml + histHtml;
    } else if (this._missionTab === 'daily') {
      listEl.innerHTML = renderMissionCards('daily', view.daily.missions);
    } else if (this._missionTab === 'weekly') {
      listEl.innerHTML = renderMissionCards('weekly', view.weekly.missions);
    } else if (this._missionTab === 'challenges') {
      listEl.innerHTML = renderMissionCards('challenge', view.challenges.missions);
    } else if (this._missionTab === 'career') {
      listEl.innerHTML = renderMissionCards('career', view.career.missions);
    }

    listEl.querySelectorAll('[data-claim-kind]').forEach((btn) => {
      btn.onclick = () => {
        const res = this.missionSystem.claimMission(btn.dataset.claimKind, btn.dataset.claimId);
        if (msgEl) {
          msgEl.textContent = res.ok
            ? `✓ Hadiah diklaim! (+${res.xp || 0} XP, +${res.credits || 0} Credits${res.crystals ? `, +${res.crystals} Crystal` : ''})${res.bonusGranted ? ` • BONUS: ${res.bonusGranted.name}!` : ''}`
            : 'Gagal mengklaim hadiah.';
        }
        this.refreshAll();
        this._renderMissions();
      };
    });
  }

  _renderUpdateManager() {
    if (!this.updateSystem) return;
    const metaEl = document.getElementById('update-meta-info');
    const statusEl = document.getElementById('update-check-status');
    const btnCheck = document.getElementById('btn-check-update');
    const btnNow = document.getElementById('btn-update-now');
    const btnLater = document.getElementById('btn-update-later');
    const btnRetry = document.getElementById('btn-update-retry');
    const btnRestart = document.getElementById('btn-update-restart');

    const st = this.updateSystem.getState();
    const lastChk = st.lastCheckedAt
      ? new Date(st.lastCheckedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : 'Belum diperiksa';
    if (metaEl) {
      metaEl.textContent = `Terpasang: v${st.installedVersion} • Terbaru: v${st.latestVersion} • Koneksi: ${st.online ? 'Online' : 'Offline'} • Cek Terakhir: ${lastChk}`;
    }
    if (statusEl) statusEl.textContent = st.message;
    if (btnNow) btnNow.style.display = st.canApplyNow ? '' : 'none';
    if (btnLater) btnLater.style.display = st.updateAvailable ? '' : 'none';
    if (btnRetry) btnRetry.style.display = st.canRetry ? '' : 'none';
    if (btnRestart) btnRestart.style.display = st.status === 'ready_to_reload' ? '' : 'none';

    if (btnCheck) {
      btnCheck.onclick = async () => {
        btnCheck.disabled = true;
        if (statusEl) statusEl.textContent = 'Memeriksa pembaruan...';
        await this.updateSystem.checkForUpdates();
        btnCheck.disabled = false;
        this._renderUpdateManager();
      };
    }
    if (btnNow) {
      btnNow.onclick = async () => {
        btnNow.disabled = true;
        await this.updateSystem.applyUpdate();
        btnNow.disabled = false;
        this._renderUpdateManager();
      };
    }
    if (btnLater) {
      btnLater.onclick = () => {
        this.updateSystem.deferUpdate();
        if (statusEl) statusEl.textContent = 'Pembaruan ditunda. Anda dapat memperbarui kapan saja dari menu ini.';
      };
    }
    if (btnRetry) {
      btnRetry.onclick = async () => {
        await this.updateSystem.checkForUpdates();
        this._renderUpdateManager();
      };
    }
    if (btnRestart) {
      btnRestart.onclick = () => globalThis.location?.reload?.();
    }

    this._renderDiagnosticsPanel();
  }

  async _renderDiagnosticsPanel() {
    if (!this.updateSystem) return;
    const gridEl = document.getElementById('diag-info-grid');
    const statusEl = document.getElementById('diag-action-status');
    const btnRecheck = document.getElementById('btn-diag-recheck');
    const btnRecover = document.getElementById('btn-diag-recover');
    const btnCheck = document.getElementById('btn-diag-check');
    const btnUpdate = document.getElementById('btn-diag-update');
    const btnRepair = document.getElementById('btn-diag-repair');
    const btnCopy = document.getElementById('btn-diag-copy');
    const modal = document.getElementById('repair-cache-modal');
    const btnCancel = document.getElementById('btn-repair-cancel');
    const btnConfirm = document.getElementById('btn-repair-confirm');

    const offlineText = this.offlineStatusEl?.textContent || '';
    const d = await this.updateSystem.getDiagnostics({ offlineStatusText: offlineText });
    const fmtTime = (iso) => (iso ? new Date(iso).toLocaleString('id-ID') : 'Belum pernah');

    const lines = [
      `Versi Aplikasi Aktif: v${d.installedVersion}`,
      `Versi Service Worker Aktif: v${d.swVersion} (${d.swState})`,
      `Versi Asset Manifest: v${d.assetManifestVersion}`,
      `Nama Cache Aktif: ${d.activeCacheName}`,
      `Jumlah Aset Wajib: ${d.totalAssetsCount}`,
      `Jumlah Aset Valid: ${d.cachedAssetsCount} (${d.percent ?? 0}%)`,
      `Jumlah Aset Gagal/Hilang: ${d.missingAssetsCount}`,
      `Status Kesiapan Offline: ${d.offlineStatus}`,
      `Waktu Pemeriksaan Terakhir: ${fmtTime(d.lastVerifiedAt)}`,
      d.storageEstimate
        ? `Estimasi Kapasitas Cache: ${d.storageEstimate.usageMB} MB / ${d.storageEstimate.quotaMB} MB`
        : 'Estimasi Kapasitas Cache: Tidak tersedia',
      `Pesan Error Terakhir: ${d.lastError}`,
    ];

    if (gridEl) {
      let html = lines.map((l) => `<div>${escapeHtml(l)}</div>`).join('');
      if (Array.isArray(d.failedAssets) && d.failedAssets.length > 0) {
        const items = d.failedAssets
          .slice(0, 15)
          .map((f) => `<li><code>${escapeHtml(f.path)}</code> — ${escapeHtml(f.reason)}</li>`)
          .join('');
        const extra = d.failedAssets.length > 15 ? `<div>... dan ${d.failedAssets.length - 15} aset lainnya.</div>` : '';
        html += `<div style="margin-top:6px;color:#fda4af;"><strong>Aset Gagal/Hilang (${d.failedAssets.length}):</strong><ul style="margin:4px 0 0 16px;padding:0;">${items}</ul>${extra}</div>`;
      }
      gridEl.innerHTML = html;
    }

    if (btnRecheck) {
      btnRecheck.onclick = async () => {
        btnRecheck.disabled = true;
        if (statusEl) statusEl.textContent = 'Memeriksa ulang integritas cache...';
        await this._renderDiagnosticsPanel();
        btnRecheck.disabled = false;
        if (statusEl) statusEl.textContent = 'Pemeriksaan ulang selesai.';
      };
    }

    if (btnRecover) {
      btnRecover.onclick = async () => {
        btnRecover.disabled = true;
        if (statusEl) statusEl.textContent = 'Mengunduh aset yang hilang...';
        const res = await this.updateSystem.recoverMissingAssets();
        btnRecover.disabled = false;
        if (res?.ok) {
          const miss = res.data?.missingCount ?? 0;
          if (statusEl) {
            statusEl.textContent = miss === 0
              ? 'Semua aset wajib berhasil diunduh dan divalidasi. Siap Offline!'
              : `Sebagian aset berhasil dipulihkan. Masih tersisa ${miss} aset belum tersedia.`;
          }
          if (miss === 0) {
            this.setOfflineStatus({ state: 'ready', label: 'Siap Offline' });
          }
        } else if (statusEl) {
          statusEl.textContent = res?.error || 'Gagal mengunduh aset yang hilang.';
        }
        this._renderDiagnosticsPanel();
      };
    }

    if (btnCheck) {
      btnCheck.onclick = async () => {
        btnCheck.disabled = true;
        if (statusEl) statusEl.textContent = 'Memeriksa pembaruan...';
        await this.updateSystem.checkForUpdates();
        btnCheck.disabled = false;
        this._renderUpdateManager();
      };
    }

    if (btnUpdate) {
      btnUpdate.onclick = async () => {
        btnUpdate.disabled = true;
        if (statusEl) statusEl.textContent = 'Menerapkan pembaruan...';
        const res = await this.updateSystem.applyUpdate();
        btnUpdate.disabled = false;
        if (!res?.ok && statusEl) {
          statusEl.textContent = this.updateSystem.getState().message;
        }
        this._renderDiagnosticsPanel();
      };
    }

    if (btnRepair && modal) {
      btnRepair.onclick = () => {
        modal.classList.remove('is-hidden');
      };
    }
    if (btnCancel && modal) {
      btnCancel.onclick = () => {
        modal.classList.add('is-hidden');
      };
    }
    if (btnConfirm && modal) {
      btnConfirm.onclick = async () => {
        modal.classList.add('is-hidden');
        if (statusEl) statusEl.textContent = 'Memperbaiki & memvalidasi cache Space Impact...';
        const res = await this.updateSystem.repairCache();
        if (statusEl) {
          statusEl.textContent = res?.ok
            ? 'Cache aplikasi berhasil diperbaiki tanpa menghapus data pemain.'
            : `Gagal memperbaiki cache: ${res?.error || 'tidak diketahui'}`;
        }
        if (res?.ok && res.data?.missingCount === 0) {
          this.setOfflineStatus({ state: 'ready', label: 'Siap Offline' });
        }
        this._renderDiagnosticsPanel();
      };
    }

    if (btnCopy) {
      btnCopy.onclick = async () => {
        const text = this.updateSystem.formatDiagnosticsReport(d);
        try {
          if (globalThis.navigator?.clipboard?.writeText) {
            await globalThis.navigator.clipboard.writeText(text);
            if (statusEl) statusEl.textContent = 'Laporan diagnostik disalin ke clipboard.';
          } else if (statusEl) {
            statusEl.textContent = 'Clipboard tidak didukung browser ini.';
          }
        } catch {
          if (statusEl) statusEl.textContent = 'Gagal menyalin ke clipboard.';
        }
      };
    }
  }

  _renderCustomization(container, allUnits) {
    if (!container || !this.cosmeticSystem) return;
    if (!this._workshopUnitId || !allUnits.some((u) => u.id === this._workshopUnitId)) {
      this._workshopUnitId = this.storage.getSettings().selectedUnitId || allUnits[0]?.id || 'starfighter_default';
    }
    const unit = allUnits.find((u) => u.id === this._workshopUnitId) || allUnits[0];
    const eq = this.cosmeticSystem.getUnitCosmetics(unit.id);
    const catalog = this.cosmeticSystem.getCatalogWithStatus();
    const activeSkin = catalog.find((c) => c.id === eq.skin);
    const activeAura = catalog.find((c) => c.id === eq.aura);

    const slotOptions = (cat, currentId) =>
      catalog
        .filter((c) => c.category === cat)
        .map(
          (c) =>
            `<option value="${escapeHtml(c.id)}" ${c.id === currentId ? 'selected' : ''} ${c.owned ? '' : 'disabled'}>${escapeHtml(c.name)} (${escapeHtml(c.rarity)})${c.owned ? '' : ` 🔒 ${escapeHtml(c.requirementLabel)}`}</option>`
        )
        .join('');

    container.innerHTML = `
      <div class="workshop-unit-head">
        <img src="${escapeHtml(unit.spritePath || './assets/modern/ships/starfighter.png')}" alt="${escapeHtml(unit.name)}" class="workshop-unit-img" style="filter:${activeSkin?.filter || 'none'};box-shadow:${activeAura?.color ? `0 0 18px ${activeAura.color}` : 'none'};" />
        <div style="flex:1;min-width:0;">
          <label class="field">
            <span>Pilih Unit untuk Kustomisasi</span>
            <select id="cust-unit-select">${allUnits.map((u) => `<option value="${escapeHtml(u.id)}" ${u.id === unit.id ? 'selected' : ''}>${escapeHtml(u.name)}</option>`).join('')}</select>
          </label>
        </div>
      </div>
      <div class="form-grid">
        <label class="field"><span>Tema Skin</span><select data-cust-slot="skin">${slotOptions('skin', eq.skin)}</select></label>
        <label class="field"><span>Engine Trail</span><select data-cust-slot="trail">${slotOptions('trail', eq.trail)}</select></label>
        <label class="field"><span>Efek Proyektil</span><select data-cust-slot="projectile">${slotOptions('projectile', eq.projectile)}</select></label>
        <label class="field"><span>Aura Karakter</span><select data-cust-slot="aura">${slotOptions('aura', eq.aura)}</select></label>
        <label class="field"><span>Efek Ledakan</span><select data-cust-slot="explosion">${slotOptions('explosion', eq.explosion)}</select></label>
      </div>
      <div class="panel-actions" style="margin-top:10px;">
        <button type="button" class="btn" id="btn-cust-reset">🔄 Reset Default</button>
      </div>
      <div class="workshop-rule-note">ℹ️ Kosmetik hanya mengubah tampilan visual dan <strong>tidak</strong> memengaruhi statistik tempur, hitbox, atau balancing.</div>
    `;

    const uSel = container.querySelector('#cust-unit-select');
    if (uSel) {
      uSel.onchange = () => {
        this._workshopUnitId = uSel.value;
        this._renderHangar();
      };
    }
    container.querySelectorAll('[data-cust-slot]').forEach((sel) => {
      sel.onchange = () => {
        this.cosmeticSystem.equipForUnit(unit.id, sel.value);
        this._renderHangar();
      };
    });
    const resetBtn = container.querySelector('#btn-cust-reset');
    if (resetBtn) {
      resetBtn.onclick = () => {
        this.cosmeticSystem.resetUnitCosmetics(unit.id);
        this._renderHangar();
      };
    }
  }

  _renderCosmeticShop(container) {
    if (!container || !this.cosmeticSystem || !this.resourceSystem) return;
    const bal = this.resourceSystem.getBalance();
    const cats = [
      { id: 'skin', label: 'Skin' },
      { id: 'trail', label: 'Trail' },
      { id: 'projectile', label: 'Proyektil' },
      { id: 'aura', label: 'Aura' },
      { id: 'explosion', label: 'Ledakan' },
      { id: 'avatar', label: 'Avatar' },
      { id: 'frame', label: 'Bingkai' },
      { id: 'title', label: 'Gelar' },
    ];
    const items = this.cosmeticSystem.getCatalogWithStatus(this._shopCategory);

    container.innerHTML = `
      <div class="workshop-bar">
        <span>🪙 Credits: <strong>${bal.credits.toLocaleString('id-ID')}</strong> • 💎 Crystal: <strong>${bal.crystals}</strong></span>
        <span>Total Katalog: <strong>77 Kosmetik</strong></span>
      </div>
      <div class="panel-actions" style="margin-bottom:8px;flex-wrap:wrap;">
        ${cats.map((c) => `<button type="button" class="btn ${c.id === this._shopCategory ? 'btn-primary' : ''}" data-shop-cat="${c.id}">${c.label}</button>`).join('')}
      </div>
      <div class="missions-list">
        ${items
          .map((item) => {
            const isShop = item.unlock?.type === 'shop';
            const btnLabel = item.owned ? '✓ Dimiliki' : isShop ? `Beli (${item.requirementLabel})` : 'Terkunci';
            return `
              <div class="mission-card ${item.owned ? 'is-claimed' : ''}">
                <div class="mission-info">
                  <strong>${item.icon ? `${item.icon} ` : ''}${escapeHtml(item.name)}</strong> <small>(${escapeHtml(item.rarity)})</small>
                  <div class="muted-text" style="font-size:0.76rem;">${escapeHtml(item.requirementLabel)}</div>
                </div>
                <button type="button" class="btn ${!item.owned && isShop ? 'btn-primary' : ''}" data-buy-cosmetic="${escapeHtml(item.id)}" ${!item.owned && isShop ? '' : 'disabled'}>
                  ${btnLabel}
                </button>
              </div>
            `;
          })
          .join('')}
      </div>
      <p id="shop-status-msg" class="muted-text" aria-live="polite" style="margin-top:6px;"></p>
    `;

    container.querySelectorAll('[data-shop-cat]').forEach((btn) => {
      btn.onclick = () => {
        this._shopCategory = btn.dataset.shopCat;
        this._renderHangar();
      };
    });
    container.querySelectorAll('[data-buy-cosmetic]').forEach((btn) => {
      btn.onclick = () => {
        const res = this.cosmeticSystem.purchaseCosmetic(btn.dataset.buyCosmetic);
        this._renderHangar();
        const msgEl = container.querySelector('#shop-status-msg');
        if (msgEl) msgEl.textContent = res.ok ? `✓ ${res.item.name} berhasil dibeli!` : res.message || 'Pembelian gagal.';
      };
    });
  }
}
