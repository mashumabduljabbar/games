import { APP_CONFIG } from '../config.js';

export function renderSplashScreen(root, onLoaded) {
  root.innerHTML = `
    <section class="splash" aria-label="Memuat Ular Tangga Nusantara">
      <img src="./assets/logos/logo.svg" alt="Logo Ular Tangga Nusantara" class="splash__logo" width="160" height="160" />
      <h1 style="font-size:clamp(1.6rem,4.5vw,2.4rem);font-weight:900;">${APP_CONFIG.NAME}</h1>
      <p id="splash-status" style="opacity:0.9;">Memuat data permainan...</p>
      <div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <div id="splash-fill" class="progress-fill"></div>
      </div>
      <span class="badge">v${APP_CONFIG.VERSION}</span>
    </section>
  `;

  const fill = root.querySelector('#splash-fill');
  const status = root.querySelector('#splash-status');
  const track = root.querySelector('.progress-track');

  return {
    setProgress(pct, label) {
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      if (fill) fill.style.width = `${clamped}%`;
      if (track) track.setAttribute('aria-valuenow', String(clamped));
      if (status && label) status.textContent = label;
    },
    done() {
      if (typeof onLoaded === 'function') onLoaded();
    }
  };
}
