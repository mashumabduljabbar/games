import { APP_CONFIG } from '../config.js';
import { WebRTCManager, webrtcManager } from '../multiplayer/webrtc-manager.js';
import { MP_MSG } from '../multiplayer/protocol.js';
import { collectNetworkDiagnostics } from '../multiplayer/network-diagnostics.js';
import { loadMultiplayerCheckpoint, saveMultiplayerCheckpoint } from '../multiplayer/session-storage.js';
import { createGameState } from '../core/game-state.js';
import { getActiveProfile } from '../storage/profiles.js';
import { notificationManager } from '../services/notification-manager.js';
import { sanitizePlayerName } from '../utils/validators.js';
import { escapeText, formatDateID } from '../utils/helpers.js';

export function renderLobbyScreen(root, ctx) {
  const supported = WebRTCManager.isSupported();
  const profile = getActiveProfile();
  const savedMp = loadMultiplayerCheckpoint();

  let lobbyPlayers = [
    { id: 'p_1', name: profile.name || 'Host', isBot: false, characterId: profile.characterId || 'harimau', color: APP_CONFIG.PLAYER_COLORS[0], ready: true, isHost: true, peerId: null }
  ];
  let roomName = `Ruangan ${profile.name || 'Nusantara'}`;
  let allowSpectators = true;
  let allowQuickChat = true;
  let boardSize = 100;
  let powerUpMode = false;
  let currentOfferPeerId = null;

  function renderMain() {
    root.innerHTML = `
      <section class="screen">
        <header class="topbar">
          <button class="btn btn--ghost" id="btn-back">← Kembali</button>
          <h1 class="topbar__title">Multiplayer</h1>
          <span class="badge">v${APP_CONFIG.VERSION}</span>
        </header>

        <div class="card">
          <h2 style="margin-bottom:8px;">📱 Satu Perangkat (100% Offline)</h2>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px;">
            <button class="btn btn--primary" id="btn-same-device">Bermain Bergantian (2–6)</button>
            <button class="btn btn--secondary" id="btn-mixed">Manusia & Bot</button>
            <button class="btn btn--secondary" id="btn-team-local">Team Mode Lokal</button>
          </div>
        </div>

        <div class="card">
          <h2 style="margin-bottom:6px;">🌐 Antarperangkat (Wi-Fi / Hotspot — WebRTC)</h2>
          <p style="font-size:0.88rem;color:#475569;margin-bottom:12px;">
            Hubungkan hingga 6 pemain + 2 penonton pada jaringan lokal yang sama tanpa server internet melalui kode koneksi atau file koneksi.
          </p>

          ${!supported ? `
            <div style="padding:12px;background:#FEF2F2;color:#991B1B;border-radius:12px;">
              Browser ini tidak mendukung WebRTC DataChannel. Gunakan mode <strong>Satu Perangkat</strong>.
            </div>
          ` : `
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
              <button class="btn btn--primary" id="btn-host-room">🏠 Buat Ruangan (Host)</button>
              <button class="btn btn--secondary" id="btn-join-room">🔗 Gabung Ruangan</button>
              <button class="btn btn--secondary" id="btn-join-spec">👁️ Gabung Penonton</button>
              <button class="btn btn--secondary" id="btn-diag">🩺 Diagnostik & Panduan</button>
            </div>

            ${savedMp ? `
              <div style="padding:12px;background:#F0FDF4;border:1.5px solid #86EFAC;border-radius:12px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div>
                  <strong>💾 Sesi Tersimpan: ${escapeText(savedMp.roomName)}</strong>
                  <div style="font-size:0.8rem;color:#475569;">Disimpan: ${formatDateID(savedMp.savedAt)} • Peran: ${escapeText(savedMp.role)}</div>
                </div>
                <button class="btn btn--success" id="btn-resume-mp">▶️ Lanjutkan Sesi</button>
              </div>
            ` : ''}

            <div id="mp-workspace"></div>
            <div id="mp-status" style="margin-top:10px;font-weight:700;color:#0284C7;"></div>
          `}
        </div>

        <div class="card card--glass" style="text-align:center;">
          <strong>🌍 Rencana Multiplayer Online (Jalur B)</strong>
          <p style="font-size:0.86rem;opacity:0.92;margin-top:6px;">
            Multiplayer online penuh memerlukan layanan tambahan dan belum tersedia. Gunakan mode <strong>Satu Perangkat</strong> atau <strong>Antarperangkat (Wi-Fi / Hotspot)</strong> di atas.
          </p>
        </div>
      </section>
    `;

    root.querySelector('#btn-back').addEventListener('click', () => ctx.router.navigate('home'));
    root.querySelector('#btn-same-device').addEventListener('click', () => { ctx.setupPresetMode = 'local'; ctx.router.navigate('setup'); });
    root.querySelector('#btn-mixed').addEventListener('click', () => { ctx.setupPresetMode = 'mixed'; ctx.router.navigate('setup'); });
    root.querySelector('#btn-team-local').addEventListener('click', () => { ctx.setupPresetMode = 'team'; ctx.router.navigate('setup'); });

    if (!supported) return;

    const ws = root.querySelector('#mp-workspace');
    const statusEl = root.querySelector('#mp-status');

    root.querySelector('#btn-resume-mp')?.addEventListener('click', () => {
      if (savedMp?.gameState) {
        ctx.activeState = savedMp.gameState;
        ctx.router.navigate('game');
      }
    });

    root.querySelector('#btn-host-room').addEventListener('click', () => {
      webrtcManager.initHostRoom(roomName);
      bindHostHandlers(ws, statusEl);
      renderHostLobby(ws, statusEl);
    });

    root.querySelector('#btn-join-room').addEventListener('click', () => renderJoinFlow(ws, statusEl, false));
    root.querySelector('#btn-join-spec').addEventListener('click', () => renderJoinFlow(ws, statusEl, true));
    root.querySelector('#btn-diag').addEventListener('click', () => renderDiagnostics(ws));
  }

  function bindHostHandlers(ws, statusEl) {
    webrtcManager.setHandlers({
      onStatus: (st, detail) => {
        statusEl.textContent = detail || `Status: ${st}`;
        if (st === 'connected') {
          notificationManager.show('Perangkat baru terhubung ke lobi!', 'success');
          renderHostLobby(ws, statusEl);
        }
      },
      onMessage: (msg, peerId) => {
        if (msg.type === MP_MSG.HELLO || msg.type === MP_MSG.JOIN_REQUEST) {
          if (msg.payload?.isSpectator) {
            statusEl.textContent = `Penonton "${sanitizePlayerName(msg.payload?.name, 'Penonton')}" bergabung.`;
            webrtcManager.sendToPeer(peerId, MP_MSG.ROOM_UPDATE, { roomName, players: lobbyPlayers });
            return;
          }
          if (lobbyPlayers.length >= APP_CONFIG.MAX_PLAYERS) {
            webrtcManager.sendToPeer(peerId, MP_MSG.JOIN_REJECTED, { reason: 'Ruangan penuh (maksimal 6 pemain).' });
            return;
          }
          const idx = lobbyPlayers.length;
          const newId = `p_${idx + 1}`;
          lobbyPlayers.push({
            id: newId,
            name: sanitizePlayerName(msg.payload?.name, `Pemain ${idx + 1}`),
            isBot: false,
            characterId: msg.payload?.characterId || 'panda',
            color: APP_CONFIG.PLAYER_COLORS[idx % APP_CONFIG.PLAYER_COLORS.length],
            ready: false,
            isHost: false,
            peerId
          });
          webrtcManager.sendToPeer(peerId, MP_MSG.JOIN_ACCEPTED, { playerId: newId, roomName, players: lobbyPlayers });
          webrtcManager.broadcast(MP_MSG.ROOM_UPDATE, { roomName, players: lobbyPlayers });
          renderHostLobby(ws, statusEl);
        } else if (msg.type === MP_MSG.READY_CHANGED) {
          const pl = lobbyPlayers.find(p => p.peerId === peerId);
          if (pl) {
            pl.ready = Boolean(msg.payload?.ready);
            webrtcManager.broadcast(MP_MSG.ROOM_UPDATE, { roomName, players: lobbyPlayers });
            renderHostLobby(ws, statusEl);
          }
        }
      }
    });
  }

  function renderHostLobby(ws, statusEl) {
    const allReady = lobbyPlayers.length >= 2 && lobbyPlayers.every(p => p.isBot || p.ready);
    ws.innerHTML = `
      <div style="border-top:2px solid #E2E8F0;padding-top:12px;">
        <h3 style="margin-bottom:8px;">🏠 Lobi Host — ${escapeText(roomName)} (${lobbyPlayers.length}/6)</h3>

        <div class="form-grid" style="margin-bottom:10px;">
          <div class="field">
            <label>Ukuran Papan</label>
            <select id="hl-board">
              <option value="36" ${boardSize === 36 ? 'selected' : ''}>Cepat (6×6)</option>
              <option value="64" ${boardSize === 64 ? 'selected' : ''}>Menengah (8×8)</option>
              <option value="100" ${boardSize === 100 ? 'selected' : ''}>Klasik (10×10)</option>
              <option value="144" ${boardSize === 144 ? 'selected' : ''}>Maraton (12×12)</option>
            </select>
          </div>
          <label class="toggle-row"><span>Mode Power Up</span><input type="checkbox" id="hl-pu" ${powerUpMode ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>Izinkan Penonton</span><input type="checkbox" id="hl-spec" ${allowSpectators ? 'checked' : ''} /></label>
          <label class="toggle-row"><span>Izinkan Quick Chat</span><input type="checkbox" id="hl-chat" ${allowQuickChat ? 'checked' : ''} /></label>
        </div>

        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px;">
          ${lobbyPlayers.map((p, i) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:#F8FAFC;border-radius:10px;">
              <div>
                <strong>${escapeText(p.name)}</strong> ${p.isHost ? '<span class="badge badge--warn">Host</span>' : ''} ${p.isBot ? '<span class="badge">Bot</span>' : ''}
              </div>
              <span class="badge ${p.ready ? 'badge--ok' : ''}">${p.ready ? '✓ Siap' : 'Belum Siap'}</span>
            </div>
          `).join('')}
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <button class="btn btn--primary" id="btn-invite-peer">+ Undang Pemain (Buat Kode)</button>
          <button class="btn btn--secondary" id="btn-add-bot" ${lobbyPlayers.length >= 6 ? 'disabled' : ''}>+ Tambah Bot</button>
          <button class="btn btn--success" id="btn-start-room" ${allReady ? '' : 'disabled'}>🎲 Mulai Permainan</button>
        </div>

        <div id="host-invite-box"></div>
      </div>
    `;

    ws.querySelector('#hl-board').addEventListener('change', (e) => { boardSize = Number(e.target.value); });
    ws.querySelector('#hl-pu').addEventListener('change', (e) => { powerUpMode = e.target.checked; });
    ws.querySelector('#hl-spec').addEventListener('change', (e) => { allowSpectators = e.target.checked; });
    ws.querySelector('#hl-chat').addEventListener('change', (e) => { allowQuickChat = e.target.checked; });

    ws.querySelector('#btn-add-bot').addEventListener('click', () => {
      if (lobbyPlayers.length >= 6) return;
      const idx = lobbyPlayers.length;
      lobbyPlayers.push({
        id: `p_${idx + 1}`,
        name: `Komputer ${idx}`,
        isBot: true,
        characterId: 'robot',
        color: APP_CONFIG.PLAYER_COLORS[idx % APP_CONFIG.PLAYER_COLORS.length],
        ready: true,
        isHost: false,
        peerId: null
      });
      webrtcManager.broadcast(MP_MSG.ROOM_UPDATE, { roomName, players: lobbyPlayers });
      renderHostLobby(ws, statusEl);
    });

    ws.querySelector('#btn-invite-peer').addEventListener('click', async () => {
      statusEl.textContent = 'Membuat kode undangan baru...';
      try {
        const { peerId, offerCode } = await webrtcManager.createHostOffer();
        currentOfferPeerId = peerId;
        statusEl.textContent = 'Langkah 1/3: Kirim Kode Undangan ke perangkat pemain.';
        const box = ws.querySelector('#host-invite-box');
        box.innerHTML = `
          <div style="background:#F0FDF4;border:1.5px solid #86EFAC;border-radius:12px;padding:12px;margin-bottom:10px;">
            <strong>Langkah 1: Bagikan undangan ke HP temanmu</strong>
            <p style="font-size:0.84rem;color:#334155;margin:6px 0 10px;">Kirim file atau salin kode undangan, lalu terima kode balasan dari temanmu.</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn--primary" id="btn-copy-off">📋 Salin Undangan</button>
              <button class="btn btn--secondary" id="btn-dl-off">💾 Kirim File Undangan</button>
            </div>
          </div>
          <details style="margin-bottom:10px;">
            <summary style="cursor:pointer;font-weight:700;font-size:0.86rem;color:#475569;">⚙️ Opsi Koneksi Lanjutan (Kode Manual)</summary>
            <div class="field" style="margin-top:8px;">
              <textarea id="txt-offer" rows="2" readonly>${offerCode}</textarea>
            </div>
          </details>
          <div class="field" style="margin-bottom:8px;">
            <label>Langkah 2: Tempel Kode Balasan dari HP Temanmu</label>
            <textarea id="txt-ans-in" rows="2" placeholder="Tempel balasan dari temanmu di sini..."></textarea>
          </div>
          <button class="btn btn--success" id="btn-accept-ans">🔗 Hubungkan Pemain</button>
        `;
        box.querySelector('#btn-copy-off').addEventListener('click', () => {
          navigator.clipboard?.writeText(offerCode);
          notificationManager.show('Kode undangan disalin!', 'success');
        });
        box.querySelector('#btn-dl-off').addEventListener('click', () => {
          downloadTextFile('ular-tangga-offer.txt', offerCode);
        });
        box.querySelector('#btn-accept-ans').addEventListener('click', async () => {
          try {
            await webrtcManager.acceptHostAnswer(currentOfferPeerId, box.querySelector('#txt-ans-in').value);
            statusEl.textContent = 'Langkah 3/3: Menghubungkan perangkat...';
          } catch (err) {
            notificationManager.show(err.message, 'danger');
          }
        });
      } catch (err) {
        statusEl.textContent = err.message;
      }
    });

    ws.querySelector('#btn-start-room').addEventListener('click', () => {
      const gs = createGameState({
        config: { ...APP_CONFIG.DEFAULT_SETUP, mode: 'webrtc', boardSize, powerUpMode, allowQuickChat, playerCount: lobbyPlayers.length },
        playersConfig: lobbyPlayers
      });
      saveMultiplayerCheckpoint({
        roomId: webrtcManager.roomId,
        sessionId: webrtcManager.sessionId,
        role: 'host',
        epoch: webrtcManager.epoch,
        roomName,
        gameState: gs
      });
      webrtcManager.broadcast(MP_MSG.START_GAME, { state: gs });
      ctx.activeState = gs;
      ctx.router.navigate('game');
    });
  }

  function renderJoinFlow(ws, statusEl, asSpectator) {
    ws.innerHTML = `
      <div style="border-top:2px solid #E2E8F0;padding-top:12px;">
        <h3 style="margin-bottom:8px;">${asSpectator ? '👁️ Gabung sebagai Penonton' : '🔗 Gabung Ruangan'}</h3>
        <div class="field" style="margin-bottom:8px;">
          <label>1. Tempel Kode Undangan Host (atau Impor File)</label>
          <textarea id="txt-offer-in" rows="3" placeholder="Tempel kode undangan dari Host..."></textarea>
          <label class="btn btn--secondary" style="cursor:pointer;width:fit-content;">
            📂 Impor File Offer
            <input type="file" id="inp-offer-file" accept=".txt,.json" style="display:none;" />
          </label>
        </div>
        <button class="btn btn--primary" id="btn-gen-ans" style="margin-bottom:10px;">Buat Kode Jawaban</button>
        <div class="field" id="ans-out-wrap" style="display:none;">
          <label>2. Kirim Kode Jawaban Ini ke Host</label>
          <textarea id="txt-ans-out" rows="3" readonly></textarea>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn--secondary" id="btn-copy-ans">📋 Salin Jawaban</button>
            <button class="btn btn--success" id="btn-ready-client" disabled>✓ Tandai Siap</button>
          </div>
        </div>
      </div>
    `;

    ws.querySelector('#inp-offer-file').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (f) ws.querySelector('#txt-offer-in').value = await f.text();
    });

    webrtcManager.setHandlers({
      onStatus: (st, detail) => {
        statusEl.textContent = detail || `Status: ${st}`;
        if (st === 'connected') {
          notificationManager.show('Berhasil bergabung ke ruangan!', 'success');
          webrtcManager.send(MP_MSG.JOIN_REQUEST, {
            name: profile.name || 'Pemain',
            characterId: profile.characterId || 'panda',
            isSpectator: asSpectator
          });
          const rBtn = ws.querySelector('#btn-ready-client');
          if (rBtn && !asSpectator) rBtn.disabled = false;
        }
      },
      onMessage: (msg) => {
        if (msg.type === MP_MSG.JOIN_ACCEPTED) {
          webrtcManager.localPlayerId = msg.payload.playerId;
          statusEl.textContent = `Tergabung di ${msg.payload.roomName} sebagai ${msg.payload.playerId}. Tekan "Tandai Siap".`;
        } else if (msg.type === MP_MSG.JOIN_REJECTED) {
          notificationManager.show(msg.payload?.reason || 'Ditolak masuk ruangan.', 'danger');
        } else if (msg.type === MP_MSG.START_GAME) {
          ctx.activeState = msg.payload.state;
          ctx.router.navigate('game');
        }
      }
    });

    ws.querySelector('#btn-gen-ans').addEventListener('click', async () => {
      try {
        const answerCode = await webrtcManager.joinWithOffer(ws.querySelector('#txt-offer-in').value, { asSpectator });
        ws.querySelector('#ans-out-wrap').style.display = 'flex';
        ws.querySelector('#txt-ans-out').value = answerCode;
        statusEl.textContent = 'Kirim kode jawaban ke Host, lalu tunggu terhubung.';
        ws.querySelector('#btn-copy-ans').addEventListener('click', () => {
          navigator.clipboard?.writeText(answerCode);
          notificationManager.show('Kode jawaban disalin!', 'success');
        });
        ws.querySelector('#btn-ready-client').addEventListener('click', () => {
          webrtcManager.send(MP_MSG.READY_CHANGED, { ready: true });
          notificationManager.show('Status Anda: Siap!', 'success');
        });
      } catch (err) {
        notificationManager.show(err.message, 'danger');
      }
    });
  }

  function renderDiagnostics(ws) {
    const diag = collectNetworkDiagnostics();
    ws.innerHTML = `
      <div style="border-top:2px solid #E2E8F0;padding-top:12px;">
        <h3 style="margin-bottom:8px;">🩺 Diagnostik Koneksi & Panduan</h3>
        <div style="background:#F8FAFC;padding:12px;border-radius:12px;font-size:0.86rem;line-height:1.7;margin-bottom:10px;">
          <strong>WebRTC & DataChannel:</strong> ${diag.webrtcSupported ? '✓ Didukung' : '✗ Tidak didukung'}<br/>
          <strong>Secure Context (HTTPS/localhost):</strong> ${diag.secureContext ? '✓ Ya' : '✗ Tidak'}<br/>
          <strong>Kamera QR Scanner:</strong> ${diag.cameraApiAvailable ? '✓ Tersedia' : '✗ Tidak tersedia'}<br/>
          <strong>Versi Aplikasi / Protokol:</strong> v${diag.appVersion} / v${diag.protocolVersion}<br/>
          <strong>Peer Terhubung / Latensi:</strong> ${diag.connectedPeers} / ${diag.averageLatencyMs ? diag.averageLatencyMs + ' ms' : '-'}
        </div>
        <button class="btn btn--secondary" id="btn-copy-diag" style="margin-bottom:12px;">📋 Salin Informasi Diagnostik</button>
        <div style="font-size:0.84rem;color:#475569;line-height:1.6;">
          <strong>Panduan jika gagal terhubung:</strong>
          <ol style="padding-left:18px;margin-top:4px;">
            <li>Pastikan kedua perangkat terhubung ke Wi-Fi atau hotspot yang sama.</li>
            <li>Pastikan versi aplikasi kedua perangkat sama (cek di Pengaturan → Cek Pembaruan).</li>
            <li>Gunakan kode koneksi baru atau metode Impor File Offer.</li>
            <li>Beberapa router publik memakai <em>client isolation</em> — coba hotspot HP atau mode Satu Perangkat.</li>
          </ol>
        </div>
      </div>
    `;
    ws.querySelector('#btn-copy-diag').addEventListener('click', () => {
      navigator.clipboard?.writeText(JSON.stringify(diag, null, 2));
      notificationManager.show('Informasi diagnostik (tanpa rahasia) disalin!', 'success');
    });
  }

  renderMain();
}

function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
