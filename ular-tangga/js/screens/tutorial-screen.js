import { saveSettings } from '../storage/settings.js';
import { audioManager } from '../services/audio-manager.js';

const TUTORIAL_STEPS = [
  {
    icon: '🗺️',
    title: 'Tahap 1 — Mengenal Papan',
    body: 'Papan permainan dimulai dari Kotak 1 (🚩) hingga kotak terakhir (🏆) dengan penomoran zig-zag. Setiap papan memiliki tangga untuk naik dan ular yang membuatmu turun.'
  },
  {
    icon: '👥',
    title: 'Tahap 2 — Mengenal Giliran',
    body: 'Setiap pergantian giliran, pop-up giliran akan muncul dan indikator "SEDANG BERMAIN" akan menyala pada pemain yang aktif.'
  },
  {
    icon: '🎲',
    title: 'Tahap 3 — Melempar Dadu (Tahan & Lepaskan)',
    body: 'Tekan dan tahan tombol "TAHAN UNTUK MELEMPAR" (atau tahan Space/Enter), perhatikan Power Meter yang bergerak naik-turun, lalu lepaskan untuk melempar dadu!'
  },
  {
    icon: '⚡',
    title: 'Tahap 4 — Kekuatan Lemparan',
    body: 'Kekuatan lemparan memengaruhi cara dadu dilempar, putaran, dan pantulannya, tetapi tidak menjamin angka tertentu. Setiap angka 1–6 tetap memiliki peluang adil 1/6.'
  },
  {
    icon: '🪜',
    title: 'Tahap 5 — Naik Tangga',
    body: 'Jika berhenti tepat di pangkal tangga, karaktermu akan otomatis memanjat tangga menuju kotak yang lebih tinggi!'
  },
  {
    icon: '🐍',
    title: 'Tahap 6 — Terkena Ular',
    body: 'Jika berhenti di kepala ular, karaktermu akan meluncur mengikuti badan ular menuju ekornya — kecuali kamu sedang memakai Perisai Ular.'
  },
  {
    icon: '🍀',
    title: 'Tahap 7 — Giliran Tambahan',
    body: 'Jika aturan lemparan tambahan aktif dan kamu mendapat angka 6, kamu akan mendapatkan kesempatan melempar dadu sekali lagi!'
  },
  {
    icon: '✨',
    title: 'Tahap 8 — Mode Power Up',
    body: 'Aktifkan Mode Power Up untuk mengumpulkan 7 kemampuan spesial seperti Perisai Ular, Dadu Ganda, Langkah Tambahan, Teleportasi, Tukar Posisi, dan Bekukan Lawan.'
  },
  {
    icon: '🏆',
    title: 'Tahap 9 — Memenangkan Permainan',
    body: 'Pemain pertama yang mencapai kotak terakhir menjadi Juara 1! Kamu dapat memilih aturan kotak terakhir: Bounce Back, Harus Tepat, atau Langsung Mencapai Akhir.'
  },
  {
    icon: '💾',
    title: 'Tahap 10 — Penyimpanan & Keluar Aman',
    body: 'Progres permainan disimpan otomatis. Kamu bisa menggunakan menu Jeda atau tombol Keluar Aplikasi kapan saja untuk menyimpan dan melanjutkan nanti.'
  }
];

export function renderTutorialScreen(root, ctx) {
  let stepIdx = 0;

  function render() {
    const step = TUTORIAL_STEPS[stepIdx];
    const isLast = stepIdx === TUTORIAL_STEPS.length - 1;

    root.innerHTML = `
      <section class="screen">
        <header class="topbar">
          <button class="btn btn--ghost" id="btn-skip">Lewati</button>
          <h1 class="topbar__title">Tutorial Interaktif (${stepIdx + 1}/${TUTORIAL_STEPS.length})</h1>
          <span></span>
        </header>

        <div class="card" style="max-width:620px;margin:auto;width:100%;text-align:center;">
          <div style="font-size:3.2rem;margin-bottom:10px;">${step.icon}</div>
          <h2 style="margin-bottom:10px;">${step.title}</h2>
          <p style="line-height:1.7;color:#334155;margin-bottom:20px;">${step.body}</p>

          <div class="progress-track" style="margin:0 auto 20px;background:#E2E8F0;">
            <div class="progress-fill" style="width:${Math.round(((stepIdx + 1) / TUTORIAL_STEPS.length) * 100)}%;"></div>
          </div>

          <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <button class="btn btn--secondary" id="btn-prev" ${stepIdx === 0 ? 'disabled' : ''}>← Sebelumnya</button>
            ${isLast
              ? '<button class="btn btn--success btn--lg" id="btn-finish">✓ Selesai & Mulai Bermain</button>'
              : '<button class="btn btn--primary" id="btn-next">Selanjutnya →</button>'}
          </div>
          <p style="font-size:0.8rem;color:#64748B;margin-top:14px;">Tutorial ini berjalan offline dan tidak memengaruhi statistik maupun permainan tersimpan.</p>
        </div>
      </section>
    `;

    root.querySelector('#btn-skip').addEventListener('click', () => {
      saveSettings({ tutorialSeen: true });
      ctx.router.navigate('home');
    });
    root.querySelector('#btn-prev')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      if (stepIdx > 0) { stepIdx--; render(); }
    });
    root.querySelector('#btn-next')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      if (stepIdx < TUTORIAL_STEPS.length - 1) { stepIdx++; render(); }
    });
    root.querySelector('#btn-finish')?.addEventListener('click', () => {
      audioManager.playSfx('click');
      saveSettings({ tutorialSeen: true });
      ctx.router.navigate('home');
    });
  }

  render();
}
