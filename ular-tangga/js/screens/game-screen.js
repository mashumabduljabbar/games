import { APP_CONFIG } from '../config.js';
import { GameEngine } from '../core/game-engine.js';
import { GAME_STATES } from '../core/state-machine.js';
import { Dice } from '../core/dice.js';
import { PowerMeterController } from '../core/power-meter.js';
import { decideBotPowerUp } from '../core/bot.js';
import { getPowerUpDef } from '../core/powerups.js';
import { createGameState } from '../core/game-state.js';
import { BoardRenderer } from '../rendering/board-renderer.js';
import { renderDiceFace } from '../rendering/dice-renderer.js';
import { sleep } from '../rendering/animation-manager.js';
import { saveActiveGame, saveActiveTournament } from '../storage/save-manager.js';
import { loadSettings } from '../storage/settings.js';
import { recordDiceInteraction } from '../storage/statistics.js';
import { audioManager } from '../services/audio-manager.js';
import { notificationManager } from '../services/notification-manager.js';
import { webrtcManager } from '../multiplayer/webrtc-manager.js';
import { MP_MSG } from '../multiplayer/protocol.js';
import { QUICK_CHAT_PRESETS, getQuickChatById, QuickChatRateLimiter } from '../multiplayer/quick-chat.js';
import { saveMultiplayerCheckpoint } from '../multiplayer/session-storage.js';
import { escapeText, generateId } from '../utils/helpers.js';
import { ICONS } from '../utils/icons.js';
import { fairRandomInt } from '../utils/random.js';

