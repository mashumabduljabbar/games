import { APP_CONFIG } from '../config.js';
import { audioManager } from '../services/audio-manager.js';
import { notificationManager } from '../services/notification-manager.js';

export function renderExitScreen(root, ctx) {
  // Ensure zero background audio or notifications on Exit Screen
  audioManager.stopMusic();
  notificationManager.clearAll();

  const savedNotice = ctx.lastExitSaved
    ? '<p style="color:#16A34A;font-weight:800;margin-bottom:8px;">✓ Progres permainan kamu telah disimpan dengan aman.</p>'
    : '';

  root.innerHTML = `
    <section class="splash" aria-label="Halaman Keluar Aplikasi">
      <div class="card" style="max-width:460px;width:100%;text-align:center;">
        <img src="./assets/logos/logo.svg" alt="Logo Ular Tangga Nusantara" width="96" height="96" style="margin-bottom:10px;" />
        <div style="font-size:2.2rem;margin-bottom:6px;">🐯 🐼 🐰</div>
        <h1 style="font-size:1.45rem;margin-bottom:8px;">TERIMA KASIH SUDAH BERMAIN!</h1>
        <p style="color:#475569;margin-bottom:12px;">Sampai jumpa di petualangan berikutnya!</p>
        ${savedNotice}
        <p style="font-size:0.88rem;color:#64748B;margin-bottom:20px;">
          Kamu dapat menutup tab browser atau kembali ke layar utama perangkat.
        </p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          <button class="btn btn--primary" id="btn-reopen">🎲 Buka Kembali Game</button>
          <button class="btn btn--secondary" id="btn-home">🏠 Kembali ke Menu Utama</button>
        </div>
        <div style="margin-top:16px;font-size:0.8rem;color:#94A3B8;">
          ${APP_CONFIG.NAME} v${APP_CONFIG.VERSION} © ${APP_CONFIG.YEAR}
        </div>
      </div>
    </section>
  `;

  root.querySelector('#btn-reopen').addEventListener('click', () => ctx.router.navigate('home'));
  root.querySelector('#btn-home').addEventListener('click', () => ctx.router.navigate('home'));
}
