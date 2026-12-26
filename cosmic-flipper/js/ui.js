(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    settings: 'cf_settings_v1',
    scores: 'cf_highscores_v1',
    achievements: 'cf_achievements_v1',
    save: 'cf_resumable_v1'
  };

  const I18N = {
    en: {
      score: 'SCORE', highScore: 'HIGH SCORE', balls: 'BALLS', multiplier: 'MULT',
      digitalScoreboard: 'GALACTIC TELEMETRY', rank: 'RANK', activeMission: 'ACTIVE MISSION',
      launchPower: 'LAUNCH POWER', quickActions: 'COMMAND DECK', controls: 'CONTROLS',
      systemStatus: 'SYSTEM', pause: 'Pause', mute: 'Mute', fullscreen: 'Fullscreen',
      mainMenu: 'Menu', installApp: 'Install App', newGame: 'New Game', continueGame: 'Continue',
      howToPlay: 'How to Play', highScores: 'High Scores', achievements: 'Achievements',
      settings: 'Settings', credits: 'Credits', flipLeft: 'LEFT', flipRight: 'RIGHT',
      launch: 'LAUNCH', leftFlipper: 'Left Flipper', rightFlipper: 'Right Flipper',
      launchHold: 'Hold & Release Launch', nudge: 'Nudge Left / Right', muteFull: 'Mute / Fullscreen',
      updateReady: 'A new version is ready!', updateNow: 'Update', resume: 'Resume',
      restart: 'Restart', close: 'Close', saveScore: 'Save Score', gameOver: 'GAME OVER',
      paused: 'PAUSED', confirmRestart: 'Restart current game? Progress will be lost.',
      difficulty: 'Difficulty', language: 'Language', musicVol: 'Music Volume', sfxVol: 'SFX Volume',
      visualFx: 'Visual Effects', vibration: 'Vibration', touchZones: 'Playfield Touch Zones',
      clearSave: 'Clear Saved Game'
    },
    id: {
      score: 'SKOR', highScore: 'SKOR TERTINGGI', balls: 'BOLA', multiplier: 'KALI',
      digitalScoreboard: 'TELEMETRI GALAKSI', rank: 'PANGKAT', activeMission: 'MISI AKTIF',
      launchPower: 'DAYA LUNCUR', quickActions: 'DEK KOMANDO', controls: 'KONTROL',
      systemStatus: 'SISTEM', pause: 'Jeda', mute: 'Bisu', fullscreen: 'Layar Penuh',
      mainMenu: 'Menu', installApp: 'Pasang Aplikasi', newGame: 'Permainan Baru', continueGame: 'Lanjutkan',
      howToPlay: 'Cara Bermain', highScores: 'Skor Tertinggi', achievements: 'Pencapaian',
      settings: 'Pengaturan', credits: 'Kredit', flipLeft: 'KIRI', flipRight: 'KANAN',
      launch: 'LUNCUR', leftFlipper: 'Flipper Kiri', rightFlipper: 'Flipper Kanan',
      launchHold: 'Tahan & Lepas Luncur', nudge: 'Goyang Kiri / Kanan', muteFull: 'Bisu / Layar Penuh',
      updateReady: 'Versi baru tersedia!', updateNow: 'Perbarui', resume: 'Lanjutkan',
      restart: 'Ulangi', close: 'Tutup', saveScore: 'Simpan Skor', gameOver: 'PERMAINAN SELESAI',
      paused: 'DIJEDA', confirmRestart: 'Ulangi permainan saat ini? Progres akan hilang.',
      difficulty: 'Kesulitan', language: 'Bahasa', musicVol: 'Volume Musik', sfxVol: 'Volume SFX',
      visualFx: 'Efek Visual', vibration: 'Getaran', touchZones: 'Zona Sentuh Arena',
      clearSave: 'Hapus Simpanan'
    }
  };

  const memoryFallback = {};

  function safeRead(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && typeof parsed === typeof fallback ? parsed : fallback;
    } catch (e) {
      return memoryFallback[key] !== undefined ? memoryFallback[key] : fallback;
    }
  }

  function safeWrite(key, val) {
    memoryFallback[key] = val;
    try {
      global.localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function safeRemove(key) {
    delete memoryFallback[key];
    try { global.localStorage.removeItem(key); } catch (e) {}
  }

  const DEFAULT_SETTINGS = {
    difficulty: 'normal',
    language: 'en',
    musicVolume: 0.35,
    sfxVolume: 0.7,
    muted: false,
    fxEnabled: true,
    vibration: true,
    touchZones: false
  };

  class UIController {
    constructor() {
      this.settings = Object.assign({}, DEFAULT_SETTINGS, safeRead(STORAGE_KEYS.settings, {}));
      this.highScores = safeRead(STORAGE_KEYS.scores, []);
      if (!Array.isArray(this.highScores)) this.highScores = [];
      this.achievements = safeRead(STORAGE_KEYS.achievements, {});
      if (typeof this.achievements !== 'object') this.achievements = {};
      this.toastTimer = null;
      this.els = {
        hudScore: document.getElementById('hudScore'),
        hudHighScore: document.getElementById('hudHighScore'),
        hudBalls: document.getElementById('hudBalls'),
        hudMult: document.getElementById('hudMult'),
        sideScore: document.getElementById('sideScore'),
        sideHighScore: document.getElementById('sideHighScore'),
        sideBalls: document.getElementById('sideBalls'),
        sideMult: document.getElementById('sideMult'),
        sideRank: document.getElementById('sideRank'),
        sideRankBar: document.getElementById('sideRankBar'),
        sideMissionName: document.getElementById('sideMissionName'),
        sideMissionDesc: document.getElementById('sideMissionDesc'),
        sideMissionBar: document.getElementById('sideMissionBar'),
        sideMissionProgress: document.getElementById('sideMissionProgress'),
        sidePowerBar: document.getElementById('sidePowerBar'),
        sideStatusTicker: document.getElementById('sideStatusTicker'),
        mobileRank: document.getElementById('mobileRank'),
        mobileMission: document.getElementById('mobileMission'),
        mobileMissionProg: document.getElementById('mobileMissionProg'),
        mobilePowerBar: document.getElementById('mobilePowerBar'),
        toastBanner: document.getElementById('toastBanner'),
        menuOverlay: document.getElementById('menuOverlay'),
        modalOverlay: document.getElementById('modalOverlay'),
        modalTitle: document.getElementById('modalTitle'),
        modalBody: document.getElementById('modalBody'),
        modalFooter: document.getElementById('modalFooter'),
        btnContinue: document.getElementById('btnContinue'),
        touchZones: document.getElementById('playfieldTouchZones'),
        btnMuteTop: document.getElementById('btnMuteTop')
      };
    }

    t(key) {
      const lang = I18N[this.settings.language] || I18N.en;
      return lang[key] || I18N.en[key] || key;
    }

    applyLanguage() {
      document.documentElement.lang = this.settings.language;
      document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        el.textContent = this.t(key);
      });
    }

    saveSettings() {
      safeWrite(STORAGE_KEYS.settings, this.settings);
      this.els.touchZones.classList.toggle('hidden', !this.settings.touchZones);
      this.els.btnMuteTop.textContent = this.settings.muted ? '🔇' : '🔊';
      this.applyLanguage();
    }

    getTopHighScore() {
      return this.highScores.length > 0 ? this.highScores[0].score : 0;
    }

    addHighScore(name, score, rank) {
      const cleanName = (String(name || 'PILOT').trim().slice(0, 14) || 'PILOT').toUpperCase();
      this.highScores.push({ name: cleanName, score: Math.floor(score), rank: rank || 'Star Rookie', date: Date.now() });
      this.highScores.sort((a, b) => b.score - a.score);
      this.highScores = this.highScores.slice(0, 10);
      safeWrite(STORAGE_KEYS.scores, this.highScores);
    }

    unlockAchievement(id) {
      if (this.achievements[id]) return false;
      this.achievements[id] = Date.now();
      safeWrite(STORAGE_KEYS.achievements, this.achievements);
      const def = global.CosmicMissions.ACHIEVEMENTS.find((a) => a.id === id);
      if (def) this.showToast('ACHIEVEMENT: ' + def.name);
      return true;
    }

    saveResumable(state) {
      safeWrite(STORAGE_KEYS.save, state);
      this.updateContinueVisibility();
    }

    loadResumable() {
      return safeRead(STORAGE_KEYS.save, null);
    }

    clearResumable() {
      safeRemove(STORAGE_KEYS.save);
      this.updateContinueVisibility();
    }

    updateContinueVisibility() {
      const hasSave = !!this.loadResumable();
      this.els.btnContinue.classList.toggle('hidden', !hasSave);
    }

    updateHud(data) {
      const hi = Math.max(this.getTopHighScore(), data.score);
      const scoreStr = data.score.toLocaleString();
      const hiStr = hi.toLocaleString();
      const multStr = data.multiplier + 'x';
      const pct = Math.min(100, Math.round((data.missionProgress / Math.max(1, data.missionGoal)) * 100));
      const pwrPct = Math.round(data.power * 100);

      this.els.hudScore.textContent = scoreStr;
      this.els.hudHighScore.textContent = hiStr;
      this.els.hudBalls.textContent = data.balls;
      this.els.hudMult.textContent = multStr;

      this.els.sideScore.textContent = scoreStr;
      this.els.sideHighScore.textContent = hiStr;
      this.els.sideBalls.textContent = data.balls;
      this.els.sideMult.textContent = multStr;
      this.els.sideRank.textContent = data.rank;
      this.els.sideRankBar.style.width = Math.round(data.rankProgress * 100) + '%';
      this.els.sideMissionName.textContent = data.missionName;
      this.els.sideMissionDesc.textContent = data.missionDesc;
      this.els.sideMissionBar.style.width = pct + '%';
      this.els.sideMissionProgress.textContent = data.missionProgress + ' / ' + data.missionGoal;
      this.els.sidePowerBar.style.width = pwrPct + '%';
      this.els.sideStatusTicker.textContent = data.ticker;

      this.els.mobileRank.textContent = data.rank;
      this.els.mobileMission.textContent = data.missionName;
      this.els.mobileMissionProg.textContent = data.missionProgress + '/' + data.missionGoal;
      this.els.mobilePowerBar.style.width = pwrPct + '%';
    }

    showToast(msg) {
      const el = this.els.toastBanner;
      el.textContent = msg;
      el.classList.remove('hidden');
      if (this.toastTimer) global.clearTimeout(this.toastTimer);
      this.toastTimer = global.setTimeout(() => el.classList.add('hidden'), 2400);
    }

    showMenu(show) {
      this.els.menuOverlay.classList.toggle('hidden', !show);
      if (show) this.updateContinueVisibility();
    }

    openModal(title, bodyHtml, buttons) {
      this.els.modalTitle.textContent = title;
      this.els.modalBody.innerHTML = bodyHtml;
      this.els.modalFooter.innerHTML = '';
      (buttons || [{ label: this.t('close'), cls: 'btn-ghost', onClick: () => this.closeModal() }]).forEach((b) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = b.cls || 'btn-ghost';
        btn.textContent = b.label;
        btn.addEventListener('click', b.onClick);
        this.els.modalFooter.appendChild(btn);
      });
      this.els.modalOverlay.classList.remove('hidden');
    }

    closeModal() {
      this.els.modalOverlay.classList.add('hidden');
    }

    showHowToPlay() {
      const html = `
        <p><strong>Objective:</strong> Keep the ball in play, complete all 8 Galactic Missions, earn Rank Promotions, and chase the Top-10 High Scores!</p>
        <p><strong>Scoring:</strong> Bumper 500 • Slingshot 100 • Rollover 250 • Drop Target 1,000 • Spinner 100/rot • Ramp 5,000 • Target Sequence 10,000 • Missions 25,000–250,000 • Jackpot 100,000+.</p>
        <p><strong>Desktop:</strong> Z / ← Left Flipper • / / → Right Flipper • Hold/Release Space to Launch • X / C Nudge • P / Esc Pause • M Mute • F Fullscreen.</p>
        <p><strong>Mobile/Tablet:</strong> Use large Left/Right flipper buttons (supports simultaneous multitouch), hold/release Launch, or enable Playfield Touch Zones in Settings.</p>
      `;
      this.openModal(this.t('howToPlay'), html);
    }

    showHighScores() {
      let rows = '';
      if (this.highScores.length === 0) {
        rows = '<tr><td colspan="4" style="text-align:center;color:#92a6cc;">No scores recorded yet.</td></tr>';
      } else {
        this.highScores.forEach((s, i) => {
          rows += `<tr><td>#${i + 1}</td><td>${s.name}</td><td>${s.rank}</td><td class="mono">${s.score.toLocaleString()}</td></tr>`;
        });
      }
      const html = `<table class="score-table"><thead><tr><th>#</th><th>Pilot</th><th>Rank</th><th>Score</th></tr></thead><tbody>${rows}</tbody></table>`;
      this.openModal(this.t('highScores'), html);
    }

    showAchievements() {
      const list = global.CosmicMissions.ACHIEVEMENTS.map((a) => {
        const unlocked = !!this.achievements[a.id];
        return `<div class="ach-item ${unlocked ? 'unlocked' : ''}">
          <div><strong>${a.name}</strong><div style="font-size:12px;color:#92a6cc;">${a.desc}</div></div>
          <span>${unlocked ? '🏆' : '🔒'}</span>
        </div>`;
      }).join('');
      this.openModal(this.t('achievements'), list);
    }

    showCredits() {
      const html = `
        <p><strong>Cosmic Flipper – Galactic Mission</strong></p>
        <p>An original retro-futuristic HTML5 Canvas 2D &amp; Web Audio API pinball experience crafted with zero external dependencies.</p>
        <p style="color:#92a6cc;font-size:12px;">All table geometry, procedural artwork, synthesized music, sound effects, and missions are 100% original and work completely offline.</p>
      `;
      this.openModal(this.t('credits'), html);
    }

    showSettings(onChange) {
      const s = this.settings;
      const html = `
        <div class="setting-row"><label>${this.t('difficulty')}</label>
          <select id="setDiff">
            <option value="easy" ${s.difficulty === 'easy' ? 'selected' : ''}>Easy</option>
            <option value="normal" ${s.difficulty === 'normal' ? 'selected' : ''}>Normal</option>
            <option value="hard" ${s.difficulty === 'hard' ? 'selected' : ''}>Hard</option>
          </select>
        </div>
        <div class="setting-row"><label>${this.t('language')}</label>
          <select id="setLang">
            <option value="en" ${s.language === 'en' ? 'selected' : ''}>English</option>
            <option value="id" ${s.language === 'id' ? 'selected' : ''}>Bahasa Indonesia</option>
          </select>
        </div>
        <div class="setting-row"><label>${this.t('musicVol')}</label>
          <input id="setMusic" type="range" min="0" max="1" step="0.05" value="${s.musicVolume}">
        </div>
        <div class="setting-row"><label>${this.t('sfxVol')}</label>
          <input id="setSfx" type="range" min="0" max="1" step="0.05" value="${s.sfxVolume}">
        </div>
        <div class="setting-row"><label>${this.t('visualFx')}</label>
          <input id="setFx" type="checkbox" ${s.fxEnabled ? 'checked' : ''}>
        </div>
        <div class="setting-row"><label>${this.t('vibration')}</label>
          <input id="setVib" type="checkbox" ${s.vibration ? 'checked' : ''}>
        </div>
        <div class="setting-row"><label>${this.t('touchZones')}</label>
          <input id="setZones" type="checkbox" ${s.touchZones ? 'checked' : ''}>
        </div>
      `;
      this.openModal(this.t('settings'), html, [
        {
          label: this.t('close'),
          cls: 'btn-primary',
          onClick: () => {
            s.difficulty = document.getElementById('setDiff').value;
            s.language = document.getElementById('setLang').value;
            s.musicVolume = parseFloat(document.getElementById('setMusic').value);
            s.sfxVolume = parseFloat(document.getElementById('setSfx').value);
            s.fxEnabled = document.getElementById('setFx').checked;
            s.vibration = document.getElementById('setVib').checked;
            s.touchZones = document.getElementById('setZones').checked;
            this.saveSettings();
            if (onChange) onChange(s);
            this.closeModal();
          }
        }
      ]);
    }

    showGameOver(score, rank, onRestart, onMenu) {
      const html = `
        <div style="text-align:center;margin-bottom:12px;">
          <div style="font-size:28px;font-weight:900;color:#38e8ff;" class="mono">${score.toLocaleString()}</div>
          <div style="color:#ff8a2a;font-weight:700;">${rank}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <label for="pilotNameInput">Enter Pilot Callsign:</label>
          <input id="pilotNameInput" class="name-input" type="text" maxlength="14" value="COMMANDER" autocomplete="off">
        </div>
      `;
      this.openModal(this.t('gameOver'), html, [
        {
          label: this.t('saveScore'),
          cls: 'btn-primary',
          onClick: () => {
            const name = document.getElementById('pilotNameInput').value;
            this.addHighScore(name, score, rank);
            this.closeModal();
            this.showHighScores();
          }
        },
        { label: this.t('restart'), cls: 'btn-secondary', onClick: () => { this.closeModal(); onRestart(); } },
        { label: this.t('mainMenu'), cls: 'btn-ghost', onClick: () => { this.closeModal(); onMenu(); } }
      ]);
    }
  }

  global.CosmicUI = UIController;
})(window);
