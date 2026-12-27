import { APP_CONFIG } from '../config.js';
import { loadActiveGame, loadActiveTournament } from '../storage/save-manager.js';
import { getActiveProfile } from '../storage/profiles.js';
import { pwaManager } from '../services/pwa-manager.js';
import { updateManager } from '../services/update-manager.js';
import { audioManager } from '../services/audio-manager.js';
import { notificationManager } from '../services/notification-manager.js';
import { ICONS } from '../utils/icons.js';
import { escapeText } from '../utils/helpers.js';

export async function renderHomeScreen(root, ctx) {
  const [savedGame, savedTournament] = await Promise.all([
    loadActiveGame(),
    loadActiveTournament()
  ]);

  const offlineBadge = pwaManager.offlineReady
    ? '<span class="badge badge--ok">✓ Siap Digunakan Offline</span>'
    : '<span class="badge">⏳ Menyiapkan Aset Offline</span>';

  const installedBadge = pwaManager.isInstalled
    ? '<span class="badge badge--ok">📱 Aplikasi Terinstal</span>'
    : '';

  const profile = getActiveProfile();
  const hasUpdate = updateManager.isUpdateAvailable();
  const updateBanner = hasUpdate
    ? `<div class="card card--glass" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
         <span>✨ Pembaruan aplikasi tersedia${updateManager.latestRemote ? ` (v${escapeText(updateManager.latestRemote.version)})` : ''}!</span>
         <button class="btn btn--primary" id="btn-apply-update">${ICONS.download} Perbarui Sekarang</button>
       </div>`
    : '';

  root.innerHTML = `
    <section class="screen">
      <header class="topbar">
        <div style="display:flex;align-items:center;gap:10px;">
          <img src="./assets/logos/logo.svg" alt="" width="44" height="44" />
          <div>
            <h1 class="topbar__title">${APP_CONFIG.NAME}</h1>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:2px;">
              ${offlineBadge}
              ${installedBadge}
            </div>
          </div>
        </div>
        <button class="btn btn--ghost" id="btn-toggle-sound" aria-label="Aktifkan atau matikan suara">🔊</button>
      </header>

      ${updateBanner}

      <div class="menu-grid" role="navigation" aria-label="Menu Utama">
        <button class="menu-btn menu-btn--highlight" data-action="play">
          <span class="menu-btn__icon">🎲</span><span>Main Sekarang</span>
        </button>
        ${savedGame ? `
          <button class="menu-btn menu-btn--highlight" data-action="resume">
            <span class="menu-btn__icon">▶️</span><span>Lanjutkan Permainan</span>
          </button>` : ''}
        <button class="menu-btn" data-action="multiplayer">
          <span class="menu-btn__icon">👥</span><span>Multiplayer</span>
        </button>
        <button class="menu-btn" data-action="team">
          <span class="menu-btn__icon">⚔️</span><span>Team Mode</span>
        </button>
        <button class="menu-btn" data-action="tournament">
          <span class="menu-btn__icon">🏆</span><span>Turnamen${savedTournament && !savedTournament.completed ? ' (Aktif)' : ''}</span>
        </button>
        <button class="menu-btn" data-action="daily">
          <span class="menu-btn__icon">📅</span><span>Tantangan Harian</span>
        </button>
        <button class="menu-btn" data-action="editor">
          <span class="menu-btn__icon">🛠️</span><span>Papan Kustom</span>
        </button>
        <button class="menu-btn" data-action="characters">
          <span class="menu-btn__icon">🐯</span><span>Koleksi & Dadu</span>
        </button>
        <button class="menu-btn" data-action="profile">
          <span class="menu-btn__icon">👤</span><span>Profil (Lv.${profile.level})</span>
        </button>
        <button class="menu-btn" data-action="leaderboard">
          <span class="menu-btn__icon">🥇</span><span>Papan Peringkat</span>
        </button>
        <button class="menu-btn" data-action="statistics">
          <span class="menu-btn__icon">📊</span><span>Statistik & Rekor</span>
        </button>
        <button class="menu-btn" data-action="achievements">
          <span class="menu-btn__icon">🏅</span><span>Pencapaian</span>
        </button>
        <button class="menu-btn" data-action="howto">
          <span class="menu-btn__icon">📖</span><span>Cara Bermain</span>
        </button>
        <button class="menu-btn" data-action="settings">
          <span class="menu-btn__icon">⚙️</span><span>Pengaturan${hasUpdate ? ' 🔴' : ''}</span>
        </button>
        <button class="menu-btn" data-action="about">
          <span class="menu-btn__icon">ℹ️</span><span>Tentang Game</span>
        </button>
        ${(!pwaManager.isInstalled) ? `
          <button class="menu-btn" data-action="install">
            <span class="menu-btn__icon">📲</span><span>Instal Aplikasi</span>
          </button>` : ''}
        <button class="menu-btn" data-action="exit" style="border-color:#FCA5A5;color:#B91C1C;" aria-label="Keluar Aplikasi">
          <span class="menu-btn__icon" style="display:flex;align-items:center;justify-content:center;">${ICONS.power}</span>
          <span>Keluar Aplikasi</span>
        </button>
      </div>

      <footer class="app-footer">
        ${APP_CONFIG.NAME} v${APP_CONFIG.VERSION} © ${APP_CONFIG.YEAR}
      </footer>
    </section>
  `;

  const soundBtn = root.querySelector('#btn-toggle-sound');
  const syncSoundIcon = () => {
    const on = audioManager.settings.musicEnabled || audioManager.settings.sfxEnabled;
    soundBtn.textContent = on ? '🔊' : '🔇';
  };
  syncSoundIcon();
  soundBtn.addEventListener('click', () => {
    audioManager.ensureContext();
    audioManager.toggleMute();
    syncSoundIcon();
  });

  root.querySelector('#btn-apply-update')?.addEventListener('click', () => pwaManager.applyUpdate());

  root.querySelectorAll('.menu-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      audioManager.ensureContext();
      audioManager.playSfx('click');
      const act = btn.dataset.action;
      if (act === 'play') {
        ctx.setupPresetMode = 'bot';
        ctx.router.navigate('setup');
      } else if (act === 'resume' && savedGame) {
        ctx.activeState = savedGame;
        ctx.router.navigate('game');
      } else if (act === 'multiplayer') {
        ctx.router.navigate('lobby');
      } else if (act === 'team') {
        ctx.setupPresetMode = 'team';
        ctx.router.navigate('setup');
      } else if (act === 'daily') {
        ctx.router.navigate('daily');
      } else if (act === 'editor') {
        ctx.router.navigate('editor');
      } else if (act === 'profile') {
        ctx.router.navigate('profile');
      } else if (act === 'leaderboard') {
        ctx.router.navigate('leaderboard');
      } else if (act === 'tournament') {
        ctx.router.navigate('tournament');
      } else if (act === 'characters') {
        ctx.collectionTab = 'characters';
        ctx.router.navigate('collections');
      } else if (act === 'themes') {
        ctx.collectionTab = 'themes';
        ctx.router.navigate('collections');
      } else if (act === 'statistics') {
        ctx.router.navigate('statistics');
      } else if (act === 'achievements') {
        ctx.router.navigate('achievements');
      } else if (act === 'settings') {
        ctx.router.navigate('settings');
      } else if (act === 'howto') {
        ctx.router.navigate('tutorial');
      } else if (act === 'exit') {
        const backdrop = document.createElement('div');
        backdrop.className = 'modal-backdrop';
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');
        backdrop.innerHTML = `
          <div class="modal-box">
            <h2 style="margin-bottom:10px;">KELUAR APLIKASI?</h2>
            <p style="color:#475569;margin-bottom:18px;">Apakah kamu yakin ingin keluar dari Ular Tangga Nusantara?</p>
            <div style="display:flex;gap:10px;justify-content:flex-end;">
              <button class="btn btn--secondary" id="ex-no">Batal</button>
              <button class="btn btn--danger" id="ex-yes">Ya, Keluar</button>
            </div>
          </div>
        `;
        backdrop.querySelector('#ex-no').addEventListener('click', () => backdrop.remove());
        backdrop.querySelector('#ex-yes').addEventListener('click', () => {
          backdrop.remove();
          ctx.lastExitSaved = Boolean(savedGame);
          try { window.close(); } catch { /* ignore */ }
          ctx.router.navigate('exit');
        });
        root.appendChild(backdrop);
      } else if (act === 'about') {
        showInfoModal(root, `Tentang ${APP_CONFIG.NAME}`, `
          <p style="line-height:1.6;margin-bottom:10px;"><strong>${APP_CONFIG.NAME} v${APP_CONFIG.VERSION}</strong> adalah game papan HTML5 & PWA Offline First bernuansa Nusantara yang dirancang ringan, responsif, tanpa iklan, dan tanpa login.</p>
          <p style="line-height:1.6;">Seluruh ilustrasi vektor, ikon, dan audio sintetis Web Audio API bersifat orisinal dan tersimpan lokal di perangkat Anda.</p>
        `);
      } else if (act === 'install') {
        if (pwaManager.canInstall()) {
          const ok = await pwaManager.promptInstall();
          if (ok) notificationManager.show('Aplikasi berhasil diinstal!', 'success');
        } else {
          showInfoModal(root, 'Cara Instal Aplikasi (PWA)', `
            <p style="margin-bottom:10px;"><strong>Android (Chrome / Edge / Samsung Internet):</strong><br/>Ketuk menu browser (⋮) lalu pilih <em>Tambahkan ke Layar Utama</em> atau <em>Instal Aplikasi</em>.</p>
            <p><strong>iPhone & iPad (Safari):</strong><br/>1. Buka aplikasi melalui Safari.<br/>2. Tekan tombol <em>Bagikan</em> (kotak dengan panah ke atas).<br/>3. Pilih <em>Tambahkan ke Layar Utama</em>.<br/>4. Konfirmasi penambahan aplikasi.</p>
          `);
        }
      }
    });
  });

  const unsub = pwaManager.onChange(() => {
    if (ctx.router.currentRoute === 'home') renderHomeScreen(root, ctx);
  });
  return () => unsub();
}

function showInfoModal(root, title, htmlBody) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.innerHTML = `
    <div class="modal-box">
      <h2 style="margin-bottom:12px;">${title}</h2>
      <div>${htmlBody}</div>
      <div style="margin-top:18px;text-align:right;">
        <button class="btn btn--primary" id="close-modal">Tutup</button>
      </div>
    </div>
  `;
  const close = () => backdrop.remove();
  backdrop.querySelector('#close-modal').addEventListener('click', close);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  root.appendChild(backdrop);
}