export async function renderGameScreen(root, ctx) {
  if (!ctx.activeState) {
    ctx.router.navigate('home');
    return;
  }

  const engine = new GameEngine(ctx.activeState);
  let settings = loadSettings();
  const speedCfg = APP_CONFIG.ANIMATION_SPEEDS[engine.state.config.animationSpeed || settings.animationSpeed] || APP_CONFIG.ANIMATION_SPEEDS.normal;
  const charMap = new Map(ctx.data.characters.map(c => [c.id, c]));
  const isWebRTC = engine.state.config.mode === 'webrtc';
  const isClient = isWebRTC && webrtcManager.role === 'client';
  const isSpectator = isWebRTC && webrtcManager.role === 'spectator';
  const chatLimiter = new QuickChatRateLimiter();

  let animating = false;
  let paused = false;
  let destroyed = false;
  let popupActive = false;
  let botTimer = null;
  let lastTick = Date.now();
  let activePointerId = null;
  let keyCharging = false;
  let lastPowerValue = engine.state.lastRollMeta?.power ?? null;

  audioManager.playMusic('game');

  root.innerHTML = `
    <section class="screen game-screen">
      <header class="topbar">
        <div>
          <h1 class="topbar__title">${APP_CONFIG.NAME}</h1>
          <span class="badge" id="game-mode-badge"></span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn--ghost" id="btn-pause" aria-label="Menu Jeda">⏸️</button>
          <button class="btn btn--ghost" id="btn-sound" aria-label="Suara">🔊</button>
          <button class="btn btn--ghost" id="btn-fs" aria-label="Layar penuh">⛶</button>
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
              <button class="btn btn--primary btn--lg roll-btn-interactive" id="btn-roll" style="flex:1;min-width:170px;">
                🎲 TAHAN UNTUK MELEMPAR
              </button>
            </div>

            <div class="power-meter-wrap" id="power-meter-wrap">
              <div class="power-meter-header">
                <span>Kekuatan Lemparan</span>
                <span id="power-meter-label">0%</span>
              </div>
              <div class="power-meter-track" role="progressbar" aria-label="Kekuatan Lemparan" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
                <div class="power-meter-mask" id="power-meter-mask" style="width:100%;"></div>
                <div class="power-meter-marker" id="power-meter-marker" style="display:none;left:0%;"></div>
              </div>
              <div id="roll-hint" style="font-size:0.78rem;color:#64748B;margin-top:6px;">
                Tekan dan tahan tombol, lalu lepaskan untuk melempar dadu.
              </div>
            </div>

            <div id="powerup-section" style="margin-top:12px;display:none;">
              <div style="font-size:0.85rem;font-weight:800;margin-bottom:6px;">Power Up Aktif:</div>
              <div class="powerup-bar" id="powerup-bar"></div>
            </div>
          </div>

          <div class="card" style="padding:10px 14px;">
            <button class="btn btn--secondary" id="btn-toggle-history" style="width:100%;justify-content:space-between;" aria-expanded="false">
              <span style="display:inline-flex;align-items:center;gap:6px;">${ICONS.history} Riwayat Permainan (<span id="history-count">0</span>)</span>
              <span id="history-chevron">▼</span>
            </button>
            <div class="history-list" id="history-list" style="display:none;margin-top:8px;"></div>
          </div>

          ${isWebRTC ? `
            <div class="card" style="padding:14px;" id="mp-chat-card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:6px;flex-wrap:wrap;">
                <strong>💬 Quick Chat</strong>
                <span class="badge" id="mp-conn-badge" style="background:#E0F2FE;color:#0369A1;">Peer: ${webrtcManager.getConnectedPeerCount()}</span>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${QUICK_CHAT_PRESETS.slice(0, 8).map(q => `<button class="btn btn--secondary btn-qc" data-qc="${q.id}" style="min-height:36px;padding:6px 10px;font-size:0.8rem;">${escapeText(q.text)}</button>`).join('')}
                <button class="btn btn--secondary" id="btn-qc-mute" style="min-height:36px;padding:6px 10px;font-size:0.8rem;">🔕 Bisukan</button>
              </div>
            </div>
          ` : ''}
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
  const historyToggleBtn = root.querySelector('#btn-toggle-history');
  const historyCountEl = root.querySelector('#history-count');
  const historyChevron = root.querySelector('#history-chevron');
  let historyExpanded = false;

  historyToggleBtn.addEventListener('click', () => {
    historyExpanded = !historyExpanded;
    historyList.style.display = historyExpanded ? 'flex' : 'none';
    historyChevron.textContent = historyExpanded ? '▲' : '▼';
    historyToggleBtn.setAttribute('aria-expanded', String(historyExpanded));
  });
  const modeBadge = root.querySelector('#game-mode-badge');
  const pmMask = root.querySelector('#power-meter-mask');
  const pmLabel = root.querySelector('#power-meter-label');
  const pmTrack = root.querySelector('.power-meter-track');
  const pmMarker = root.querySelector('#power-meter-marker');
  const rollHint = root.querySelector('#roll-hint');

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

  function updatePowerMeterVisual(power, showMarker = false) {
    const p = Math.max(0, Math.min(100, Math.round(power)));
    const band = Dice.getPowerBand(p);
    pmMask.style.width = `${100 - p}%`;
    pmLabel.textContent = p > 0 ? `${p}% (${band.label})` : (lastPowerValue ? `Terakhir: ${lastPowerValue}%` : '0%');
    pmTrack.setAttribute('aria-valuenow', String(p));
    if (showMarker && p > 0) {
      pmMarker.style.display = 'block';
      pmMarker.style.left = `${p}%`;
    }
  }

  const powerMeter = new PowerMeterController({
    onUpdate: (power) => {
      updatePowerMeterVisual(power);
    },
    onRelease: (meta) => {
      activePointerId = null;
      keyCharging = false;
      lastPowerValue = meta.power;
      updatePowerMeterVisual(meta.power, true);
      audioManager.playSfx('dice_release');
      performRoll(null, meta);
    },
    onCancel: () => {
      activePointerId = null;
      keyCharging = false;
      updatePowerMeterVisual(0);
      renderDiceFace(diceBox, engine.state.lastDice || 1);
      syncUI();
    }
  });

  function canHumanInteract() {
    if (isSpectator) return false;
    const current = engine.getCurrentPlayer();
    if (animating || paused || popupActive || destroyed || !current || current.isBot || current.finished) return false;
    if (isWebRTC) {
      const myId = webrtcManager.localPlayerId || (isClient ? 'p_2' : 'p_1');
      return current.id === myId;
    }
    return true;
  }

  function syncUI() {
    settings = loadSettings();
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
      const badgeLabel = pl.finished
        ? `SELESAI (#${pl.rank})`
        : isAct ? '🎲 SEDANG BERMAIN' : (pl.isBot ? '🤖 KOMPUTER' : 'MENUNGGU');
      const pityBadge = st.config.snakeProtectionEnabled !== false
        ? (pl.snakeProtectionAvailable ? ' • 🛡️ Perisai Aktif' : ` • 🐍 ${pl.consecutiveSnakeHits || 0}/3`)
        : '';
      const posText = pl.finished
        ? `Peringkat #${pl.rank}`
        : `Kotak ${pl.position}${pl.hasShield ? ' 🛡️' : ''}${pl.frozenTurns > 0 ? ' ❄️' : ''}${pityBadge}`;
      return `
        <div class="player-chip ${isAct ? 'player-chip--active' : ''} ${pl.finished ? 'player-chip--finished' : ''}" style="padding:6px 10px;">
          <strong style="font-size:0.8rem;min-width:18px;color:#475569;">${idx + 1}.</strong>
          <span class="player-chip__avatar" style="background:${pl.color};width:30px;height:30px;font-size:1.1rem;">${char?.emoji || '🐯'}</span>
          <div style="min-width:0;flex:1;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <span style="font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeText(pl.name)}</span>
              <span style="font-size:0.72rem;font-weight:800;color:${isAct ? '#B45309' : '#64748B'};flex-shrink:0;">${badgeLabel}</span>
            </div>
            <div style="font-size:0.74rem;color:#475569;">${posText}</div>
          </div>
        </div>
      `;
    }).join('');

    const canAct = canHumanInteract();
    rollBtn.disabled = !canAct;

    if (paused) {
      rollBtn.textContent = '⏸️ PERMAINAN DIJEDA';
    } else if (powerMeter.active) {
      rollBtn.textContent = '🔥 LEPASKAN UNTUK MELEMPAR';
    } else if (animating) {
      rollBtn.textContent = '🎲 DADU SEDANG DILEMPAR...';
    } else if (current?.isBot) {
      rollBtn.textContent = '🤖 KOMPUTER SEDANG BERMAIN';
    } else if (!canAct) {
      rollBtn.textContent = '⏳ MENUNGGU GILIRAN';
    } else if (st.extraTurnPending) {
      rollBtn.textContent = settings.rollMethod === 'quick' ? '🍀 LEMPAR SEKALI LAGI!' : '🍀 TAHAN — LEMPAR LAGI!';
    } else {
      rollBtn.textContent = settings.rollMethod === 'quick' ? '🎲 LEMPAR DADU' : '🎲 TAHAN UNTUK MELEMPAR';
    }

    rollHint.textContent = settings.rollMethod === 'quick'
      ? 'Mode Lempar Cepat aktif. Ketuk tombol atau tekan Space/Enter untuk melempar.'
      : 'Tekan dan tahan tombol (atau Space/Enter), lalu lepaskan untuk melempar dadu.';

    // Power ups
    if (st.config.powerUpMode && current && !current.isBot && current.powerUps.length > 0 && canAct && !powerMeter.active) {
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

    if (historyCountEl) historyCountEl.textContent = String(st.history.length);
    historyList.innerHTML = st.history.slice(0, 20).map(h =>
      `<div class="history-item">${escapeText(h.text)}</div>`
    ).join('');
  }

  async function announceCurrentTurn(isExtra = false) {
    if (destroyed || paused) return;
    const current = engine.getCurrentPlayer();
    if (!current || current.finished) return;
    const char = charMap.get(current.characterId);
    const mode = settings.turnPopupMode || 'normal';

    popupActive = true;
    syncUI();
    audioManager.playSfx(isExtra ? 'extra_turn' : 'turn');

    let title = isExtra ? 'LEMPARAN TAMBAHAN!' : 'GILIRAN BERMAIN';
    let subtitle = `Sekarang giliran ${current.name}!`;
    let durationMs = 1500;

    if (isExtra) {
      subtitle = 'Kamu mendapatkan angka 6. Lempar sekali lagi!';
      durationMs = 1000;
    } else if (current.isBot) {
      subtitle = 'Komputer Bersiap!';
      durationMs = 1000;
    } else if (engine.state.config.mode === 'bot') {
      subtitle = 'Sekarang Giliran Kamu!';
    } else if (isWebRTC) {
      const isMine = isClient ? current.id === 'p_2' : current.id === 'p_1';
      subtitle = isMine ? 'SEKARANG GILIRAN KAMU!' : `GILIRAN ${current.name.toUpperCase()}`;
      durationMs = isMine ? 1500 : 1000;
    }

    await notificationManager.showTurnPopup({
      title,
      playerName: current.name,
      subtitle,
      emoji: char?.emoji || '🎲',
      color: current.color,
      position: current.position,
      durationMs,
      mode
    });

    popupActive = false;
    if (!destroyed) syncUI();
  }

  async function handleUsePowerUp(powerUpId) {
    if (animating || paused || powerMeter.active) return;
    const current = engine.getCurrentPlayer();
    if (!current) return;

    if (isClient) {
      webrtcManager.send(MP_MSG.POWERUP_REQUEST, { playerId: current.id, powerUpId });
      return;
    }

    const res = engine.usePowerUp(current.id, powerUpId);
    if (res.ok) {
      audioManager.playSfx('powerup_use');
      notificationManager.show(res.message, 'success', 2400, { priority: 2 });
      boardRenderer.updateTokens(engine.state);
      await saveActiveGame(engine.state);
      if (isWebRTC) webrtcManager.send(MP_MSG.STATE_SYNC, { state: engine.state });
      syncUI();
    } else {
      notificationManager.show(res.reason, 'warn');
    }
  }

  async function performRoll(forcedPlayerId = null, rollMeta = null) {
    if (animating || paused || destroyed) return;
    const current = engine.getCurrentPlayer();
    if (!current || current.finished) return;

    const meta = rollMeta || {
      rollId: generateId('roll'),
      holdDurationMs: 0,
      power: fairRandomInt(25, 85),
      timestamp: Date.now(),
      method: 'quick'
    };

    if (isClient) {
      webrtcManager.send(MP_MSG.ROLL_REQUEST, { playerId: current.id, rollMeta: meta });
      return;
    }

    animating = true;
    syncUI();

    const now = Date.now();
    engine.state.elapsedMs += Math.max(0, now - lastTick);
    lastTick = now;

    const outcome = engine.executeRoll(forcedPlayerId || current.id, null, meta);
    if (!outcome.ok) {
      animating = false;
      syncUI();
      return;
    }

    // Save immediately after official dice result is determined (safe resume checkpoint)
    await saveActiveGame(engine.state);
    if (!current.isBot && outcome.rollMeta) {
      recordDiceInteraction(outcome.rollMeta).catch(() => {});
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
      audioManager.vibrate([40, 60, 80]);
      ctx.activeState = engine.state;
      ctx.router.navigate('result');
      return;
    }

    updatePowerMeterVisual(0);
    await announceCurrentTurn(outcome.extraTurn);
    scheduleBotIfNeeded();
  }

  async function animateOutcome(outcome) {
    if (outcome.skippedFrozen) {
      notificationManager.show(`${outcome.player.name} membeku dan melewatkan giliran!`, 'warn', 2200, { priority: 2 });
      boardRenderer.updateTokens(engine.state);
      return;
    }

    const power = outcome.rollMeta?.power ?? 50;
    const band = Dice.getPowerBand(power);
    const diceDuration = Math.min(1500, Math.max(350, Math.round(speedCfg.diceMs * band.animScale)));

    // 1. Power-based dice animation
    audioManager.playSfx('dice');
    renderDiceFace(diceBox, outcome.diceValue, { rolling: true, power });
    await sleep(diceDuration);
    if (destroyed) return;
    audioManager.playSfx('dice_stop');
    renderDiceFace(diceBox, outcome.diceValue, { rolling: false, highlightSix: outcome.diceValue === 6 });

    if (outcome.diceValue === 6) {
      audioManager.vibrate([20, 35, 20]);
      notificationManager.show(
        outcome.extraTurn ? 'LUAR BIASA! KAMU MENDAPATKAN ANGKA 6! LEMPAR SEKALI LAGI!' : 'LUAR BIASA! KAMU MENDAPATKAN ANGKA 6!',
        'success', 2200, { priority: 2 }
      );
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

    // 3. Smooth Ladder climb or Snake curved slide
    const reduced = settings.reducedMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (outcome.ladder) {
      audioManager.playSfx('ladder');
      notificationManager.show(`HORE! NAIK TANGGA! ${outcome.playerName} naik ${outcome.ladder.from} → ${outcome.ladder.to}.`, 'success', 2600, { priority: 2 });
      if (!reduced) {
        const frames = 10;
        for (let i = 1; i <= frames; i++) {
          if (destroyed) return;
          const pt = boardRenderer.getLadderPathPoint(outcome.ladder, i / frames);
          boardRenderer.updateTokens(engine.state, null, new Map([[outcome.playerId, pt]]));
          await sleep(Math.max(25, Math.round(speedCfg.slideMs / frames)));
        }
      }
    } else if (outcome.snake) {
      audioManager.playSfx('snake');
      audioManager.vibrate([35, 30, 35]);
      notificationManager.show(`OH TIDAK! TERKENA ULAR! ${outcome.playerName} turun ${outcome.snake.from} → ${outcome.snake.to}.`, 'danger', 2600, { priority: 2 });
      if (!reduced) {
        const sIdx = engine.state.board.snakes.findIndex(s => s.from === outcome.snake.from);
        const frames = 12;
        for (let i = 1; i <= frames; i++) {
          if (destroyed) return;
          const pt = boardRenderer.getSnakeCurvePoint(outcome.snake, i / frames, Math.max(0, sIdx));
          boardRenderer.updateTokens(engine.state, null, new Map([[outcome.playerId, pt]]));
          await sleep(Math.max(25, Math.round(speedCfg.slideMs / frames)));
        }
      }
    } else if (outcome.shieldBlocked) {
      audioManager.playSfx('powerup_use');
      const shieldMsg = outcome.shieldSource === 'snake_pity_protection'
        ? 'PERISAI BERHASIL! Kamu terlindungi dari ular dan tidak turun.'
        : 'PERISAI BERHASIL MELINDUNGIMU!';
      notificationManager.show(shieldMsg, 'success', 2600, { priority: 2 });
    }

    if (outcome.snakeProtectionEarnedNow) {
      audioManager.playSfx('achievement');
      notificationManager.show('PERLINDUNGAN TERBUKA! Perisai Anti Ular aktif untuk ular berikutnya.', 'success', 3200, { priority: 2 });
    }

    if (outcome.gainedPowerUp) {
      audioManager.playSfx('powerup_get');
      notificationManager.show(`POWER UP BARU! ${outcome.playerName} mendapat ${outcome.gainedPowerUp.icon} ${outcome.gainedPowerUp.name}!`, 'info', 2400, { priority: 2 });
    }

    boardRenderer.updateTokens(engine.state);
  }

  function scheduleBotIfNeeded() {
    if (destroyed || paused || animating || popupActive || isClient) return;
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
          notificationManager.show(res.message, 'info', 2000, { priority: 2 });
          boardRenderer.updateTokens(engine.state);
          syncUI();
          await sleep(360);
        }
      }
      if (destroyed || paused || animating) return;

      // Bot Interactive Dice simulation (random hold duration, fair RNG)
      const holdMs = fairRandomInt(240, 820);
      const botPower = fairRandomInt(15, 95);
      renderDiceFace(diceBox, engine.state.lastDice || 1, { charging: true });
      updatePowerMeterVisual(botPower);
      await sleep(Math.min(holdMs, speedCfg.botDelayMs));
      if (destroyed || paused || animating) return;
      lastPowerValue = botPower;
      updatePowerMeterVisual(botPower, true);
      performRoll(current.id, {
        rollId: generateId('roll'),
        holdDurationMs: holdMs,
        power: botPower,
        timestamp: Date.now(),
        method: 'interactive'
      });
    }, speedCfg.botDelayMs);
  }

  // Interactive Pointer Events for Press, Hold & Release
  rollBtn.addEventListener('contextmenu', (e) => e.preventDefault());

  rollBtn.addEventListener('pointerdown', (e) => {
    if (!canHumanInteract()) return;
    audioManager.ensureContext();
    if (settings.rollMethod === 'quick') {
      performRoll(null, {
        rollId: generateId('roll'),
        holdDurationMs: 0,
        power: fairRandomInt(25, 85),
        timestamp: Date.now(),
        method: 'quick'
      });
      return;
    }
    if (activePointerId !== null || powerMeter.active) return;
    e.preventDefault();
    activePointerId = e.pointerId;
    try { rollBtn.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    audioManager.playSfx('charge_start');
    renderDiceFace(diceBox, engine.state.lastDice || 1, { charging: true });
    powerMeter.start();
    syncUI();
  });

  rollBtn.addEventListener('pointerup', (e) => {
    if (activePointerId !== e.pointerId || !powerMeter.active) return;
    e.preventDefault();
    try { rollBtn.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    powerMeter.release(false);
  });

  rollBtn.addEventListener('pointercancel', (e) => {
    if (activePointerId !== e.pointerId) return;
    powerMeter.cancel();
  });

  rollBtn.addEventListener('lostpointercapture', () => {
    if (powerMeter.active) powerMeter.cancel();
  });

  // Keyboard Space / Enter support (no auto-repeat)
  const onKeyDown = (e) => {
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
    if (e.repeat) { e.preventDefault(); return; }
    if (!canHumanInteract()) return;
    e.preventDefault();
    audioManager.ensureContext();
    if (settings.rollMethod === 'quick') {
      performRoll(null, {
        rollId: generateId('roll'),
        holdDurationMs: 0,
        power: fairRandomInt(25, 85),
        timestamp: Date.now(),
        method: 'quick'
      });
      return;
    }
    if (!powerMeter.active) {
      keyCharging = true;
      audioManager.playSfx('charge_start');
      renderDiceFace(diceBox, engine.state.lastDice || 1, { charging: true });
      powerMeter.start();
      syncUI();
    }
  };

  const onKeyUp = (e) => {
    if ((e.code === 'Space' || e.code === 'Enter') && keyCharging && powerMeter.active) {
      e.preventDefault();
      powerMeter.release(false);
    }
  };

  const onBlur = () => {
    if (powerMeter.active) powerMeter.cancel();
  };

  const onVisChange = () => {
    if (document.hidden) {
      if (powerMeter.active) powerMeter.cancel();
      saveActiveGame(engine.state);
    }
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVisChange);

  // Pause Menu & Safe Exit
  function openPauseModal() {
    if (powerMeter.active) powerMeter.cancel();
    paused = true;
    clearTimeout(botTimer);
    syncUI();

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.innerHTML = `
      <div class="modal-box" style="text-align:center;">
        <h2 style="margin-bottom:14px;">⏸️ Permainan Dijeda</h2>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <button class="btn btn--primary" id="pm-resume">▶️ Lanjutkan Permainan</button>
          <button class="btn btn--secondary" id="pm-save">💾 Simpan Permainan</button>
          <button class="btn btn--secondary" id="pm-restart">🔄 Mulai Ulang Permainan</button>
          <button class="btn btn--secondary" id="pm-menu">🏠 Kembali ke Menu Utama</button>
          <button class="btn btn--danger" id="pm-exit">${ICONS.power} Keluar Aplikasi</button>
        </div>
      </div>
    `;

    const close = () => {
      backdrop.remove();
      paused = false;
      lastTick = Date.now();
      syncUI();
      scheduleBotIfNeeded();
    };

    backdrop.querySelector('#pm-resume').addEventListener('click', close);
    backdrop.querySelector('#pm-save').addEventListener('click', async () => {
      await saveActiveGame(engine.state);
      notificationManager.show('PERMAINAN BERHASIL DISIMPAN.', 'success', 2000);
    });
    backdrop.querySelector('#pm-restart').addEventListener('click', async () => {
      backdrop.remove();
      const fresh = createGameState({
        config: engine.state.config,
        playersConfig: engine.state.players.map(p => ({
          id: p.id, name: p.name, isBot: p.isBot, characterId: p.characterId, color: p.color
        })),
        tournamentId: engine.state.tournamentId
      });
      ctx.activeState = fresh;
      await saveActiveGame(fresh);
      ctx.router.navigate('game');
    });
    backdrop.querySelector('#pm-menu').addEventListener('click', async () => {
      await saveActiveGame(engine.state);
      backdrop.remove();
      notificationManager.show('PERMAINAN BERHASIL DISIMPAN.', 'success', 1800);
      ctx.router.navigate('home');
    });
    backdrop.querySelector('#pm-exit').addEventListener('click', () => {
      backdrop.remove();
      openExitConfirmModal();
    });

    root.appendChild(backdrop);
  }

  function openExitConfirmModal() {
    const isTrn = Boolean(ctx.activeTournament && !ctx.activeTournament.completed);
    let msg = 'Permainan kamu belum selesai. Progres akan disimpan agar dapat dilanjutkan kembali nanti.';
    if (isTrn) {
      msg = 'Kamu masih memiliki turnamen yang belum selesai. Progres ronde dan klasemen akan disimpan.';
    } else if (isWebRTC) {
      msg = isClient
        ? 'Kamu akan terputus dari ruangan permainan.'
        : 'Kamu adalah host permainan. Keluar dari aplikasi dapat menghentikan permainan pemain lain.';
    }

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.innerHTML = `
      <div class="modal-box">
        <h2 style="margin-bottom:10px;">KELUAR DARI PERMAINAN?</h2>
        <p style="color:#475569;line-height:1.6;margin-bottom:18px;">${msg}</p>
        <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">
          <button class="btn btn--secondary" id="ex-cancel">${isTrn ? 'Lanjutkan Turnamen' : 'Lanjut Bermain'}</button>
          <button class="btn btn--danger" id="ex-confirm">💾 Simpan & Keluar</button>
        </div>
      </div>
    `;

    backdrop.querySelector('#ex-cancel').addEventListener('click', () => {
      backdrop.remove();
      paused = false;
      syncUI();
      scheduleBotIfNeeded();
    });

    backdrop.querySelector('#ex-confirm').addEventListener('click', async () => {
      try {
        await saveActiveGame(engine.state);
        if (ctx.activeTournament) await saveActiveTournament(ctx.activeTournament);
        backdrop.remove();
        if (isWebRTC) webrtcManager.close();
        ctx.lastExitSaved = true;
        try { window.close(); } catch { /* ignore */ }
        ctx.router.navigate('exit');
      } catch {
        notificationManager.show('Gagal menyimpan progres. Silakan coba lagi.', 'danger');
      }
    });

    root.appendChild(backdrop);
  }

  root.querySelector('#btn-pause').addEventListener('click', openPauseModal);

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

  if (isWebRTC) {
    root.querySelectorAll('.btn-qc').forEach(btn => {
      btn.addEventListener('click', () => {
        const chk = chatLimiter.canSend();
        if (!chk.ok) {
          notificationManager.show(chk.reason, 'warn', 1800);
          return;
        }
        const myId = webrtcManager.localPlayerId || 'p_1';
        const me = engine.state.players.find(p => p.id === myId);
        const senderName = me?.name || (isSpectator ? 'Penonton' : 'Pemain');
        const preset = getQuickChatById(btn.dataset.qc);
        webrtcManager.send(MP_MSG.QUICK_CHAT, { presetId: btn.dataset.qc, senderName });
        if (preset) notificationManager.show(`💬 ${senderName}: ${preset.text}`, 'info', 2200, { priority: 4 });
      });
    });

    root.querySelector('#btn-qc-mute')?.addEventListener('click', (e) => {
      chatLimiter.muted = !chatLimiter.muted;
      e.target.textContent = chatLimiter.muted ? '🔔 Aktifkan' : '🔕 Bisukan';
    });

    webrtcManager.setHandlers({
      onMessage: async (msg) => {
        if (msg.type === MP_MSG.ROLL_REQUEST && !isClient && !isSpectator) {
          performRoll(msg.payload?.playerId, msg.payload?.rollMeta || null);
        } else if (msg.type === MP_MSG.POWERUP_REQUEST && !isClient && !isSpectator) {
          handleUsePowerUp(msg.payload?.powerUpId);
        } else if (msg.type === MP_MSG.QUICK_CHAT) {
          const preset = getQuickChatById(msg.payload?.presetId);
          if (preset && !chatLimiter.muted) {
            notificationManager.show(`💬 ${msg.payload?.senderName || 'Pemain'}: ${preset.text}`, 'info', 2600, { priority: 4 });
          }
          if (!isClient && !isSpectator) {
            webrtcManager.broadcast(MP_MSG.QUICK_CHAT, msg.payload);
          }
        } else if (msg.type === MP_MSG.STATE_SYNC && (isClient || isSpectator)) {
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
        notificationManager.show(detail || `Status koneksi: ${st}`, st === 'connected' ? 'success' : 'warn', 2600, { priority: 2 });
      }
    });
  }

  syncUI();
  announceCurrentTurn(false).then(() => scheduleBotIfNeeded());

  return () => {
    destroyed = true;
    powerMeter.cancel();
    clearTimeout(botTimer);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    document.removeEventListener('visibilitychange', onVisChange);
    audioManager.stopMusic();
  };
}
