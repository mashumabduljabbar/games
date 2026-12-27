(function (global) {
  'use strict';

  const fmtNum = (n) => Math.floor(Number(n) || 0).toLocaleString('id-ID');
  const fmtDate = (ts) => {
    try {
      return new Date(ts).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (e) {
      return '-';
    }
  };
  const fmtDuration = (sec) => {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + 'm ' + (r < 10 ? '0' : '') + r + 'd';
  };
  const diffLabel = (d) => (d === 'easy' ? 'Mudah' : d === 'hard' ? 'Sulit' : 'Normal');

  const DEFAULT_SETTINGS = {
    difficulty: 'normal',
    musicVolume: 0.35,
    sfxVolume: 0.7,
    muted: false,
    fxEnabled: true,
    vibration: true,
    touchZones: false
  };

  class UIController {
    constructor() {
      this.settings = Object.assign({}, DEFAULT_SETTINGS);
      this.notifQueue = [];
      this.activeNotif = null;
      this.notifTimer = null;
      this.lastNotifKey = '';
      this.lastNotifAt = 0;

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
        countdownBar: document.getElementById('countdownBar'),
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

    async loadFromStorage() {
      await global.CosmicStorage.init();
      const savedSettings = global.CosmicStorage.get('settings') || {};
      this.settings = Object.assign({}, DEFAULT_SETTINGS, savedSettings);
      this.applySettingsUI();
      this.updateContinueVisibility();
    }

    applySettingsUI() {
      this.els.touchZones.classList.toggle('hidden', !this.settings.touchZones);
      this.els.btnMuteTop.textContent = this.settings.muted ? '🔇' : '🔊';
    }

    saveSettings() {
      this.applySettingsUI();
      global.CosmicStorage.set('settings', this.settings);
    }

    getTopHighScore() {
      const scores = global.CosmicStorage.get('scores') || [];
      const stats = global.CosmicStorage.get('stats') || {};
      return Math.max(scores.length > 0 ? scores[0].score : 0, stats.personalBest || 0);
    }

    unlockAchievement(id) {
      const ach = global.CosmicStorage.get('achievements') || {};
      if (ach[id]) return false;
      ach[id] = Date.now();
      global.CosmicStorage.set('achievements', ach);
      const def = global.CosmicMissions.ACHIEVEMENTS.find((a) => a.id === id);
      if (def) {
        this.pushNotification({
          key: 'ach_' + id,
          title: 'PENCAPAIAN TERBUKA!',
          detail: def.name,
          priority: 4,
          duration: 3000,
          accent: '#3df59e'
        });
      }
      return true;
    }

    saveResumable(state) {
      global.CosmicStorage.set('save', state);
      this.updateContinueVisibility();
    }

    loadResumable() {
      return global.CosmicStorage.get('save');
    }

    clearResumable() {
      global.CosmicStorage.remove('save');
      this.updateContinueVisibility();
    }

    updateContinueVisibility() {
      const hasSave = !!this.loadResumable();
      this.els.btnContinue.classList.toggle('hidden', !hasSave);
    }

    // Centralized Priority-Queued, Deduplicated Notification System
    pushNotification(n) {
      const now = Date.now();
      if (n.key && n.key === this.lastNotifKey && now - this.lastNotifAt < 1200) return;
      this.lastNotifKey = n.key || '';
      this.lastNotifAt = now;

      if (this.activeNotif && (n.priority || 2) > (this.activeNotif.priority || 2)) {
        this.showNotifNow(n);
        return;
      }
      if (!this.activeNotif) {
        this.showNotifNow(n);
      } else {
        if (this.notifQueue.length < 4) {
          this.notifQueue.push(n);
          this.notifQueue.sort((a, b) => (b.priority || 2) - (a.priority || 2));
        }
      }
    }

    showNotifNow(n) {
      this.activeNotif = n;
      const el = this.els.toastBanner;
      el.style.borderColor = n.accent || '#38e8ff';
      el.innerHTML = `<div class="toast-title" style="color:${n.accent || '#38e8ff'}">${n.title}</div>` +
        (n.detail ? `<div class="toast-detail">${n.detail}</div>` : '');
      el.classList.remove('hidden');
      if (this.notifTimer) global.clearTimeout(this.notifTimer);
      const dur = Math.min(4000, Math.max(2000, n.duration || 2600));
      this.notifTimer = global.setTimeout(() => {
        this.activeNotif = null;
        if (this.notifQueue.length > 0) {
          this.showNotifNow(this.notifQueue.shift());
        } else {
          el.classList.add('hidden');
        }
      }, dur);
    }

    updateHud(data) {
      const hi = Math.max(this.getTopHighScore(), data.score);
      const scoreStr = fmtNum(data.score);
      const hiStr = fmtNum(hi);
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

      // Persistent countdown pills for timed rewards
      const pills = [];
      if (data.ballSaverSec > 0) pills.push(`<span class="cd-pill green">🛡 Pelindung ${data.ballSaverSec}d</span>`);
      if (data.comboCount >= 2 && data.comboSec > 0) pills.push(`<span class="cd-pill cyan">⚡ Kombo ${data.comboCount}x (${data.comboSec}d)</span>`);
      if (data.multiballActive) pills.push(`<span class="cd-pill purple">🔥 Multi Bola (${data.activeBalls})</span>`);
      else if (data.multiballReady) pills.push(`<span class="cd-pill orange">🎯 Multi Bola Siap!</span>`);
      else if (data.lockCount > 0) pills.push(`<span class="cd-pill purple">🔒 Kunci ${data.lockCount}/3</span>`);
      this.els.countdownBar.innerHTML = pills.join('');
    }

    showMenu(show) {
      this.els.menuOverlay.classList.toggle('hidden', !show);
      if (show) this.updateContinueVisibility();
    }

    openModal(title, bodyHtml, buttons) {
      this.els.modalTitle.textContent = title;
      this.els.modalBody.innerHTML = bodyHtml;
      this.els.modalFooter.innerHTML = '';
      (buttons || [{ label: 'Tutup', cls: 'btn-ghost', onClick: () => this.closeModal() }]).forEach((b) => {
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
        <div class="help-section">
          <h3>Kontrol</h3>
          <p><strong>Desktop:</strong> <kbd>Z</kbd>/<kbd>←</kbd> Flipper Kiri • <kbd>/</kbd>/<kbd>→</kbd> Flipper Kanan • Tahan &amp; Lepas <kbd>Spasi</kbd> Luncurkan Bola • <kbd>X</kbd>/<kbd>C</kbd> Guncang Meja • <kbd>P</kbd>/<kbd>Esc</kbd> Jeda • <kbd>M</kbd> Bisu • <kbd>F</kbd> Layar Penuh.</p>
          <p><strong>HP / Tablet:</strong> Gunakan tombol besar <strong>KIRI</strong> &amp; <strong>KANAN</strong> (mendukung sentuhan bersamaan), tahan &amp; lepas <strong>LUNCUR</strong>, atau aktifkan <em>Zona Sentuh Arena</em> di Pengaturan.</p>
        </div>
        <div class="help-section">
          <h3>Alur 3 Bola &amp; Permainan Berakhir</h3>
          <p>Anda memulai dengan <strong>3 kesempatan bola</strong>. Setiap bola jatuh menghitung bonus akhir bola. <strong>Permainan Berakhir</strong> hanya saat seluruh bola aktif dan kesempatan bola habis.</p>
        </div>
        <div class="help-section">
          <h3>Panduan Target &amp; Hadiah</h3>
          <ul class="target-guide">
            <li><span class="dot green"></span><strong>Pelindung Bola:</strong> Aktif otomatis <strong>15 detik</strong> setiap peluncuran bola baru (diperpanjang hingga <strong>30 detik</strong> dari hadiah misi). Bola yang jatuh dikembalikan tanpa mengurangi kesempatan.</li>
            <li><span class="dot purple"></span><strong>Multi Bola (3 Bola):</strong> Tembak <strong>3 target KUNCI ungu</strong> di sisi kiri, lalu tembak <strong>Ramp Orbit</strong> atau <strong>Portal Warp</strong> untuk melepaskan 3 bola sekaligus!</li>
            <li><span class="dot cyan"></span><strong>Jackpot &amp; Super Jackpot:</strong> Saat Multi Bola aktif, tembak <strong>Ramp</strong> atau <strong>Portal Warp</strong> untuk <strong>Jackpot 100.000</strong>. Kumpulkan 3 Jackpot dalam satu Multi Bola untuk <strong>Super Jackpot 500.000</strong>!</li>
            <li><span class="dot orange"></span><strong>Tembakan Tepat (Skill Shot):</strong> Kenai lintasan atas <strong>O-R-B</strong> atau <strong>Ramp</strong> sesaat setelah peluncuran untuk <strong>+25.000</strong>.</li>
            <li><span class="dot green"></span><strong>Bola Tambahan:</strong> Diraih otomatis pada skor <strong>500.000</strong>, <strong>2.000.000</strong>, dan setelah menyelesaikan <strong>3 misi berbeda</strong> (masing-masing 1x per permainan).</li>
            <li><span class="dot cyan"></span><strong>Kombo &amp; Pengganda Bonus:</strong> Tembakan beruntun dalam <strong>5 detik</strong> meningkatkan Kombo. Nyalakan ketiga lintasan atas <strong>O-R-B</strong> untuk menaikkan Pengganda Bonus (<strong>2x / 3x / 5x / 10x</strong>).</li>
            <li><span class="dot orange"></span><strong>Misi &amp; Pangkat:</strong> Kenai 2 target/lintasan untuk memulai salah satu dari <strong>8 Misi Galaksi</strong> dan naik melalui <strong>9 Pangkat</strong> hingga <em>Legenda Galaksi</em>.</li>
            <li><span class="dot red"></span><strong>Guncangan &amp; Tilt:</strong> Guncang meja untuk menyelamatkan bola, namun guncangan berlebihan memicu <strong>TILT</strong> dan mengunci flipper.</li>
          </ul>
        </div>
      `;
      this.openModal('Cara Bermain', html);
    }

    showHighScores() {
      const scores = global.CosmicStorage.get('scores') || [];
      let rows = '';
      if (scores.length === 0) {
        rows = '<tr><td colspan="5" style="text-align:center;color:#92a6cc;padding:18px;">Belum ada rekor</td></tr>';
      } else {
        scores.forEach((s, i) => {
          rows += `<tr>
            <td>#${i + 1}</td>
            <td><strong>${s.name}</strong><div style="font-size:11px;color:#92a6cc;">${fmtDate(s.date)} • ${diffLabel(s.difficulty)}</div></td>
            <td>${s.rank}</td>
            <td class="mono" style="text-align:right;">${fmtNum(s.score)}</td>
          </tr>`;
        });
      }
      const html = `<table class="score-table"><thead><tr><th>#</th><th>Pemain</th><th>Pangkat</th><th style="text-align:right;">Skor</th></tr></thead><tbody>${rows}</tbody></table>`;
      this.openModal('Rekor Tertinggi', html);
    }

    showAchievements() {
      const ach = global.CosmicStorage.get('achievements') || {};
      const list = global.CosmicMissions.ACHIEVEMENTS.map((a) => {
        const unlocked = !!ach[a.id];
        return `<div class="ach-item ${unlocked ? 'unlocked' : ''}">
          <div><strong>${a.name}</strong><div style="font-size:12px;color:#92a6cc;">${a.desc}</div></div>
          <span>${unlocked ? '🏆' : '🔒'}</span>
        </div>`;
      }).join('');
      this.openModal('Pencapaian', list);
    }

    showCredits() {
      const html = `
        <p><strong>Cosmic Flipper – Galactic Mission</strong></p>
        <p>Gim pinball arkade retro-futuristik HTML5 Canvas 2D &amp; Web Audio API yang sepenuhnya orisinal dan dapat dimainkan offline.</p>
        <p style="color:#92a6cc;font-size:12px;">Seluruh desain meja, ilustrasi antariksa &amp; roket prosedural, musik sintetis, efek suara, dan misi dibuat khusus tanpa aset pihak ketiga.</p>
      `;
      this.openModal('Tentang Game', html);
    }

    showSettings(onChange) {
      const s = this.settings;
      const html = `
        <div class="setting-row"><label for="setDiff">Tingkat Kesulitan</label>
          <select id="setDiff">
            <option value="easy" ${s.difficulty === 'easy' ? 'selected' : ''}>Mudah</option>
            <option value="normal" ${s.difficulty === 'normal' ? 'selected' : ''}>Normal</option>
            <option value="hard" ${s.difficulty === 'hard' ? 'selected' : ''}>Sulit</option>
          </select>
        </div>
        <div class="setting-row"><label for="setMusic">Volume Musik</label>
          <input id="setMusic" type="range" min="0" max="1" step="0.05" value="${s.musicVolume}">
        </div>
        <div class="setting-row"><label for="setSfx">Volume Efek Suara</label>
          <input id="setSfx" type="range" min="0" max="1" step="0.05" value="${s.sfxVolume}">
        </div>
        <div class="setting-row"><label for="setFx">Efek Visual Penuh</label>
          <input id="setFx" type="checkbox" ${s.fxEnabled ? 'checked' : ''}>
        </div>
        <div class="setting-row"><label for="setVib">Getaran</label>
          <input id="setVib" type="checkbox" ${s.vibration ? 'checked' : ''}>
        </div>
        <div class="setting-row"><label for="setZones">Zona Sentuh Arena</label>
          <input id="setZones" type="checkbox" ${s.touchZones ? 'checked' : ''}>
        </div>
        <div class="setting-row" style="flex-wrap:wrap;gap:8px;border-bottom:none;padding-top:14px;">
          <button id="btnExportData" class="btn-ghost small" type="button">Ekspor Cadangan JSON</button>
          <button id="btnImportData" class="btn-ghost small" type="button">Impor Cadangan JSON</button>
          <button id="btnResetData" class="btn-accent small" type="button">Reset Data</button>
          <input id="importFileInput" type="file" accept="application/json" class="hidden">
        </div>
      `;
      this.openModal('Pengaturan', html, [
        {
          label: 'Simpan & Tutup',
          cls: 'btn-primary',
          onClick: () => {
            s.difficulty = document.getElementById('setDiff').value;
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

      document.getElementById('btnExportData').addEventListener('click', () => {
        const blob = new Blob([global.CosmicStorage.exportBackup()], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'cosmic-flipper-cadangan.json';
        a.click();
        URL.revokeObjectURL(url);
      });

      const fileInput = document.getElementById('importFileInput');
      document.getElementById('btnImportData').addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            await global.CosmicStorage.importBackup(reader.result);
            this.pushNotification({ key: 'imp_ok', title: 'CADANGAN BERHASIL DIIMPOR', detail: 'Rekor & pencapaian telah digabungkan', priority: 4, duration: 2800, accent: '#3df59e' });
          } catch (err) {
            this.pushNotification({ key: 'imp_err', title: 'IMPOR GAGAL', detail: 'File JSON cadangan tidak valid', priority: 4, duration: 2800, accent: '#ff4769' });
          }
        };
        reader.readAsText(file);
      });

      document.getElementById('btnResetData').addEventListener('click', () => {
        this.openModal('Konfirmasi Reset Data', '<p>Hapus semua Rekor Tertinggi, Pencapaian, dan permainan tersimpan? Tindakan ini tidak dapat dibatalkan.</p>', [
          {
            label: 'Ya, Hapus Semua',
            cls: 'btn-accent',
            onClick: async () => {
              await global.CosmicStorage.resetAllData();
              this.updateContinueVisibility();
              this.closeModal();
              this.pushNotification({ key: 'reset_ok', title: 'DATA DIRESET', detail: 'Semua rekor & pencapaian telah dihapus', priority: 4, duration: 2600, accent: '#ff8a2a' });
            }
          },
          { label: 'Batal', cls: 'btn-ghost', onClick: () => this.showSettings(onChange) }
        ]);
      });
    }

    async showGameOver(summary, onRestart, onMenu) {
      const stats = global.CosmicStorage.get('stats') || { gamesPlayed: 0, personalBest: 0, totalMissions: 0, totalJackpots: 0 };
      stats.gamesPlayed = (stats.gamesPlayed || 0) + 1;
      stats.totalMissions = (stats.totalMissions || 0) + (summary.missions || 0);
      stats.totalJackpots = (stats.totalJackpots || 0) + (summary.jackpots || 0);
      const prevBest = Math.max(this.getTopHighScore(), stats.personalBest || 0);
      const isNewRecord = summary.score > prevBest && summary.score > 0;
      const qualifiesTop10 = global.CosmicStorage.isQualifyingScore(summary.score);
      if (summary.score > (stats.personalBest || 0)) stats.personalBest = summary.score;
      await global.CosmicStorage.set('stats', stats);

      const defaultName = global.CosmicStorage.get('lastPlayer') || 'KOMANDAN';

      // Save qualifying score IMMEDIATELY using fallback name so closing/reopening never loses it
      if (qualifiesTop10) {
        await global.CosmicStorage.upsertHighScore({
          sessionId: summary.sessionId,
          name: defaultName,
          score: summary.score,
          date: Date.now(),
          difficulty: summary.difficulty,
          rank: summary.rank,
          missions: summary.missions,
          duration: summary.duration
        });
        if (isNewRecord) {
          this.pushNotification({ key: 'new_rec', title: 'REKOR BARU!', detail: fmtNum(summary.score) + ' poin!', priority: 5, duration: 3500, accent: '#ffe066' });
        }
      }

      const personalBestNow = Math.max(stats.personalBest || 0, summary.score);
      const html = `
        <div class="gameover-hero">
          ${qualifiesTop10 ? '<div class="new-record-badge">★ REKOR BARU TOP 10 ★</div>' : ''}
          <div class="hud-label">SKOR AKHIR</div>
          <div class="gameover-score mono">${fmtNum(summary.score)}</div>
          <div class="gameover-rank">${summary.rank}</div>
        </div>
        <div class="gameover-grid">
          <div class="go-stat"><span>Rekor Pribadi</span><strong class="mono">${fmtNum(personalBestNow)}</strong></div>
          <div class="go-stat"><span>Pangkat Terakhir</span><strong>${summary.rank}</strong></div>
          <div class="go-stat"><span>Misi Selesai</span><strong class="mono">${summary.missions}</strong></div>
          <div class="go-stat"><span>Jumlah Jackpot</span><strong class="mono">${summary.jackpots}</strong></div>
          <div class="go-stat"><span>Bola Tambahan</span><strong class="mono">${summary.extraBalls}</strong></div>
          <div class="go-stat"><span>Kombo Terpanjang</span><strong class="mono">${summary.maxCombo}x</strong></div>
          <div class="go-stat"><span>Durasi Bermain</span><strong class="mono">${fmtDuration(summary.duration)}</strong></div>
          <div class="go-stat"><span>Kesulitan</span><strong>${diffLabel(summary.difficulty)}</strong></div>
        </div>
        ${qualifiesTop10 ? `
          <div style="margin-top:12px;display:flex;flex-direction:column;gap:6px;">
            <label for="pilotNameInput" style="font-size:12px;color:#92a6cc;">Nama Pilot (Rekor sudah tersimpan otomatis, ubah nama lalu klik Simpan Rekor):</label>
            <input id="pilotNameInput" class="name-input" type="text" maxlength="14" value="${defaultName}" autocomplete="off">
          </div>
        ` : ''}
      `;

      const buttons = [];
      if (qualifiesTop10) {
        buttons.push({
          label: 'Simpan Rekor',
          cls: 'btn-primary',
          onClick: async () => {
            const inputEl = document.getElementById('pilotNameInput');
            const name = inputEl ? inputEl.value : defaultName;
            await global.CosmicStorage.upsertHighScore({
              sessionId: summary.sessionId,
              name,
              score: summary.score,
              date: Date.now(),
              difficulty: summary.difficulty,
              rank: summary.rank,
              missions: summary.missions,
              duration: summary.duration
            });
            this.closeModal();
            this.showHighScores();
          }
        });
      }
      buttons.push(
        { label: 'Main Lagi', cls: 'btn-secondary', onClick: () => { this.closeModal(); onRestart(); } },
        { label: 'Rekor Tertinggi', cls: 'btn-ghost', onClick: () => { this.closeModal(); this.showHighScores(); } },
        { label: 'Menu Utama', cls: 'btn-ghost', onClick: () => { this.closeModal(); onMenu(); } }
      );

      this.openModal('Permainan Berakhir', html, buttons);
    }
  }

  global.CosmicUI = UIController;
})(window);
