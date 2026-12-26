(function (global) {
  'use strict';

  function initApp() {
    const canvas = document.getElementById('gameCanvas');
    const canvasFrame = document.getElementById('canvasFrame');
    const ui = new global.CosmicUI();
    const pwa = new global.CosmicPWA(ui);

    const game = new global.CosmicGame.PinballGame(canvas, {
      onHud: (data) => ui.updateHud(data),
      onToast: (msg) => ui.showToast(msg),
      onAchievement: (id) => ui.unlockAchievement(id),
      onPause: () => showPauseModal(),
      onGameOver: (score, rank) => {
        ui.clearResumable();
        ui.showGameOver(score, rank, () => {
          ui.showMenu(false);
          game.startNewGame();
        }, () => {
          ui.showMenu(true);
        });
      }
    });

    function applySettings(s) {
      game.difficulty = s.difficulty;
      game.fxEnabled = s.fxEnabled;
      global.CosmicAudio.setSettings({
        musicVolume: s.musicVolume,
        sfxVolume: s.sfxVolume,
        muted: s.muted,
        vibration: s.vibration
      });
    }

    ui.saveSettings();
    applySettings(ui.settings);
    pwa.init(() => game.state === 'playing');

    // Responsive Canvas sizing preserving 540x960 aspect ratio
    function resizeCanvas() {
      const rect = canvasFrame.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const aspect = global.CosmicTable.WIDTH / global.CosmicTable.HEIGHT;
      let w = rect.width;
      let h = w / aspect;
      if (h > rect.height) {
        h = rect.height;
        w = h * aspect;
      }
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      game.dprCap = dpr;
      canvas.style.width = Math.floor(w) + 'px';
      canvas.style.height = Math.floor(h) + 'px';
      canvas.width = Math.round(global.CosmicTable.WIDTH * dpr);
      canvas.height = Math.round(global.CosmicTable.HEIGHT * dpr);
    }

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(resizeCanvas).observe(canvasFrame);
    }
    global.addEventListener('resize', resizeCanvas);
    global.addEventListener('orientationchange', () => {
      game.clearInputs();
      global.setTimeout(resizeCanvas, 120);
    });
    resizeCanvas();

    function showPauseModal() {
      ui.saveResumable(game.serialize());
      ui.openModal(ui.t('paused'), `<p style="color:#92a6cc;">${ui.t('activeMission')}: <strong>${game.missions.activeMission ? game.missions.activeMission.name : 'Standby'}</strong></p>`, [
        { label: ui.t('resume'), cls: 'btn-primary', onClick: () => { ui.closeModal(); game.resume(); } },
        {
          label: ui.t('restart'),
          cls: 'btn-secondary',
          onClick: () => {
            ui.openModal(ui.t('restart'), `<p>${ui.t('confirmRestart')}</p>`, [
              { label: ui.t('restart'), cls: 'btn-accent', onClick: () => { ui.closeModal(); game.startNewGame(); } },
              { label: ui.t('close'), cls: 'btn-ghost', onClick: () => showPauseModal() }
            ]);
          }
        },
        { label: ui.t('settings'), cls: 'btn-ghost', onClick: () => ui.showSettings((s) => { applySettings(s); showPauseModal(); }) },
        { label: ui.t('mainMenu'), cls: 'btn-ghost', onClick: () => { ui.closeModal(); game.state = 'menu'; global.CosmicAudio.stopMusic(); ui.showMenu(true); } }
      ]);
    }

    function toggleMute() {
      ui.settings.muted = !ui.settings.muted;
      ui.saveSettings();
      applySettings(ui.settings);
    }

    function toggleFullscreen() {
      const doc = document;
      if (!doc.fullscreenElement && doc.documentElement.requestFullscreen) {
        doc.documentElement.requestFullscreen().catch(() => {});
      } else if (doc.fullscreenElement && doc.exitFullscreen) {
        doc.exitFullscreen().catch(() => {});
      }
    }

    // Menu buttons
    document.getElementById('btnNewGame').addEventListener('click', () => {
      ui.showMenu(false);
      game.startNewGame();
    });
    document.getElementById('btnContinue').addEventListener('click', () => {
      const saved = ui.loadResumable();
      if (saved && game.deserialize(saved)) {
        ui.showMenu(false);
        game.state = 'playing';
        global.CosmicAudio.unlock();
        global.CosmicAudio.startMusic();
      }
    });
    document.getElementById('btnHowToPlay').addEventListener('click', () => ui.showHowToPlay());
    document.getElementById('btnHighScores').addEventListener('click', () => ui.showHighScores());
    document.getElementById('btnAchievements').addEventListener('click', () => ui.showAchievements());
    document.getElementById('btnSettings').addEventListener('click', () => ui.showSettings(applySettings));
    document.getElementById('btnCredits').addEventListener('click', () => ui.showCredits());
    document.getElementById('btnModalClose').addEventListener('click', () => {
      ui.closeModal();
      if (game.state === 'paused') game.resume();
    });

    // HUD & Side Deck buttons
    ['btnPauseTop', 'btnPauseSide'].forEach((id) => {
      document.getElementById(id).addEventListener('click', () => {
        if (game.state === 'playing') game.pause();
        else if (game.state === 'paused') { ui.closeModal(); game.resume(); }
      });
    });
    ['btnMuteTop', 'btnMuteSide'].forEach((id) => {
      document.getElementById(id).addEventListener('click', toggleMute);
    });
    ['btnFullscreenTop', 'btnFullscreenSide'].forEach((id) => {
      document.getElementById(id).addEventListener('click', toggleFullscreen);
    });
    document.getElementById('btnMenuSide').addEventListener('click', () => {
      if (game.state === 'playing') ui.saveResumable(game.serialize());
      game.state = 'menu';
      global.CosmicAudio.stopMusic();
      ui.showMenu(true);
    });

    // Desktop keyboard controls
    global.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      const code = e.code;
      if (code === 'KeyZ' || code === 'ArrowLeft') { e.preventDefault(); game.setFlipper('left', true); }
      else if (code === 'Slash' || code === 'ArrowRight') { e.preventDefault(); game.setFlipper('right', true); }
      else if (code === 'Space') { e.preventDefault(); if (!e.repeat) game.setPlunger(true); }
      else if (code === 'KeyX' && !e.repeat) { e.preventDefault(); game.nudge(-1); }
      else if (code === 'KeyC' && !e.repeat) { e.preventDefault(); game.nudge(1); }
      else if ((code === 'KeyP' || code === 'Escape') && !e.repeat) {
        e.preventDefault();
        if (game.state === 'playing') game.pause();
        else if (game.state === 'paused') { ui.closeModal(); game.resume(); }
      } else if (code === 'KeyM' && !e.repeat) { toggleMute(); }
      else if (code === 'KeyF' && !e.repeat) { toggleFullscreen(); }
    });

    global.addEventListener('keyup', (e) => {
      const code = e.code;
      if (code === 'KeyZ' || code === 'ArrowLeft') game.setFlipper('left', false);
      else if (code === 'Slash' || code === 'ArrowRight') game.setFlipper('right', false);
      else if (code === 'Space') game.setPlunger(false);
    });

    // Simultaneous Multitouch via Pointer Events
    function bindHoldControl(el, onDown, onUp) {
      const activePointers = new Set();
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        global.CosmicAudio.unlock();
        if (el.setPointerCapture) { try { el.setPointerCapture(e.pointerId); } catch (err) {} }
        activePointers.add(e.pointerId);
        el.classList.add('active');
        onDown();
      });
      const release = (e) => {
        if (!activePointers.has(e.pointerId)) return;
        activePointers.delete(e.pointerId);
        if (activePointers.size === 0) {
          el.classList.remove('active');
          onUp();
        }
      };
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('lostpointercapture', release);
    }

    bindHoldControl(document.getElementById('btnFlipLeft'), () => game.setFlipper('left', true), () => game.setFlipper('left', false));
    bindHoldControl(document.getElementById('btnFlipRight'), () => game.setFlipper('right', true), () => game.setFlipper('right', false));
    bindHoldControl(document.getElementById('zoneLeft'), () => game.setFlipper('left', true), () => game.setFlipper('left', false));
    bindHoldControl(document.getElementById('zoneRight'), () => game.setFlipper('right', true), () => game.setFlipper('right', false));
    bindHoldControl(document.getElementById('btnLaunch'), () => game.setPlunger(true), () => game.setPlunger(false));

    document.getElementById('btnNudgeLeft').addEventListener('pointerdown', (e) => { e.preventDefault(); game.nudge(-1); });
    document.getElementById('btnNudgeRight').addEventListener('pointerdown', (e) => { e.preventDefault(); game.nudge(1); });

    // Prevent context menu within gameplay area only
    document.getElementById('playfieldWrap').addEventListener('contextmenu', (e) => e.preventDefault());
    document.getElementById('touchControls').addEventListener('contextmenu', (e) => e.preventDefault());

    // Safe pause & input cleanup on focus loss / background
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && game.state === 'playing') {
        game.pause();
      }
    });
    global.addEventListener('blur', () => {
      game.clearInputs();
    });

    ui.updateContinueVisibility();
    game.startLoop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})(window);
