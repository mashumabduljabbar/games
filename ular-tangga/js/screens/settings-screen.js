import { APP_CONFIG } from '../config.js';
import { loadSettings, saveSettings } from '../storage/settings.js';
import { exportAllData, importAllData, resetAllOwnData } from '../storage/backup.js';
import { clearGameHistory, resetStatistics } from '../storage/statistics.js';
import { audioManager } from '../services/audio-manager.js';
import { notificationManager } from '../services/notification-manager.js';
import { pwaManager } from '../services/pwa-manager.js';
import { updateManager } from '../services/update-manager.js';
import { ICONS } from '../utils/icons.js';
import { formatDateID } from '../utils/helpers.js';

export function renderSettingsScreen(root, ctx) {
  let s = loadSettings();

  root.innerHTML = `
    <section class="screen">
      <header class="topbar">
        <button class="btn btn--ghost" id="btn-back">← Kembali</button>
        <h1 class="topbar__title">Pengaturan</h1>
        <span></span>
      </header>

      <div class="card">
        <h2 style="margin-bottom:10px;">Audio & Tampilan</h2>
        <label class="toggle-row">
          <span>Musik Latar</span>
          <input type="checkbox" id="set-music" ${s.musicEnabled ? 'checked' : ''} />
        </label>
        <label class="toggle-row">
          <span>Volume Musik</span>
          <input type="range" id="set-music-vol" min="0" max="1" step="0.05" value="${s.musicVolume}" />
        </label>
        <label class="toggle-row">
          <span>Efek Suara (SFX)</span>
          <input type="checkbox" id="set-sfx" ${s.sfxEnabled ? 'checked' : ''} />
        </label>
        <label class="toggle-row">
          <span>Volume Efek Suara</span>
          <input type="range" id="set-sfx-vol" min="0" max="1" step="0.05" value="${s.sfxVolume}" />
        </label>
        <label class="toggle-row">
          <span>Getaran (Haptic Feedback)</span>
          <input type="checkbox" id="set-haptic" ${s.hapticEnabled ? 'checked' : ''} />
        </label>
        <div class="toggle-row">
          <span>Metode Lempar Dadu</span>
          <select id="set-roll-method" style="min-height:40px;padding:6px 10px;border-radius:10px;">
            <option value="interactive" ${s.rollMethod === 'interactive' ? 'selected' : ''}>Interaktif (Tahan & Lepaskan)</option>
            <option value="quick" ${s.rollMethod === 'quick' ? 'selected' : ''}>Cepat (Tekan Sekali)</option>
          </select>
        </div>
        <div class="toggle-row">
          <span>Pop-up Giliran Pemain</span>
          <select id="set-turn-popup" style="min-height:40px;padding:6px 10px;border-radius:10px;">
            <option value="normal" ${s.turnPopupMode === 'normal' ? 'selected' : ''}>Normal</option>
            <option value="cepat" ${s.turnPopupMode === 'cepat' ? 'selected' : ''}>Cepat</option>
            <option value="nonaktif" ${s.turnPopupMode === 'nonaktif' ? 'selected' : ''}>Nonaktif</option>
          </select>
        </div>
        <label class="toggle-row">
          <span>Kurangi Animasi</span>
          <input type="checkbox" id="set-reduced" ${s.reducedMotion ? 'checked' : ''} />
        </label>
        <div class="toggle-row">
          <span>Kecepatan Animasi Default</span>
          <select id="set-speed" style="min-height:40px;padding:6px 10px;border-radius:10px;">
            ${Object.entries(APP_CONFIG.ANIMATION_SPEEDS).map(([k, v]) => `<option value="${k}" ${s.animationSpeed === k ? 'selected' : ''}>${v.label}</option>`).join('')}
          </select>
        </div>
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn--secondary" id="btn-unlock-audio">🔊 Aktifkan Suara (iOS/Safari)</button>
          <button class="btn btn--secondary" id="btn-replay-tutorial">📖 Buka Tutorial Interaktif</button>
        </div>
        <div id="audio-diag" style="font-size:0.78rem;color:#64748B;margin-top:8px;">
          Status AudioContext: <code>${audioManager.getDiagnostics().contextState}</code>
        </div>
      </div>

      <div class="card">
        <h2 style="margin-bottom:10px;">Data & Cadangan</h2>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn--primary" id="btn-export">📤 Ekspor Data (JSON)</button>
          <label class="btn btn--secondary" style="cursor:pointer;">
            📥 Impor Data (JSON)
            <input type="file" id="inp-import" accept="application/json" style="display:none;" />
          </label>
          <button class="btn btn--secondary" id="btn-clear-hist">🗑️ Hapus Riwayat</button>
          <button class="btn btn--secondary" id="btn-reset-stats">📊 Reset Statistik</button>
          <button class="btn btn--danger" id="btn-reset-all">⚠️ Reset Seluruh Data</button>
        </div>
      </div>

      <div class="card">
        <h2 style="margin-bottom:8px;">Informasi Aplikasi</h2>
        <p style="line-height:1.7;font-size:0.92rem;">
          <strong>Nama:</strong> ${APP_CONFIG.NAME}<br/>
          <strong>Versi:</strong> v${APP_CONFIG.VERSION} (Build ${APP_CONFIG.BUILD_ID})<br/>
          <strong>Status PWA:</strong> ${pwaManager.isInstalled ? 'Terinstal (Standalone)' : 'Browser Web'}<br/>
          <strong>Kesiapan Offline:</strong> ${pwaManager.offlineReady ? 'Siap Digunakan Offline' : 'Menyiapkan Aset Offline'}<br/>
          <strong>Terakhir Cek Pembaruan:</strong> ${updateManager.lastCheckedAt ? formatDateID(updateManager.lastCheckedAt) : 'Belum pernah'}<br/>
          <strong>Penyimpanan:</strong> IndexedDB (<code>${APP_CONFIG.DB_NAME}</code>) & LocalStorage (<code>${APP_CONFIG.STORAGE_PREFIX}*</code>)<br/>
          <strong>Lisensi Aset:</strong> Seluruh aset visual SVG, ikon PNG, dan audio sintetis Web Audio API adalah karya orisinal proyek ini (MIT).
        </p>
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn--primary" id="btn-check-update">${ICONS.refresh} Cek Pembaruan</button>
        </div>
      </div>
    </section>
  `;

  root.querySelector('#btn-back').addEventListener('click', () => ctx.router.navigate('home'));

  const update = (patch) => {
    s = saveSettings(patch);
    audioManager.refreshSettings();
  };

  root.querySelector('#set-music').addEventListener('change', (e) => update({ musicEnabled: e.target.checked }));
  root.querySelector('#set-music-vol').addEventListener('input', (e) => update({ musicVolume: Number(e.target.value) }));
  root.querySelector('#set-sfx').addEventListener('change', (e) => update({ sfxEnabled: e.target.checked }));
  root.querySelector('#set-sfx-vol').addEventListener('input', (e) => update({ sfxVolume: Number(e.target.value) }));
  root.querySelector('#set-haptic').addEventListener('change', (e) => update({ hapticEnabled: e.target.checked }));
  root.querySelector('#set-roll-method').addEventListener('change', (e) => update({ rollMethod: e.target.value }));
  root.querySelector('#set-turn-popup').addEventListener('change', (e) => update({ turnPopupMode: e.target.value }));
  root.querySelector('#set-reduced').addEventListener('change', (e) => update({ reducedMotion: e.target.checked }));
  root.querySelector('#set-speed').addEventListener('change', (e) => update({ animationSpeed: e.target.value }));
  root.querySelector('#btn-unlock-audio').addEventListener('click', () => {
    audioManager.ensureContext();
    audioManager.playSfx('click');
    const d = audioManager.getDiagnostics();
    root.querySelector('#audio-diag').innerHTML = `Status AudioContext: <code>${d.contextState}</code>`;
    notificationManager.show(`Audio aktif (${d.contextState}).`, 'success', 1800);
  });
  root.querySelector('#btn-replay-tutorial').addEventListener('click', () => ctx.router.navigate('tutorial'));
  root.querySelector('#btn-check-update').addEventListener('click', async () => {
    notificationManager.show('Memeriksa pembaruan...', 'info', 1800);
    const res = await updateManager.checkForUpdates({ manual: true });
    if (res.status === 'available') {
      notificationManager.show('PEMBARUAN TERSEDIA! Memasang pembaruan...', 'success', 2400);
      await updateManager.applySafeUpdate();
    } else if (res.status === 'up_to_date') {
      notificationManager.show('APLIKASI SUDAH TERBARU (v' + APP_CONFIG.VERSION + ').', 'success', 2400);
    } else {
      notificationManager.show(res.error || 'Tidak dapat memeriksa pembaruan. Hubungkan ke internet.', 'warn', 2800);
    }
  });

  root.querySelector('#btn-export').addEventListener('click', async () => {
    const data = await exportAllData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ular-tangga-nusantara-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notificationManager.show('Data berhasil diekspor ke JSON.', 'success');
  });

  root.querySelector('#inp-import').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await importAllData(parsed);
      if (res.valid) {
        notificationManager.show('Data cadangan berhasil dipulihkan!', 'success');
      } else {
        notificationManager.show(res.error || 'File tidak valid.', 'danger');
      }
    } catch {
      notificationManager.show('Gagal membaca file JSON.', 'danger');
    }
    e.target.value = '';
  });

  root.querySelector('#btn-clear-hist').addEventListener('click', async () => {
    await clearGameHistory();
    notificationManager.show('Riwayat permainan berhasil dihapus.', 'success');
  });

  root.querySelector('#btn-reset-stats').addEventListener('click', async () => {
    await resetStatistics();
    notificationManager.show('Statistik berhasil direset.', 'success');
  });

  root.querySelector('#btn-reset-all').addEventListener('click', async () => {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-box">
        <h2 style="margin-bottom:10px;">Konfirmasi Reset Data</h2>
        <p style="margin-bottom:16px;">Seluruh data milik <strong>Ular Tangga Nusantara</strong> (statistik, pencapaian, simpanan, pengaturan) akan dihapus. Data game lain tidak akan terganggu.</p>
        <div style="display:flex;gap:10px;justify-content:flex-end;">
          <button class="btn btn--secondary" id="cancel-reset">Batal</button>
          <button class="btn btn--danger" id="confirm-reset">Ya, Hapus Semua</button>
        </div>
      </div>
    `;
    backdrop.querySelector('#cancel-reset').addEventListener('click', () => backdrop.remove());
    backdrop.querySelector('#confirm-reset').addEventListener('click', async () => {
      await resetAllOwnData();
      backdrop.remove();
      notificationManager.show('Seluruh data Ular Tangga Nusantara telah direset.', 'success');
      ctx.router.navigate('home');
    });
    root.appendChild(backdrop);
  });
}
