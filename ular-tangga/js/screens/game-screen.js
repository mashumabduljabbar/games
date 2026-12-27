import { APP_CONFIG } from '../config.js';
import { GameEngine } from '../core/game-engine.js';
import { GAME_STATES } from '../core/state-machine.js';
import { decideBotPowerUp } from '../core/bot.js';
import { getPowerUpDef } from '../core/powerups.js';
import { BoardRenderer } from '../rendering/board-renderer.js';
import { renderDiceFace } from '../rendering/dice-renderer.js';
import { sleep } from '../rendering/animation-manager.js';
import { saveActiveGame } from '../storage/save-manager.js';
import { loadSettings } from '../storage/settings.js';
import { audioManager } from '../services/audio-manager.js';
import { notificationManager } from '../services/notification-manager.js';
import { webrtcManager } from '../multiplayer/webrtc-manager.js';
import { MP_MSG } from '../multiplayer/protocol.js';
import { escapeText } from '../utils/helpers.js';

export async function renderGameScreen(root, ctx) {
  if (!ctx.activeState) {
    ctx.router.navigate('home');
    return;
  }

  const engine = new GameEngine(ctx.activeState);
  const settings = loadSettings();
  const speedCfg = APP_CONFIG.ANIMATION_SPEEDS[engine.state.config.animationSpeed || settings.animationSpeed] || APP_CONFIG.ANIMATION_SPEEDS.normal;
  const charMap = new Map(ctx.data.characters.map(c => [c.id, c]));
  const isWebRTC = engine.state.config.mode === 'webrtc';
  const isClient = isWebRTC && webrtcManager.role === 'client';

  let animating = false;
  let paused = false;
  let destroyed = false;
  let botTimer = null;
  let lastTick = Date.now();

  audioManager.playMusic('game');

  root.innerHTML = `
    <section class="screen">
      <header class="topbar">
        <div>
          <h1 class="topbar__title">${APP_CONFIG.NAME}</h1>
          <span class="badge" id="game-mode-badge"></span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn--ghost" id="btn-pause" aria-label="Jeda permainan">⏸️</button>
          <button class="btn btn--ghost" id="btn-sound" aria-label="Suara">🔊</button>
          <button class="btn btn--ghost" id="btn-fs" aria-label="Layar penuh">⛶</button>
          <button class="btn btn--ghost" id="btn-exit" aria-label="Keluar ke menu">🏠</button>
        </div>
      </header>

      <div class="game-layout">
        <div>
          <div class="board-wrap" id="board-container"></div>
        </div>

        <aside class="side-panel">
          <div class="card" style="padding:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <strong id="turn-banner" style="font-size:1.05rem;">Giliran Pemain</strong>
              <span class="badge" style="background:#E2E8F0;color:#1E293B;" id="turn-counter">Giliran #1</span>
            </div>
            <div class="players-strip" id="players-strip"></div>
          </div>

          <div class="card" style="padding:14px;">
            <div class="controls-box">
              <div id="dice-box" aria-live="polite"></div>
              <button class="btn btn--primary btn--lg" id="btn-roll" style="flex:1;min-width:160px;">
                🎲 Lempar Dadu
              </button>
            </div>
            <div id="powerup-section" style="margin-top:12px;display:none;">
              <div style="font-size:0.85rem;font-weight:800;margin-bottom:6px;">Power Up Aktif:</div>
              <div class="powerup-bar" id="powerup-bar"></div>
            </div>
          </div>

          <div class="card" style="padding:14px;">
            <strong style="display:block;margin-bottom:8px;">Riwayat Aktivitas</strong>
            <div class="history-list" id="history-list"></div>
          </div>
        </aside>
      </div>
    </section>
  `;

  const boardContainer = root.querySelector('#board-container');
  const diceBox = root.querySelector('#dice-box');
  const rollBtn = root.querySelector('#btn-roll');
  const turnBanner = root.querySelector('#turn-banner');
  const turnCounter = root.querySelector('#turn-counter');
  const playersStrip = root.querySelector('#players-strip');
  const powerupSection = root.querySelector('#powerup-section');
  const powerupBar = root.querySelector('#powerup-bar');
  const historyList = root.querySelector('#history-list');
  const modeBadge = root.querySelector('#game-mode-badge');

  const modeLabels = {
    bot: 'Lawan Komputer',
    local: 'Multiplayer 1 Perangkat',
    mixed: 'Multiplayer Campuran',
    tournament: `Turnamen Ronde ${ctx.activeTournament?.currentRound || 1}/${ctx.activeTournament?.totalRounds || 3}`,
    webrtc: isClient ? 'Multiplayer Lokal (Tamu)' : 'Multiplayer Lokal (Host)'
  };
  modeBadge.textContent = `${modeLabels[engine.state.config.mode] || 'Klasik'} • ${engine.state.board.size}×${engine.state.board.size}`;

  const boardRenderer = new BoardRenderer(boardContainer, ctx.data.characters, ctx.data.themes);
  boardRenderer.renderBoard(engine.state);
  renderDiceFace(diceBox, engine.state.lastDice || 1);

  function syncUI() {
    const st = engine.state;
    const current = engine.getCurrentPlayer();
    turnCounter.textContent = `Giliran #${st.turnCount}`;

    if (current) {
      const char = charMap.get(current.characterId);
      turnBanner.textContent = `${char?.emoji || '🎲'} Giliran ${current.name}${current.isBot ? ' (Bot)' : ''}`;
    }

    playersStrip.innerHTML = st.players.map((pl, idx) => {
      const isAct = idx === st.currentPlayerIndex && !pl.finished;
      const char = charMap.get(pl.characterId);
      const statusText = pl.finished
        ? `Juara #${pl.rank}`
        : `Kotak ${pl.position}${pl.hasShield ? ' 🛡️' : ''}${pl.frozenTurns > 0 ? ' ❄️' : ''}`;
      return `
        <div class="player-chip ${isAct ? 'player-chip--active' : ''} ${pl.finished ? 'player-chip--finished' : ''}">
          <span class="player-chip__avatar" style="background:${pl.color};">${char?.emoji || '🐯'}</span>
          <div style="min-width:0;">
            <div style="font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeText(pl.name)}</div>
            <div style="font-size:0.78rem;color:#475569;">${statusText}</div>
          </div>
        </div>
      `;
    }).join('');

    const canHumanRoll = !animating && !paused && current && !current.isBot && !current.finished &&
      (!isWebRTC || (isClient ? current.id === 'p_2' : current.id === 'p_1'));
    rollBtn.disabled = !canHumanRoll;

    // Power ups
    if (st.config.powerUpMode && current && !current.isBot && current.powerUps.length > 0 && canHumanRoll) {
      powerupSection.style.display = 'block';
      powerupBar.innerHTML = current.powerUps.map((pid) => {
        const def = getPowerUpDef(pid);
        if (!def || def.timing !== 'before_roll') return '';
        return `<button class="btn btn--secondary" data-pu="${pid}" title="${escapeText(def.description)}">${def.icon} ${def.name}</button>`;
      }).join('');
      powerupBar.querySelectorAll('button[data-pu]').forEach(b => {
        b.addEventListener('click', () => handleUsePowerUp(b.dataset.pu));
      });
    } else {
      powerupSection.style.display = 'none';
    }

    historyList.innerHTML = st.history.slice(0, 20).map(h =>
      `<div class="history-item">${escapeText(h.text)}</div>`
    ).join('');
  }

  async function handleUsePowerUp(powerUpId) {
    if (animating || paused) return;
    const current = engine.getCurrentPlayer();
    if (!current) return;

    if (isClient) {
      webrtcManager.send(MP_MSG.POWERUP_REQUEST, { playerId: current.id, powerUpId });
      return;
    }

    const res = engine.usePowerUp(current.id, powerUpId);
    if (res.ok) {
      audioManager.playSfx('powerup_use');
      notificationManager.show(res.message, 'success');
      boardRenderer.updateTokens(engine.state);
      await saveActiveGame(engine.state);
      if (isWebRTC) webrtcManager.send(MP_MSG.STATE_SYNC, { state: engine.state });
      syncUI();
    } else {
      notificationManager.show(res.reason, 'warn');
    }
  }

  async function performRoll(forcedPlayerId = null) {
    if (animating || paused || destroyed) return;
    const current = engine.getCurrentPlayer();
    if (!current || current.finished) return;

    if (isClient) {
      webrtcManager.send(MP_MSG.ROLL_REQUEST, { playerId: current.id });
      return;
    }

    animating = true;
    syncUI();

    // Update elapsed time
    const now = Date.now();
    engine.state.elapsedMs += Math.max(0, now - lastTick);
    lastTick = now;

    const outcome = engine.executeRoll(forcedPlayerId || current.id);
    if (!outcome.ok) {
      animating = false;
      syncUI();
      return;
    }

    if (isWebRTC) {
      webrtcManager.send(MP_MSG.STATE_SYNC, { state: engine.state, outcome });
    }

    await animateOutcome(outcome);
    await saveActiveGame(engine.state);

    animating = false;
    if (destroyed) return;

    if (outcome.gameOver) {
      audioManager.playSfx('win');
      ctx.activeState = engine.state;
      ctx.router.navigate('result');
      return;
    }

    syncUI();
    scheduleBotIfNeeded();
  }

  async function animateOutcome(outcome) {
    if (outcome.skippedFrozen) {
      notificationManager.show(`${outcome.player.name} membeku dan melewatkan giliran!`, 'warn');
      boardRenderer.updateTokens(engine.state);
      return;
    }

    // 1. Dice roll animation
    audioManager.playSfx('dice');
    renderDiceFace(diceBox, outcome.diceValue, { rolling: true });
    await sleep(speedCfg.diceMs);
    if (destroyed) return;
    renderDiceFace(diceBox, outcome.diceValue, { rolling: false, highlightSix: outcome.diceValue === 6 });

    if (outcome.diceValue === 6) {
      notificationManager.show(outcome.extraTurn ? 'Luar Biasa! Angka 6 — Lempar Sekali Lagi!' : 'Kamu mendapatkan angka 6!', 'success', 2000);
    }

    // 2. Step-by-step token movement
    const override = new Map();
    for (const stepPos of outcome.path) {
      if (destroyed) return;
      override.set(outcome.playerId, stepPos);
      boardRenderer.updateTokens(engine.state, override);
      audioManager.playSfx('step');
      await sleep(speedCfg.stepMs);
    }

    // 3. Ladder or Snake
    if (outcome.ladder) {
      audioManager.playSfx('ladder');
      notificationManager.show(`Hore! ${outcome.playerName} naik tangga ${outcome.ladder.from} → ${outcome.ladder.to}!`, 'success');
      await sleep(speedCfg.slideMs);
    } else if (outcome.snake) {
      audioManager.playSfx('snake');
      notificationManager.show(`Oh tidak! ${outcome.playerName} terkena ular ${outcome.snake.from} → ${outcome.snake.to}!`, 'danger');
      await sleep(speedCfg.slideMs);
    } else if (outcome.shieldBlocked) {
      audioManager.playSfx('powerup_use');
      notificationManager.show('Perisai Berhasil Melindungimu!', 'success');
    }

    if (outcome.gainedPowerUp) {
      audioManager.playSfx('powerup_get');
      notificationManager.show(`${outcome.playerName} mendapat ${outcome.gainedPowerUp.icon} ${outcome.gainedPowerUp.name}!`, 'info');
    }

    boardRenderer.updateTokens(engine.state);
  }

  function scheduleBotIfNeeded() {
    if (destroyed || paused || animating || isClient) return;
    const current = engine.getCurrentPlayer();
    if (!current || !current.isBot || current.finished || engine.sm.current === GAME_STATES.GAME_OVER) return;

    clearTimeout(botTimer);
    botTimer = setTimeout(async () => {
      if (destroyed || paused || animating) return;
      const decision = decideBotPowerUp(engine.state, current);
      if (decision) {
        const res = engine.usePowerUp(current.id, decision.powerUpId, decision.targetId);
        if (res.ok) {
          audioManager.playSfx('powerup_use');
          notificationManager.show(res.message, 'info', 2000);
          boardRenderer.updateTokens(engine.state);
          syncUI();
          await sleep(400);
        }
      }
      performRoll(current.id);
    }, speedCfg.botDelayMs);
  }

  // Event listeners
  rollBtn.addEventListener('click', () => {
    audioManager.ensureContext();
    performRoll();
  });

  const onKeyDown = (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
      if (!rollBtn.disabled) {
        e.preventDefault();
        audioManager.ensureContext();
        performRoll();
      }
    }
  };
  window.addEventListener('keydown', onKeyDown);

  root.querySelector('#btn-pause').addEventListener('click', () => {
    paused = !paused;
    root.querySelector('#btn-pause').textContent = paused ? '▶️' : '⏸️';
    notificationManager.show(paused ? 'Permainan Dijeda.' : 'Permainan Dilanjutkan.', 'info', 1800);
    if (!paused) {
      lastTick = Date.now();
      scheduleBotIfNeeded();
    }
    syncUI();
  });

  const soundBtn = root.querySelector('#btn-sound');
  const syncSound = () => {
    soundBtn.textContent = (audioManager.settings.musicEnabled || audioManager.settings.sfxEnabled) ? '🔊' : '🔇';
  };
  syncSound();
  soundBtn.addEventListener('click', () => {
    audioManager.ensureContext();
    audioManager.toggleMute();
    syncSound();
  });

  root.querySelector('#btn-fs').addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  root.querySelector('#btn-exit').addEventListener('click', async () => {
    await saveActiveGame(engine.state);
    notificationManager.show('Permainan Berhasil Disimpan.', 'success', 1800);
    ctx.router.navigate('home');
  });

  const onVisChange = () => {
    if (document.hidden) saveActiveGame(engine.state);
  };
  document.addEventListener('visibilitychange', onVisChange);

  if (isWebRTC) {
    webrtcManager.setHandlers({
      onMessage: async (msg) => {
        if (msg.type === MP_MSG.ROLL_REQUEST && !isClient) {
          performRoll(msg.payload?.playerId);
        } else if (msg.type === MP_MSG.POWERUP_REQUEST && !isClient) {
          handleUsePowerUp(msg.payload?.powerUpId);
        } else if (msg.type === MP_MSG.STATE_SYNC && isClient) {
          engine.state = msg.payload.state;
          ctx.activeState = engine.state;
          if (msg.payload.outcome) {
            await animateOutcome(msg.payload.outcome);
          } else {
            boardRenderer.updateTokens(engine.state);
          }
          if (engine.state.status === GAME_STATES.GAME_OVER) {
            ctx.router.navigate('result');
            return;
          }
          syncUI();
        }
      },
      onStatus: (st, detail) => {
        notificationManager.show(detail || `Status koneksi: ${st}`, st === 'connected' ? 'success' : 'warn');
      }
    });
  }

  syncUI();
  scheduleBotIfNeeded();

  return () => {
    destroyed = true;
    clearTimeout(botTimer);
    window.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('visibilitychange', onVisChange);
    audioManager.stopMusic();
  };
}
