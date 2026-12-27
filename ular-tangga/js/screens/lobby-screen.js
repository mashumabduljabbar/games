import { APP_CONFIG } from '../config.js';
import { WebRTCManager, webrtcManager } from '../multiplayer/webrtc-manager.js';
import { MP_MSG } from '../multiplayer/protocol.js';
import { createGameState } from '../core/game-state.js';
import { notificationManager } from '../services/notification-manager.js';
import { sanitizePlayerName } from '../utils/validators.js';

export function renderLobbyScreen(root, ctx) {
  const supported = WebRTCManager.isSupported();

  root.innerHTML = `
    <section class="screen">
      <header class="topbar">
        <button class="btn btn--ghost" id="btn-back">← Kembali</button>
        <h1 class="topbar__title">Multiplayer</h1>
        <span></span>
      </header>

      <div class="card">
        <h2 style="margin-bottom:8px;">Pilih Mode Multiplayer</h2>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;">
          <button class="btn btn--primary" id="btn-same-device">📱 Satu Perangkat (2–6 Pemain)</button>
          <button class="btn btn--secondary" id="btn-mixed">🤖 Campuran (Manusia + Bot)</button>
        </div>
      </div>

      <div class="card">
        <h2 style="margin-bottom:6px;">🌐 Multiplayer Lokal Antarperangkat (WebRTC Offline)</h2>
        <p style="font-size:0.9rem;color:#475569;margin-bottom:12px;">
          Hubungkan 2 perangkat pada Wi-Fi atau hotspot yang sama tanpa internet menggunakan pertukaran kode SDP/ICE manual (salin-tempel).
        </p>

        ${!supported ? `
          <div style="padding:12px;background:#FEF2F2;color:#991B1B;border-radius:12px;">
            Browser ini tidak mendukung WebRTC DataChannel. Silakan gunakan mode <strong>Multiplayer Satu Perangkat</strong>.
          </div>
        ` : `
          <div class="field" style="margin-bottom:12px;">
            <label for="mp-name">Nama Pemain Anda</label>
            <input type="text" id="mp-name" value="Pemain 1" maxlength="20" />
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
            <button class="btn btn--primary" id="btn-create-room">Buat Ruangan (Host)</button>
            <button class="btn btn--secondary" id="btn-join-mode">Gabung Ruangan (Tamu)</button>
          </div>

          <div id="webrtc-panel"></div>
          <div id="webrtc-status" style="margin-top:10px;font-weight:700;color:#0284C7;"></div>
        `}
      </div>
    </section>
  `;

  root.querySelector('#btn-back').addEventListener('click', () => ctx.router.navigate('home'));
  root.querySelector('#btn-same-device').addEventListener('click', () => {
    ctx.setupPresetMode = 'local';
    ctx.router.navigate('setup');
  });
  root.querySelector('#btn-mixed').addEventListener('click', () => {
    ctx.setupPresetMode = 'mixed';
    ctx.router.navigate('setup');
  });

  if (!supported) return;

  const panel = root.querySelector('#webrtc-panel');
  const statusEl = root.querySelector('#webrtc-status');
  const nameInp = root.querySelector('#mp-name');
  let remoteName = 'Pemain 2';

  webrtcManager.setHandlers({
    onStatus: (st, detail) => {
      statusEl.textContent = detail || `Status: ${st}`;
      if (st === 'connected') {
        notificationManager.show('Terhubung! Siap memulai permainan.', 'success');
        if (webrtcManager.role === 'host') {
          const startBtn = panel.querySelector('#btn-start-mp');
          if (startBtn) startBtn.disabled = false;
        } else {
          webrtcManager.send(MP_MSG.HELLO, { name: sanitizePlayerName(nameInp.value, 'Pemain 2') });
        }
      }
    },
    onMessage: (msg) => {
      if (msg.type === MP_MSG.HELLO && webrtcManager.role === 'host') {
        remoteName = sanitizePlayerName(msg.payload?.name, 'Pemain 2');
        statusEl.textContent = `${remoteName} bergabung dan siap bermain!`;
      } else if (msg.type === MP_MSG.START_GAME && webrtcManager.role === 'client') {
        ctx.activeState = msg.payload.state;
        ctx.router.navigate('game');
      }
    }
  });

  root.querySelector('#btn-create-room').addEventListener('click', async () => {
    statusEl.textContent = 'Membuat kode undangan (mengumpulkan ICE candidate lokal)...';
    try {
      const offerCode = await webrtcManager.createHostOffer();
      statusEl.textContent = 'Salin Kode Undangan di bawah dan kirim ke perangkat lawan.';
      panel.innerHTML = `
        <div class="field" style="margin-bottom:10px;">
          <label>1. Kode Undangan Host (Salin & Kirim ke Tamu)</label>
          <textarea id="txt-offer" rows="3" readonly>${offerCode}</textarea>
          <button class="btn btn--secondary" id="btn-copy-offer">📋 Salin Kode Undangan</button>
        </div>
        <div class="field" style="margin-bottom:10px;">
          <label>2. Tempel Kode Jawaban dari Tamu</label>
          <textarea id="txt-answer-in" rows="3" placeholder="Tempel kode jawaban di sini..."></textarea>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn--primary" id="btn-connect-answer">Hubungkan</button>
          <button class="btn btn--success" id="btn-start-mp" disabled>🎲 Mulai Permainan</button>
        </div>
      `;

      panel.querySelector('#btn-copy-offer').addEventListener('click', () => {
        navigator.clipboard?.writeText(offerCode);
        notificationManager.show('Kode undangan disalin!', 'success');
      });

      panel.querySelector('#btn-connect-answer').addEventListener('click', async () => {
        try {
          await webrtcManager.acceptHostAnswer(panel.querySelector('#txt-answer-in').value);
          statusEl.textContent = 'Menunggu saluran data terbuka...';
        } catch (err) {
          notificationManager.show('Kode jawaban tidak valid.', 'danger');
        }
      });

      panel.querySelector('#btn-start-mp').addEventListener('click', () => {
        const hostName = sanitizePlayerName(nameInp.value, 'Host');
        const gameState = createGameState({
          config: { ...APP_CONFIG.DEFAULT_SETUP, mode: 'webrtc', playerCount: 2 },
          playersConfig: [
            { id: 'p_1', name: hostName, isBot: false, characterId: 'harimau', color: APP_CONFIG.PLAYER_COLORS[0] },
            { id: 'p_2', name: remoteName, isBot: false, characterId: 'panda', color: APP_CONFIG.PLAYER_COLORS[1] }
          ]
        });
        webrtcManager.send(MP_MSG.START_GAME, { state: gameState });
        ctx.activeState = gameState;
        ctx.router.navigate('game');
      });
    } catch (err) {
      statusEl.textContent = err.message;
    }
  });

  root.querySelector('#btn-join-mode').addEventListener('click', () => {
    panel.innerHTML = `
      <div class="field" style="margin-bottom:10px;">
        <label>1. Tempel Kode Undangan dari Host</label>
        <textarea id="txt-offer-in" rows="3" placeholder="Tempel kode undangan di sini..."></textarea>
      </div>
      <button class="btn btn--primary" id="btn-make-answer" style="margin-bottom:10px;">Buat Kode Jawaban</button>
      <div class="field" id="answer-out-wrap" style="display:none;">
        <label>2. Salin Kode Jawaban & Kirim Kembali ke Host</label>
        <textarea id="txt-answer-out" rows="3" readonly></textarea>
        <button class="btn btn--secondary" id="btn-copy-answer">📋 Salin Kode Jawaban</button>
      </div>
    `;

    panel.querySelector('#btn-make-answer').addEventListener('click', async () => {
      statusEl.textContent = 'Membuat kode jawaban...';
      try {
        const answerCode = await webrtcManager.joinWithOffer(panel.querySelector('#txt-offer-in').value);
        panel.querySelector('#answer-out-wrap').style.display = 'flex';
        panel.querySelector('#txt-answer-out').value = answerCode;
        statusEl.textContent = 'Kirim kode jawaban ke Host, lalu tunggu Host memulai permainan.';
        panel.querySelector('#btn-copy-answer').addEventListener('click', () => {
          navigator.clipboard?.writeText(answerCode);
          notificationManager.show('Kode jawaban disalin!', 'success');
        });
      } catch {
        notificationManager.show('Kode undangan tidak valid.', 'danger');
      }
    });
  });
}
