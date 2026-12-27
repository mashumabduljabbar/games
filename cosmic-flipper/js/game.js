(function (global) {
  'use strict';

  const fmtNum = (n) => Math.floor(Number(n) || 0).toLocaleString('id-ID');

  const DIFFICULTY = {
    easy: { gravity: 780, nudgeLimit: 4 },
    normal: { gravity: 920, nudgeLimit: 3 },
    hard: { gravity: 1080, nudgeLimit: 2 }
  };

  const REWARDS = {
    extraBallScores: [500000, 2000000],
    extraBallMissions: 3,
    ballSaverBaseSec: 15,
    ballSaverExtendedSec: 30,
    multiballLockTargets: ['tl1', 'tl2', 'tl3'],
    multiballBalls: 3,
    jackpotScore: 100000,
    superJackpotScore: 500000,
    superJackpotThreshold: 3,
    skillShotScore: 25000,
    skillShotWindowSec: 3.8,
    comboWindowSec: 5.0
  };

  const MULTIPLIERS = [1, 2, 3, 5, 10];

  class PinballGame {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks || {};
      this.table = global.CosmicTable.createTable();
      this.missions = new global.CosmicMissions.MissionManager();

      this.difficulty = 'normal';
      this.fxEnabled = true;
      this.dprCap = Math.min(window.devicePixelRatio || 1, 2);

      this.state = 'MENU'; // MENU | READY | LAUNCHING | PLAYING | PAUSED | BALL_LOST | BONUS_COUNT | GAME_OVER
      this.prevPlayState = 'PLAYING';
      this.rafId = null;
      this.lastTime = 0;
      this.accumulator = 0;
      this.fixedDt = 1 / 60;

      this.particles = [];
      this.popups = [];
      this.exhaustParticles = [];
      this.shakeTime = 0;
      this.shakeX = 0;
      this.shakeY = 0;
      this.specialGlowTimer = 0;
      this.specialGlowColor = '#38e8ff';
      this.staticLayer = null;

      this.buildStaticLayer();
      this.resetGameState();
    }

    buildStaticLayer() {
      const t = this.table;
      const off = document.createElement('canvas');
      off.width = t.width;
      off.height = t.height;
      const ctx = off.getContext('2d');
      if (!ctx) return;

      // Deep space background
      const bg = ctx.createLinearGradient(0, 0, 0, t.height);
      bg.addColorStop(0, '#05081a');
      bg.addColorStop(0.45, '#0b1436');
      bg.addColorStop(0.85, '#09102b');
      bg.addColorStop(1, '#040713');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, t.width, t.height);

      // Nebula clouds
      const neb1 = ctx.createRadialGradient(135, 255, 15, 135, 255, 175);
      neb1.addColorStop(0, 'rgba(179, 92, 255, 0.24)');
      neb1.addColorStop(0.55, 'rgba(56, 232, 255, 0.08)');
      neb1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = neb1;
      ctx.fillRect(0, 70, 340, 380);

      const neb2 = ctx.createRadialGradient(355, 565, 20, 355, 565, 185);
      neb2.addColorStop(0, 'rgba(56, 232, 255, 0.18)');
      neb2.addColorStop(0.5, 'rgba(255, 138, 42, 0.08)');
      neb2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = neb2;
      ctx.fillRect(150, 360, 350, 390);

      // Distant Spiral Galaxy
      ctx.save();
      ctx.translate(155, 225);
      ctx.rotate(-0.45);
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i === 0 ? 'rgba(179,92,255,0.22)' : 'rgba(56,232,255,0.14)';
        ctx.lineWidth = 3 - i;
        ctx.beginPath();
        ctx.ellipse(0, 0, 52 + i * 16, 18 + i * 6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Ringed Planet (decorative upper-right)
      ctx.save();
      ctx.translate(362, 238);
      const pGrad = ctx.createRadialGradient(-10, -10, 4, 0, 0, 30);
      pGrad.addColorStop(0, '#ffd49e');
      pGrad.addColorStop(0.55, '#c95e2d');
      pGrad.addColorStop(1, '#2c1238');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 198, 130, 0.45)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 2, 48, 12, -0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Moon & Asteroids (decorative only)
      ctx.fillStyle = 'rgba(160, 184, 218, 0.28)';
      ctx.beginPath(); ctx.arc(112, 495, 14, 0, Math.PI * 2); ctx.fill();
      const asteroids = [[132, 345, 7], [348, 448, 9], [168, 608, 6], [330, 615, 8], [212, 470, 5]];
      ctx.fillStyle = 'rgba(128, 144, 178, 0.35)';
      for (let i = 0; i < asteroids.length; i++) {
        const [ax, ay, ar] = asteroids[i];
        ctx.beginPath();
        ctx.moveTo(ax + ar, ay);
        ctx.lineTo(ax + ar * 0.4, ay + ar * 0.9);
        ctx.lineTo(ax - ar * 0.8, ay + ar * 0.6);
        ctx.lineTo(ax - ar, ay - ar * 0.4);
        ctx.lineTo(ax - ar * 0.2, ay - ar);
        ctx.closePath();
        ctx.fill();
      }

      // Orbital Paths
      ctx.strokeStyle = 'rgba(56, 232, 255, 0.1)';
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(248, 495, 172, 230, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(248, 495, 118, 155, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      // Space Station & Satellite (decorative silhouettes)
      ctx.save();
      ctx.translate(248, 488);
      ctx.strokeStyle = 'rgba(56, 232, 255, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-38, -5, 76, 10);
      ctx.fillStyle = 'rgba(56, 232, 255, 0.14)';
      ctx.fillRect(-52, -16, 14, 32);
      ctx.fillRect(38, -16, 14, 32);
      ctx.restore();

      // Prominent Semi-3D Rocket Illustration integrated into lower-center playfield
      ctx.save();
      ctx.translate(248, 595);
      // Rocket shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.beginPath();
      ctx.ellipse(6, 12, 34, 72, 0, 0, Math.PI * 2);
      ctx.fill();
      // Left & right fins
      ctx.fillStyle = '#c83b4a';
      ctx.beginPath(); ctx.moveTo(-22, 28); ctx.lineTo(-42, 62); ctx.lineTo(-16, 56); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(22, 28); ctx.lineTo(42, 62); ctx.lineTo(16, 56); ctx.closePath(); ctx.fill();
      // Rocket fuselage (semi-3D metallic gradient)
      const rGrad = ctx.createLinearGradient(-24, 0, 24, 0);
      rGrad.addColorStop(0, '#4d658d');
      rGrad.addColorStop(0.35, '#e8f4ff');
      rGrad.addColorStop(0.65, '#9bb6d9');
      rGrad.addColorStop(1, '#2a3c63');
      ctx.fillStyle = rGrad;
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.quadraticCurveTo(26, -24, 22, 50);
      ctx.lineTo(-22, 50);
      ctx.quadraticCurveTo(-26, -24, 0, -68);
      ctx.closePath();
      ctx.fill();
      // Nose cone highlight
      ctx.fillStyle = '#ff6b2b';
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.quadraticCurveTo(14, -46, 15, -34);
      ctx.lineTo(-15, -34);
      ctx.quadraticCurveTo(-14, -46, 0, -68);
      ctx.closePath();
      ctx.fill();
      // Cockpit porthole
      const portGrad = ctx.createRadialGradient(-3, -12, 2, 0, -10, 12);
      portGrad.addColorStop(0, '#9bf5ff');
      portGrad.addColorStop(0.6, '#1c88c4');
      portGrad.addColorStop(1, '#0c274d');
      ctx.fillStyle = portGrad;
      ctx.beginPath(); ctx.arc(0, -10, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d6eaff'; ctx.lineWidth = 2.5; ctx.stroke();
      // Thruster nozzle
      ctx.fillStyle = '#334059';
      ctx.fillRect(-13, 50, 26, 10);
      ctx.restore();

      // Spaceship Control Panel trim near bottom
      ctx.fillStyle = 'rgba(12, 24, 56, 0.72)';
      ctx.fillRect(156, 892, 184, 24);
      ctx.strokeStyle = 'rgba(56, 232, 255, 0.32)';
      ctx.strokeRect(156, 892, 184, 24);
      ctx.fillStyle = 'rgba(56, 232, 255, 0.75)';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('COSMIC FLIPPER • MK-IV', 248, 907);

      // Launchpad rails visual accent in plunger lane
      ctx.fillStyle = 'rgba(255, 138, 42, 0.14)';
      ctx.fillRect(474, 790, 38, 132);
      ctx.strokeStyle = 'rgba(255, 138, 42, 0.45)';
      ctx.lineWidth = 1.5;
      for (let y = 805; y <= 910; y += 16) {
        ctx.beginPath(); ctx.moveTo(476, y); ctx.lineTo(510, y); ctx.stroke();
      }

      // Target labels
      ctx.fillStyle = 'rgba(146, 166, 204, 0.65)';
      ctx.font = 'bold 9px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText('KUNCI', 28, 434);
      ctx.textAlign = 'right';
      ctx.fillText('REAKTOR', 466, 414);

      this.staticLayer = off;
    }

    resetGameState() {
      this.table = global.CosmicTable.createTable();
      this.missions.reset();
      this.sessionId = 'cf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
      this.playTimeSec = 0;

      this.score = 0;
      this.ballsLeft = 3; // Remaining ball opportunities
      this.totalBallsStarted = 1;
      this.multIndex = 0;
      this.multiplier = 1;
      this.ballBonus = 0;
      this.comboCount = 0;
      this.maxCombo = 0;
      this.comboTimer = 0;

      // Reward tracking
      this.milestonesHit = {};
      this.lockTargetsHit = {};
      this.multiballReady = false;
      this.multiballActive = false;
      this.multiballJackpots = 0;
      this.jackpotCount = 0;
      this.extraBallsEarned = 0;
      this.skillShotTimer = 0;
      this.skillShotAvailable = false;

      this.plungerCharging = false;
      this.plungerPower = 0;
      this.ballSaverTimer = 0;
      this.nudgeWarnings = 0;
      this.nudgeDecayTimer = 0;
      this.tilted = false;
      this.bonusTransitionTimer = 0;
      this.gameOverEmitted = false;
      this.drainLock = false;

      this.balls = [];
      this.particles = [];
      this.popups = [];
      this.exhaustParticles = [];
      this.statusTicker = 'SIAP MELUNCUR';
      this.spawnBallInPlunger();
      this.emitHud();
    }

    spawnBallInPlunger() {
      const b = global.CosmicPhysics.createBall(493, 886, 0, 0);
      b.inPlunger = true;
      this.balls.push(b);
      this.tilted = false;
      this.nudgeWarnings = 0;
      this.drainLock = false;
    }

    startNewGame() {
      this.resetGameState();
      this.state = 'READY';
      global.CosmicAudio.unlock();
      global.CosmicAudio.startMusic();
      this.notify('ready', 'SIAP MELUNCUR', 'BOLA 1 DARI 3 • Tahan Spasi / Luncur', 2, 2600, '#38e8ff');
      this.emitHud();
      this.requestSave();
    }

    pause() {
      if (this.state !== 'PLAYING' && this.state !== 'READY' && this.state !== 'LAUNCHING') return;
      this.prevPlayState = this.state;
      this.state = 'PAUSED';
      this.clearInputs();
      global.CosmicAudio.suspend();
      this.requestSave();
      if (this.cb.onPause) this.cb.onPause();
    }

    resume() {
      if (this.state !== 'PAUSED') return;
      this.state = this.prevPlayState || 'PLAYING';
      this.lastTime = performance.now();
      global.CosmicAudio.resume();
    }

    clearInputs() {
      this.table.flippers[0].pressed = false;
      this.table.flippers[1].pressed = false;
      this.plungerCharging = false;
      this.plungerPower = 0;
    }

    setFlipper(side, pressed) {
      if (this.state !== 'PLAYING' && this.state !== 'READY' && this.state !== 'LAUNCHING') return;
      const idx = side === 'left' ? 0 : 1;
      const f = this.table.flippers[idx];
      if (pressed && !f.pressed && !this.tilted) {
        global.CosmicAudio.play('flipper');
      }
      f.pressed = !!pressed;
    }

    setPlunger(charging) {
      if (this.state !== 'READY' && this.state !== 'LAUNCHING' && this.state !== 'PLAYING') return;
      if (charging) {
        this.plungerCharging = true;
        if (this.state === 'READY') this.state = 'LAUNCHING';
      } else if (this.plungerCharging) {
        this.plungerCharging = false;
        this.releasePlunger();
      }
    }

    releasePlunger() {
      const power = Math.max(0.3, this.plungerPower);
      let launched = false;
      for (let i = 0; i < this.balls.length; i++) {
        const b = this.balls[i];
        if (b.inPlunger && b.y > 760) {
          b.vy = -(980 + power * 620);
          b.vx = -25 - Math.random() * 25;
          b.inPlunger = false;
          launched = true;
        }
      }
      if (launched) {
        this.state = 'PLAYING';
        global.CosmicAudio.play('launch', power);
        this.spawnRocketExhaust(493, 912, 22);
        this.ballSaverTimer = Math.max(this.ballSaverTimer, REWARDS.ballSaverBaseSec);
        this.skillShotAvailable = true;
        this.skillShotTimer = REWARDS.skillShotWindowSec;
        this.statusTicker = 'PELINDUNG BOLA AKTIF';
        this.notify('saver', 'PELINDUNG BOLA AKTIF', '15 detik perlindungan aktif', 2, 2200, '#3df59e');
        this.unlockAchievement('first_launch');
        this.requestSave();
      } else if (this.state === 'LAUNCHING') {
        this.state = 'READY';
      }
      this.plungerPower = 0;
      this.emitHud();
    }

    spawnRocketExhaust(x, y, count) {
      if (!this.fxEnabled) return;
      const n = Math.min(count || 16, 26);
      for (let i = 0; i < n; i++) {
        const isSmoke = i % 3 === 0;
        this.exhaustParticles.push({
          x: x + (Math.random() - 0.5) * 18,
          y: y + Math.random() * 8,
          vx: (Math.random() - 0.5) * (isSmoke ? 55 : 90),
          vy: 70 + Math.random() * 170,
          r: isSmoke ? (4 + Math.random() * 4) : (2 + Math.random() * 3),
          color: isSmoke ? 'rgba(180,200,230,0.55)' : (i % 2 === 0 ? '#ff8a2a' : '#ffe066'),
          life: 0.4 + Math.random() * 0.35,
          maxLife: 0.75
        });
      }
    }

    nudge(dir) {
      if ((this.state !== 'PLAYING' && this.state !== 'READY') || this.tilted) return;
      const limit = DIFFICULTY[this.difficulty].nudgeLimit;
      this.nudgeWarnings += 1;
      this.nudgeDecayTimer = 4.5;
      this.shakeTime = 0.18;
      this.shakeX = dir * 7;
      this.shakeY = -4;

      if (this.nudgeWarnings > limit) {
        this.tilted = true;
        this.table.flippers[0].pressed = false;
        this.table.flippers[1].pressed = false;
        global.CosmicAudio.play('tilt');
        this.notify('tilt', 'PERINGATAN GUNCANGAN', 'TILT! Flipper terkunci hingga bola berikutnya', 5, 3200, '#ff4769');
        this.statusTicker = 'TILT!';
        return;
      }

      global.CosmicAudio.play('nudge');
      for (let i = 0; i < this.balls.length; i++) {
        const b = this.balls[i];
        if (!b.inPlunger) {
          b.vx += dir * 135;
          b.vy -= 55;
        }
      }
      this.notify(
        'nudge',
        'PERINGATAN GUNCANGAN',
        this.nudgeWarnings === limit ? 'Batas terakhir sebelum TILT!' : ('Guncangan ' + this.nudgeWarnings + '/' + limit),
        3, 2000, '#ff8a2a'
      );
    }

    awardExtraBall(milestoneKey, reason) {
      if (this.milestonesHit[milestoneKey]) return;
      this.milestonesHit[milestoneKey] = true;
      this.ballsLeft += 1;
      this.extraBallsEarned += 1;
      global.CosmicAudio.play('extraBall');
      this.triggerSpecialGlow('#3df59e', 1.4);
      this.notify('extraBall', 'BOLA TAMBAHAN!', reason + ' • Sisa bola: ' + this.ballsLeft, 5, 3200, '#3df59e');
      this.requestSave();
    }

    activateMultiball() {
      this.multiballReady = false;
      this.multiballActive = true;
      this.multiballJackpots = 0;
      this.lockTargetsHit = {};
      const needed = Math.max(0, REWARDS.multiballBalls - this.balls.length);
      for (let i = 0; i < needed; i++) {
        const b = global.CosmicPhysics.createBall(210 + i * 65, 225, (i % 2 === 0 ? -210 : 210), -140);
        b.inPlunger = false;
        this.balls.push(b);
      }
      this.ballSaverTimer = Math.max(this.ballSaverTimer, 12);
      global.CosmicAudio.play('multiball');
      this.triggerSpecialGlow('#b35cff', 1.8);
      this.notify('multiball', 'MULTI BOLA!', '3 bola aktif! Tembak Ramp/Warp untuk JACKPOT 100.000', 5, 3500, '#b35cff');
      this.unlockAchievement('multiball_master');
      this.requestSave();
    }

    triggerJackpot(x, y) {
      this.multiballJackpots += 1;
      this.jackpotCount += 1;
      this.unlockAchievement('jackpot_hit');
      if (this.multiballJackpots >= REWARDS.superJackpotThreshold) {
        this.multiballJackpots = 0;
        const pts = REWARDS.superJackpotScore;
        this.score += pts;
        global.CosmicAudio.play('superJackpot');
        this.triggerSpecialGlow('#ff8a2a', 2.0);
        this.spawnParticles(x, y, '#ff8a2a', 22);
        this.addPopup(x, y, '+' + fmtNum(pts), '#ff8a2a');
        this.notify('superJackpot', 'SUPER JACKPOT!', '+' + fmtNum(pts) + ' poin! (3x Jackpot Multi Bola)', 5, 3600, '#ff8a2a');
      } else {
        const pts = REWARDS.jackpotScore;
        this.score += pts;
        global.CosmicAudio.play('jackpot');
        this.triggerSpecialGlow('#38e8ff', 1.4);
        this.spawnParticles(x, y, '#38e8ff', 16);
        this.addPopup(x, y, '+' + fmtNum(pts), '#38e8ff');
        this.notify('jackpot', 'JACKPOT!', '+' + fmtNum(pts) + ' • (' + this.multiballJackpots + '/3 menuju Super Jackpot)', 5, 3000, '#38e8ff');
      }
      this.checkScoreMilestones();
      this.requestSave();
    }

    triggerSpecialGlow(color, sec) {
      this.specialGlowColor = color || '#38e8ff';
      this.specialGlowTimer = Math.max(this.specialGlowTimer, sec || 1.2);
    }

    addPopup(x, y, text, color) {
      if (!this.fxEnabled) return;
      this.popups.push({ x, y, text, color: color || '#38e8ff', life: 0.95, maxLife: 0.95 });
    }

    addScore(points, x, y, color, countCombo) {
      if (this.tilted) return;
      let total = Math.round(points * this.multiplier);
      if (countCombo) {
        this.comboCount += 1;
        this.comboTimer = REWARDS.comboWindowSec;
        if (this.comboCount > this.maxCombo) this.maxCombo = this.comboCount;
        if (this.comboCount >= 3) {
          total = Math.round(total * (1 + Math.min(1.5, this.comboCount * 0.15)));
          global.CosmicAudio.play('combo');
          this.notify('combo', 'KOMBO ' + this.comboCount + 'x!', 'Bonus beruntun aktif (5 detik)', 2, 2000, '#38e8ff');
        }
        if (this.comboCount >= 5) this.unlockAchievement('combo_5');
      }
      this.score += total;
      this.ballBonus += Math.round(points * 0.15);

      if (x != null && y != null) {
        this.addPopup(x, y, '+' + fmtNum(total), color);
      }

      this.checkScoreMilestones();
    }

    checkScoreMilestones() {
      for (let i = 0; i < REWARDS.extraBallScores.length; i++) {
        const target = REWARDS.extraBallScores[i];
        const key = 'score_' + target;
        if (this.score >= target && !this.milestonesHit[key]) {
          this.awardExtraBall(key, 'Target skor ' + fmtNum(target) + ' tercapai');
        }
      }
      if (this.score >= 250000) this.unlockAchievement('score_250k');
      const promoted = this.missions.checkPromotion(this.score);
      if (promoted) this.onPromotion(promoted);
    }

    triggerMissionEvent(type, amount) {
      if (this.tilted) return;
      const res = this.missions.onEvent(type, amount, this.score);
      if (res.started) {
        global.CosmicAudio.play('missionStart');
        this.triggerSpecialGlow('#38e8ff', 1.2);
        this.notify('missionStart', 'MISI DIMULAI', res.started.name + ' • ' + res.started.desc, 4, 3200, '#38e8ff');
        this.statusTicker = res.started.name;
      }
      if (res.completed) {
        const m = res.completed;
        this.addScore(m.reward, 270, 420, '#3df59e', false);
        global.CosmicAudio.play('missionComplete');
        this.triggerSpecialGlow('#3df59e', 1.6);
        this.notify('missionComplete', 'MISI SELESAI', m.name + ' • +' + fmtNum(m.reward), 5, 3400, '#3df59e');
        this.unlockAchievement('mission_1');
        if (this.missions.completedCount >= 8) this.unlockAchievement('legend_rank');
        if (res.distinctCompleted >= REWARDS.extraBallMissions) {
          this.awardExtraBall('missions_3', '3 misi berbeda selesai');
        }
        this.applyMissionEffect(m.effect);
        this.requestSave();
      }
      if (res.promoted) this.onPromotion(res.promoted);
      if (res.progressChanged) this.emitHud();
    }

    applyMissionEffect(effect) {
      if (effect === 'ballSaver') {
        this.ballSaverTimer = Math.max(this.ballSaverTimer, REWARDS.ballSaverExtendedSec);
        this.notify('saverExt', 'PELINDUNG BOLA AKTIF', 'Hadiah misi: perlindungan diperpanjang 30 detik!', 3, 2800, '#3df59e');
      } else if (effect === 'multiplier') {
        this.advanceMultiplier();
      } else if (effect === 'jackpot') {
        this.triggerJackpot(248, 360);
      }
    }

    advanceMultiplier() {
      if (this.multIndex < MULTIPLIERS.length - 1) {
        this.multIndex += 1;
        this.multiplier = MULTIPLIERS[this.multIndex];
        this.notify('mult', 'PENGGANDA BONUS ' + this.multiplier + 'x!', 'Semua skor & bonus meningkat', 3, 2400, '#ff8a2a');
      }
    }

    onPromotion(rank) {
      global.CosmicAudio.play('promotion');
      this.triggerSpecialGlow('#ff8a2a', 1.6);
      this.notify('promo', 'KENAIKAN PANGKAT!', 'Pangkat baru: ' + rank.name, 5, 3400, '#ff8a2a');
      if (rank.id === 'rank_4') this.unlockAchievement('rank_captain');
      this.requestSave();
    }

    unlockAchievement(id) {
      if (this.cb.onAchievement) this.cb.onAchievement(id);
    }

    notify(key, title, detail, priority, duration, accent) {
      if (this.cb.onNotify) {
        this.cb.onNotify({ key, title, detail, priority: priority || 2, duration: duration || 2600, accent: accent || '#38e8ff' });
      }
    }

    requestSave() {
      if (this.cb.onSaveRequest && this.state !== 'GAME_OVER' && this.state !== 'MENU') {
        this.cb.onSaveRequest(this.serialize());
      }
    }

    spawnParticles(x, y, color, count) {
      if (!this.fxEnabled) return;
      const n = Math.min(count || 10, 18);
      if (this.particles.length > 90) this.particles.splice(0, n);
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 220;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 1.5 + Math.random() * 2.5,
          color: color || '#38e8ff',
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6
        });
      }
    }

    startLoop() {
      if (this.rafId) return;
      this.lastTime = performance.now();
      const tick = (now) => {
        this.rafId = global.requestAnimationFrame(tick);
        const dt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;
        if (this.state === 'PLAYING' || this.state === 'READY' || this.state === 'LAUNCHING' || this.state === 'BONUS_COUNT') {
          this.accumulator += dt;
          while (this.accumulator >= this.fixedDt) {
            this.update(this.fixedDt);
            this.accumulator -= this.fixedDt;
          }
        }
        this.render(now / 1000);
      };
      this.rafId = global.requestAnimationFrame(tick);
    }

    update(dt) {
      const P = global.CosmicPhysics;
      const t = this.table;
      const gravity = DIFFICULTY[this.difficulty].gravity;

      if (this.state === 'PLAYING') this.playTimeSec += dt;

      if (this.state === 'BONUS_COUNT') {
        this.bonusTransitionTimer -= dt;
        if (this.bonusTransitionTimer <= 0) {
          this.finishBallTransition();
        }
        this.emitHud();
        return;
      }

      if (this.plungerCharging) {
        this.plungerPower = Math.min(1, this.plungerPower + dt * 1.15);
      }
      if (this.ballSaverTimer > 0) this.ballSaverTimer = Math.max(0, this.ballSaverTimer - dt);
      if (this.skillShotTimer > 0) {
        this.skillShotTimer -= dt;
        if (this.skillShotTimer <= 0) this.skillShotAvailable = false;
      }
      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.comboCount = 0;
      }
      if (this.nudgeDecayTimer > 0) {
        this.nudgeDecayTimer -= dt;
        if (this.nudgeDecayTimer <= 0 && this.nudgeWarnings > 0) this.nudgeWarnings -= 1;
      }
      if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.specialGlowTimer > 0) this.specialGlowTimer = Math.max(0, this.specialGlowTimer - dt);

      for (let i = 0; i < t.bumpers.length; i++) t.bumpers[i].flash = Math.max(0, t.bumpers[i].flash - dt * 5);
      for (let i = 0; i < t.slingshots.length; i++) t.slingshots[i].flash = Math.max(0, t.slingshots[i].flash - dt * 6);
      for (let i = 0; i < t.rollovers.length; i++) t.rollovers[i].cooldown = Math.max(0, t.rollovers[i].cooldown - dt);
      for (let i = 0; i < t.targets.length; i++) t.targets[i].flash = Math.max(0, t.targets[i].flash - dt * 5);
      t.ramp.cooldown = Math.max(0, t.ramp.cooldown - dt);
      t.ramp.flash = Math.max(0, t.ramp.flash - dt * 4);
      t.kicker.cooldown = Math.max(0, t.kicker.cooldown - dt);
      t.kicker.flash = Math.max(0, t.kicker.flash - dt * 4);
      t.spinner.cooldown = Math.max(0, t.spinner.cooldown - dt);

      // Spinner
      if (Math.abs(t.spinner.speed) > 0.2) {
        t.spinner.angle += t.spinner.speed * dt;
        t.spinner.accum += Math.abs(t.spinner.speed * dt);
        t.spinner.speed *= Math.pow(0.28, dt);
        if (t.spinner.accum >= Math.PI * 2) {
          const rots = Math.floor(t.spinner.accum / (Math.PI * 2));
          t.spinner.accum -= rots * Math.PI * 2;
          this.addScore(100 * rots, t.spinner.x, t.spinner.y, '#38e8ff', false);
          global.CosmicAudio.play('spinner');
          this.triggerMissionEvent('spinner', rots);
        }
      }

      // Physics substeps (6x anti-tunneling)
      const substeps = 6;
      const subDt = dt / substeps;
      for (let s = 0; s < substeps; s++) {
        P.stepFlippers(t.flippers, subDt, this.tilted);

        for (let bi = 0; bi < this.balls.length; bi++) {
          const b = this.balls[bi];
          if (b.kickerHold > 0) {
            b.kickerHold -= subDt;
            b.vx = 0; b.vy = 0;
            if (b.kickerHold <= 0) {
              b.vx = -290 - Math.random() * 140;
              b.vy = -520 - Math.random() * 120;
              global.CosmicAudio.play('launch', 0.8);
              this.spawnParticles(b.x, b.y, '#b35cff', 14);
            }
            continue;
          }

          b.vy += gravity * subDt;
          b.vx += b.spin * 1.4 * subDt;
          b.vx *= (1 - 0.06 * subDt);
          b.vy *= (1 - 0.06 * subDt);
          b.spin *= (1 - 0.9 * subDt);

          b.x += b.vx * subDt;
          b.y += b.vy * subDt;

          for (let wi = 0; wi < t.walls.length; wi++) {
            const hit = P.resolveSegment(b, t.walls[wi], 0.58, 0);
            if (hit && hit.impact > 240) {
              global.CosmicAudio.play('collision', Math.min(1, hit.impact / 900));
            }
          }

          for (let si = 0; si < t.slingshots.length; si++) {
            const sl = t.slingshots[si];
            const activeHit = P.resolveSegment(b, sl.active, 0.85, this.tilted ? 0 : 420);
            if (activeHit && !this.tilted) {
              sl.flash = 1;
              this.addScore(100, activeHit.x, activeHit.y, '#ff8a2a', false);
              global.CosmicAudio.play('slingshot');
              this.spawnParticles(activeHit.x, activeHit.y, '#ff8a2a', 8);
            }
            for (let pi = 0; pi < sl.passive.length; pi++) {
              P.resolveSegment(b, sl.passive[pi], 0.55, 0);
            }
          }

          for (let k = 0; k < t.bumpers.length; k++) {
            const bm = t.bumpers[k];
            const hit = P.resolveCircle(b, bm.x, bm.y, bm.r, 0.9, this.tilted ? 0 : 560);
            if (hit && !this.tilted) {
              bm.flash = 1;
              this.addScore(bm.score, bm.x, bm.y - bm.r, bm.color, true);
              global.CosmicAudio.play('bumper');
              this.spawnParticles(hit.x, hit.y, bm.color, 12);
              this.triggerMissionEvent('bumper', 1);
            }
          }

          for (let ti = 0; ti < t.targets.length; ti++) {
            const tg = t.targets[ti];
            const hit = P.resolveCircle(b, tg.x, tg.y, tg.r, 0.72, 120);
            if (hit && !this.tilted) {
              tg.flash = 1;
              if (!tg.hit) {
                tg.hit = true;
                this.addScore(1000, tg.x, tg.y, '#3df59e', true);
                global.CosmicAudio.play('target');
                this.spawnParticles(tg.x, tg.y, '#3df59e', 10);
                this.triggerMissionEvent('target', 1);
                if (REWARDS.multiballLockTargets.includes(tg.id) && !this.multiballActive) {
                  this.onLockTargetHit(tg.id);
                }
                this.checkTargetBank(tg.bank);
              }
            }
          }

          for (let fi = 0; fi < t.flippers.length; fi++) {
            P.resolveFlipper(b, t.flippers[fi]);
          }

          P.capVelocity(b);
        }

        for (let i = 0; i < this.balls.length; i++) {
          for (let j = i + 1; j < this.balls.length; j++) {
            if (P.resolveBallToBall(this.balls[i], this.balls[j])) {
              global.CosmicAudio.play('collision', 0.7);
            }
          }
        }
      }

      // Sensors & Drain
      for (let bi = this.balls.length - 1; bi >= 0; bi--) {
        const b = this.balls[bi];
        if (b.x < 462) b.inPlunger = false;

        if (this.fxEnabled) {
          b.trail.push({ x: b.x, y: b.y });
          if (b.trail.length > 8) b.trail.shift();
        }

        const spd = Math.hypot(b.vx, b.vy);
        if (!b.inPlunger && spd > 180) {
          global.CosmicAudio.play('rolling', Math.min(1, spd / 900));
        }

        // Rollovers & Skill Shot
        for (let ri = 0; ri < t.rollovers.length; ri++) {
          const ro = t.rollovers[ri];
          if (ro.cooldown <= 0 && Math.hypot(b.x - ro.x, b.y - ro.y) < ro.r + b.r * 0.5) {
            ro.cooldown = 0.6;
            ro.lit = true;
            if (this.skillShotAvailable && ri < 3) {
              this.skillShotAvailable = false;
              this.addScore(REWARDS.skillShotScore, ro.x, ro.y, '#ffe066', true);
              global.CosmicAudio.play('skillShot');
              this.notify('skillShot', 'TEMBAKAN TEPAT!', '+' + fmtNum(REWARDS.skillShotScore) + ' poin!', 4, 2600, '#ffe066');
            } else {
              this.addScore(250, ro.x, ro.y, '#38e8ff', false);
              global.CosmicAudio.play('rollover');
            }
            this.triggerMissionEvent('rollover', 1);
            this.checkTopRollovers();
          }
        }

        // Spinner
        if (t.spinner.cooldown <= 0 &&
            Math.abs(b.x - t.spinner.x) < t.spinner.w * 0.6 &&
            Math.abs(b.y - t.spinner.y) < 18) {
          t.spinner.cooldown = 0.25;
          t.spinner.speed = Math.min(48, Math.max(14, spd * 0.045));
        }

        // Orbital Ramp
        if (t.ramp.cooldown <= 0 && Math.hypot(b.x - t.ramp.x, b.y - t.ramp.y) < t.ramp.r) {
          t.ramp.cooldown = 1.4;
          t.ramp.flash = 1;
          if (this.skillShotAvailable) {
            this.skillShotAvailable = false;
            this.addScore(REWARDS.skillShotScore, t.ramp.x, t.ramp.y, '#ffe066', true);
            global.CosmicAudio.play('skillShot');
            this.notify('skillShot', 'TEMBAKAN TEPAT!', '+' + fmtNum(REWARDS.skillShotScore) + ' poin!', 4, 2600, '#ffe066');
          }
          if (this.multiballReady) {
            this.activateMultiball();
          } else if (this.multiballActive) {
            this.triggerJackpot(t.ramp.x, t.ramp.y);
          } else {
            this.addScore(5000, t.ramp.x, t.ramp.y, '#b35cff', true);
            global.CosmicAudio.play('ramp');
          }
          this.spawnParticles(t.ramp.x, t.ramp.y, '#b35cff', 16);
          this.triggerMissionEvent('ramp', 1);
          b.x = 80; b.y = 665; b.vx = 10; b.vy = 240;
        }

        // Warp Kicker
        if (t.kicker.cooldown <= 0 && b.kickerHold <= 0 &&
            Math.hypot(b.x - t.kicker.x, b.y - t.kicker.y) < t.kicker.r) {
          t.kicker.cooldown = 2.0;
          t.kicker.flash = 1;
          b.x = t.kicker.x; b.y = t.kicker.y;
          b.kickerHold = 0.45;
          if (this.multiballReady) {
            this.activateMultiball();
          } else if (this.multiballActive) {
            this.triggerJackpot(t.kicker.x, t.kicker.y);
          } else {
            this.addScore(2500, t.kicker.x, t.kicker.y, '#ff8a2a', true);
          }
          this.triggerMissionEvent('kicker', 1);
        }

        // Stuck-ball protection
        if (!b.inPlunger && b.kickerHold <= 0) {
          if (Math.hypot(b.x - b.lastX, b.y - b.lastY) < 4) {
            b.stuckTime += dt;
            if (b.stuckTime > 2.4) {
              b.vx += (b.x < 250 ? 180 : -180);
              b.vy -= 260;
              b.stuckTime = 0;
            }
          } else {
            b.stuckTime = 0;
            b.lastX = b.x;
            b.lastY = b.y;
          }
        }

        // Drain check
        if (b.y > t.height + 18) {
          this.balls.splice(bi, 1);
          this.onBallDrained();
        }
      }

      // Particles, Exhaust, Popups
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.exhaustParticles.length - 1; i >= 0; i--) {
        const ep = this.exhaustParticles[i];
        ep.x += ep.vx * dt; ep.y += ep.vy * dt; ep.life -= dt;
        if (ep.life <= 0) this.exhaustParticles.splice(i, 1);
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pp = this.popups[i];
        pp.y -= 36 * dt; pp.life -= dt;
        if (pp.life <= 0) this.popups.splice(i, 1);
      }

      this.emitHud();
    }

    onLockTargetHit(targetId) {
      if (this.lockTargetsHit[targetId]) return;
      this.lockTargetsHit[targetId] = true;
      const count = Object.keys(this.lockTargetsHit).length;
      global.CosmicAudio.play('lockHit');
      if (count >= 3) {
        this.multiballReady = true;
        this.notify('mbReady', 'MULTI BOLA SIAP!', 'Tembak Ramp Orbit atau Portal Warp sekarang!', 4, 3400, '#b35cff');
      } else {
        this.notify('lock', 'KUNCI MULTI BOLA ' + count + '/3', 'Tembak target kunci kiri lainnya', 2, 2200, '#38e8ff');
      }
    }

    checkTargetBank(bank) {
      const bankTargets = this.table.targets.filter((t) => t.bank === bank);
      if (bankTargets.every((t) => t.hit)) {
        this.addScore(10000, bank === 'left' ? 90 : 400, 480, '#ff8a2a', true);
        this.notify('seq', 'RANGKAIAN TARGET!', '+10.000 poin bonus', 3, 2400, '#ff8a2a');
        global.CosmicAudio.play('missionComplete');
        bankTargets.forEach((t) => { t.hit = false; });
      }
    }

    checkTopRollovers() {
      const top = this.table.rollovers.slice(0, 3);
      if (top.every((r) => r.lit)) {
        this.advanceMultiplier();
        this.addScore(5000, 252, 130, '#38e8ff', false);
        top.forEach((r) => { r.lit = false; });
      }
    }

    onBallDrained() {
      if (this.drainLock) return;

      // Multiball continues while any physical ball remains active
      if (this.balls.length > 0) {
        if (this.balls.length === 1) this.multiballActive = false;
        global.CosmicAudio.play('drain');
        return;
      }

      this.multiballActive = false;

      // Ball Saver returns drained ball without consuming an opportunity
      if (this.ballSaverTimer > 0 && !this.tilted) {
        global.CosmicAudio.play('ballSaved');
        this.notify('saved', 'BOLA DISELAMATKAN!', 'Pelindung Bola mengembalikan bola ke arena', 4, 2400, '#3df59e');
        this.spawnBallInPlunger();
        const b = this.balls[0];
        b.inPlunger = false;
        b.vx = -35;
        b.vy = -1320;
        this.spawnRocketExhaust(493, 912, 16);
        return;
      }

      // Transition to BALL_LOST -> BONUS_COUNT
      this.drainLock = true;
      this.state = 'BALL_LOST';
      global.CosmicAudio.play('drain');

      if (!this.tilted && this.ballBonus > 0) {
        const finalBonus = this.ballBonus * this.multiplier;
        this.score += finalBonus;
        global.CosmicAudio.play('bonusCount');
        this.notify('bonus', 'BONUS AKHIR BOLA', '+' + fmtNum(finalBonus) + ' (' + this.multiplier + 'x)', 3, 2200, '#ff8a2a');
      }
      this.ballBonus = 0;
      this.multIndex = 0;
      this.multiplier = 1;
      this.ballsLeft = Math.max(0, this.ballsLeft - 1);
      this.state = 'BONUS_COUNT';
      this.bonusTransitionTimer = 0.85;
      this.emitHud();
    }

    finishBallTransition() {
      if (this.ballsLeft <= 0) {
        if (this.gameOverEmitted) return;
        this.gameOverEmitted = true;
        this.state = 'GAME_OVER';
        global.CosmicAudio.stopMusic();
        global.CosmicAudio.play('gameOver');
        this.notify('gameover', 'PERMAINAN BERAKHIR', 'Skor Akhir: ' + fmtNum(this.score), 5, 3000, '#ff4769');
        if (this.cb.onGameOver) {
          this.cb.onGameOver({
            sessionId: this.sessionId,
            score: this.score,
            rank: this.missions.getRank().name,
            missions: this.missions.completedCount,
            jackpots: this.jackpotCount,
            extraBalls: this.extraBallsEarned,
            maxCombo: this.maxCombo,
            duration: Math.floor(this.playTimeSec),
            difficulty: this.difficulty
          });
        }
        return;
      }

      this.totalBallsStarted += 1;
      this.spawnBallInPlunger();
      this.state = 'READY';
      if (this.ballsLeft === 1) {
        this.notify('lastBall', 'BOLA TERAKHIR!', 'Kesempatan terakhir — fokus penuh!', 4, 3000, '#ff8a2a');
        this.statusTicker = 'BOLA TERAKHIR';
      } else {
        this.notify('nextBall', 'SIAP MELUNCUR', 'Sisa kesempatan: ' + this.ballsLeft + ' bola', 3, 2400, '#38e8ff');
        this.statusTicker = 'SIAP MELUNCUR';
      }
      this.requestSave();
      this.emitHud();
    }

    emitHud() {
      if (!this.cb.onHud) return;
      const m = this.missions.activeMission;
      const lockCount = Object.keys(this.lockTargetsHit).length;
      this.cb.onHud({
        score: this.score,
        balls: this.ballsLeft,
        activeBalls: this.balls.length,
        multiplier: this.multiplier,
        rank: this.missions.getRank().name,
        rankProgress: this.missions.getRankProgress(this.score),
        missionName: m ? m.name : 'Siaga Misi',
        missionDesc: m ? m.desc : 'Kenai target, lintasan, atau ramp untuk memulai misi!',
        missionProgress: m ? this.missions.progress : this.missions.activationHits,
        missionGoal: m ? m.goal : this.missions.activationRequired,
        power: this.plungerPower,
        ballSaverSec: Math.ceil(this.ballSaverTimer),
        comboCount: this.comboCount,
        comboSec: Math.ceil(this.comboTimer),
        lockCount,
        multiballReady: this.multiballReady,
        multiballActive: this.multiballActive,
        ticker: this.ballSaverTimer > 0
          ? ('PELINDUNG BOLA ' + Math.ceil(this.ballSaverTimer) + 'd')
          : (this.multiballReady ? 'MULTI BOLA SIAP: TEMBAK RAMP/WARP' : this.statusTicker)
      });
    }

    serialize() {
      return {
        sessionId: this.sessionId,
        score: this.score,
        ballsLeft: this.ballsLeft,
        totalBallsStarted: this.totalBallsStarted,
        multIndex: this.multIndex,
        ballBonus: this.ballBonus,
        playTimeSec: this.playTimeSec,
        milestonesHit: this.milestonesHit,
        lockTargetsHit: this.lockTargetsHit,
        multiballReady: this.multiballReady,
        jackpotCount: this.jackpotCount,
        extraBallsEarned: this.extraBallsEarned,
        maxCombo: this.maxCombo,
        difficulty: this.difficulty,
        missions: this.missions.serialize()
      };
    }

    deserialize(data) {
      if (!data || typeof data !== 'object') return false;
      this.resetGameState();
      this.sessionId = data.sessionId || this.sessionId;
      this.score = Math.max(0, Number(data.score) || 0);
      this.ballsLeft = Math.max(1, Number(data.ballsLeft) || 3);
      this.totalBallsStarted = Math.max(1, Number(data.totalBallsStarted) || 1);
      this.multIndex = Math.max(0, Math.min(MULTIPLIERS.length - 1, Number(data.multIndex) || 0));
      this.multiplier = MULTIPLIERS[this.multIndex];
      this.ballBonus = Math.max(0, Number(data.ballBonus) || 0);
      this.playTimeSec = Math.max(0, Number(data.playTimeSec) || 0);
      this.milestonesHit = (data.milestonesHit && typeof data.milestonesHit === 'object') ? data.milestonesHit : {};
      this.lockTargetsHit = (data.lockTargetsHit && typeof data.lockTargetsHit === 'object') ? data.lockTargetsHit : {};
      this.multiballReady = !!data.multiballReady;
      this.jackpotCount = Math.max(0, Number(data.jackpotCount) || 0);
      this.extraBallsEarned = Math.max(0, Number(data.extraBallsEarned) || 0);
      this.maxCombo = Math.max(0, Number(data.maxCombo) || 0);
      if (data.difficulty && DIFFICULTY[data.difficulty]) this.difficulty = data.difficulty;
      this.missions.deserialize(data.missions);
      this.state = 'READY';
      this.emitHud();
      return true;
    }

    render(timeSec) {
      const ctx = this.ctx;
      const t = this.table;
      ctx.save();
      ctx.scale(this.dprCap, this.dprCap);

      // Draw cached static space/rocket layer
      if (this.staticLayer) {
        ctx.drawImage(this.staticLayer, 0, 0);
      } else {
        ctx.fillStyle = '#060916';
        ctx.fillRect(0, 0, t.width, t.height);
      }

      if (this.shakeTime > 0) {
        ctx.translate(this.shakeX * (this.shakeTime / 0.18), this.shakeY * (this.shakeTime / 0.18));
      }

      // Special event lighting pulse
      if (this.specialGlowTimer > 0 && this.fxEnabled) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.22, this.specialGlowTimer * 0.16);
        ctx.fillStyle = this.specialGlowColor;
        ctx.fillRect(0, 0, t.width, t.height);
        ctx.restore();
      }

      // Twinkling stars
      for (let i = 0; i < t.stars.length; i++) {
        const st = t.stars[i];
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * 2.2 + st.twinkle));
        ctx.fillStyle = `rgba(210, 235, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Illuminated Mission & Reward Indicator Arrows
      const pulse = 0.55 + 0.45 * Math.sin(timeSec * 6);
      const drawArrow = (x, y, ang, color) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.fillStyle = color;
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.moveTo(0, -10); ctx.lineTo(7, 6); ctx.lineTo(-7, 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      if (this.multiballReady || this.multiballActive) {
        drawArrow(98, 286, -0.4, '#b35cff');
        drawArrow(382, 405, 0.4, '#ff8a2a');
      }

      // Ball Saver Shield Indicator on Playfield
      ctx.save();
      ctx.translate(248, 750);
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fillStyle = this.ballSaverTimer > 0 ? 'rgba(61, 245, 158, 0.28)' : 'rgba(14, 24, 56, 0.7)';
      ctx.fill();
      ctx.strokeStyle = this.ballSaverTimer > 0 ? '#3df59e' : 'rgba(56, 232, 255, 0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = this.ballSaverTimer > 0 ? '#3df59e' : 'rgba(146, 166, 204, 0.5)';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(this.ballSaverTimer > 0 ? (Math.ceil(this.ballSaverTimer) + 'd') : 'PERISAI', 0, 3);
      ctx.restore();

      // Rollovers
      for (let i = 0; i < t.rollovers.length; i++) {
        const ro = t.rollovers[i];
        const skillGlow = this.skillShotAvailable && i < 3;
        ctx.beginPath();
        ctx.arc(ro.x, ro.y, ro.r, 0, Math.PI * 2);
        ctx.fillStyle = ro.lit ? 'rgba(56, 232, 255, 0.4)' : (skillGlow ? 'rgba(255, 224, 102, 0.35)' : 'rgba(16, 28, 66, 0.85)');
        ctx.fill();
        ctx.strokeStyle = skillGlow ? '#ffe066' : (ro.lit ? '#38e8ff' : 'rgba(56, 232, 255, 0.45)');
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = ro.lit || skillGlow ? '#ffffff' : '#7ea8cc';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ro.label, ro.x, ro.y);
      }

      // Orbital Ramp Hyperspace Portal
      ctx.save();
      ctx.beginPath();
      ctx.arc(t.ramp.x, t.ramp.y, t.ramp.r, 0, Math.PI * 2);
      ctx.fillStyle = (t.ramp.flash > 0 || this.multiballReady || this.multiballActive)
        ? 'rgba(179, 92, 255, 0.55)' : 'rgba(179, 92, 255, 0.22)';
      ctx.fill();
      ctx.strokeStyle = (this.multiballReady || this.multiballActive) ? '#ffffff' : '#b35cff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#eef6ff';
      ctx.font = 'bold 9px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(this.multiballActive ? 'JACKPOT' : 'RAMP', t.ramp.x, t.ramp.y + 3);
      ctx.restore();

      // Warp Kicker Portal
      ctx.save();
      ctx.beginPath();
      ctx.arc(t.kicker.x, t.kicker.y, t.kicker.r, 0, Math.PI * 2);
      ctx.fillStyle = (t.kicker.flash > 0 || this.multiballReady || this.multiballActive)
        ? 'rgba(255, 138, 42, 0.65)' : 'rgba(255, 138, 42, 0.2)';
      ctx.fill();
      ctx.strokeStyle = (this.multiballReady || this.multiballActive) ? '#ffe066' : '#ff8a2a';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#fff0dc';
      ctx.font = 'bold 9px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(this.multiballReady ? 'AKTIF' : 'WARP', t.kicker.x, t.kicker.y + 3);
      ctx.restore();

      // Hyperspace Spinner
      ctx.save();
      ctx.translate(t.spinner.x, t.spinner.y);
      const spinScale = Math.cos(t.spinner.angle);
      ctx.fillStyle = '#38e8ff';
      ctx.fillRect(-t.spinner.w / 2, -3 * Math.abs(spinScale) - 1, t.spinner.w, 6 * Math.abs(spinScale) + 2);
      ctx.restore();

      // Drop Targets (Left = Lock Targets, Right = Reactor Targets)
      for (let i = 0; i < t.targets.length; i++) {
        const tg = t.targets[i];
        const isLock = tg.bank === 'left';
        const locked = isLock && !!this.lockTargetsHit[tg.id];
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.r, 0, Math.PI * 2);
        ctx.fillStyle = (tg.hit || locked) ? (isLock ? '#b35cff' : '#3df59e') : (tg.flash > 0 ? '#ffffff' : '#1b2b5e');
        ctx.fill();
        ctx.strokeStyle = (tg.hit || locked) ? '#ffffff' : (isLock ? '#b35cff' : '#3df59e');
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Pop Bumpers
      for (let i = 0; i < t.bumpers.length; i++) {
        const bm = t.bumpers[i];
        const r = bm.r + bm.flash * 5;
        const grad = ctx.createRadialGradient(bm.x - 6, bm.y - 6, 4, bm.x, bm.y, r);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.45, bm.color);
        grad.addColorStop(1, '#10193b');
        ctx.beginPath();
        ctx.arc(bm.x, bm.y, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = bm.flash > 0 ? '#ffffff' : bm.color;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Slingshots
      for (let i = 0; i < t.slingshots.length; i++) {
        const sl = t.slingshots[i];
        ctx.beginPath();
        ctx.moveTo(sl.points[0].x, sl.points[0].y);
        ctx.lineTo(sl.points[1].x, sl.points[1].y);
        ctx.lineTo(sl.points[2].x, sl.points[2].y);
        ctx.closePath();
        ctx.fillStyle = sl.flash > 0 ? 'rgba(255, 138, 42, 0.55)' : 'rgba(255, 138, 42, 0.16)';
        ctx.fill();
        ctx.strokeStyle = sl.flash > 0 ? '#ffffff' : '#ff8a2a';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Metallic Rails with depth highlight
      ctx.lineCap = 'round';
      for (let i = 0; i < t.walls.length; i++) {
        const w = t.walls[i];
        ctx.beginPath();
        ctx.moveTo(w.x1, w.y1);
        ctx.lineTo(w.x2, w.y2);
        ctx.strokeStyle = w.oneWay ? 'rgba(61, 245, 158, 0.7)' : '#2ea8d9';
        ctx.lineWidth = (w.thickness || 4) + 1.5;
        ctx.stroke();
        if (!w.oneWay) {
          ctx.strokeStyle = 'rgba(210, 245, 255, 0.65)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      // Rocket-themed Spring Plunger
      const comp = this.plungerPower * 42;
      if (this.plungerCharging && this.plungerPower > 0.05) {
        ctx.fillStyle = 'rgba(255, 138, 42, ' + (0.3 + this.plungerPower * 0.6).toFixed(2) + ')';
        ctx.beginPath();
        ctx.moveTo(483, 910 + comp * 0.35);
        ctx.lineTo(493, 926 + comp * 0.45);
        ctx.lineTo(503, 910 + comp * 0.35);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#ff8a2a';
      ctx.fillRect(481, 900 + comp * 0.4, 24, 10);
      ctx.strokeStyle = '#c8dcff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(493, 910 + comp * 0.4);
      ctx.lineTo(493, 922);
      ctx.stroke();

      // Flippers
      for (let i = 0; i < t.flippers.length; i++) {
        const f = t.flippers[i];
        const ex = f.x + Math.cos(f.angle) * f.length;
        const ey = f.y + Math.sin(f.angle) * f.length;
        ctx.strokeStyle = this.tilted ? '#5a6278' : '#ff8a2a';
        ctx.lineWidth = 17;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(f.x, f.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.strokeStyle = '#fff2df';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(f.x, f.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(f.x, f.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#38e8ff';
        ctx.fill();
      }

      // Rocket Exhaust / Smoke Particles
      for (let i = 0; i < this.exhaustParticles.length; i++) {
        const ep = this.exhaustParticles[i];
        ctx.globalAlpha = Math.max(0, ep.life / ep.maxLife);
        ctx.fillStyle = ep.color;
        ctx.beginPath();
        ctx.arc(ep.x, ep.y, ep.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Balls
      for (let i = 0; i < this.balls.length; i++) {
        const b = this.balls[i];
        if (this.fxEnabled && b.trail.length > 1) {
          for (let ti = 0; ti < b.trail.length; ti++) {
            const pt = b.trail[ti];
            const a = (ti / b.trail.length) * 0.28;
            ctx.fillStyle = `rgba(56, 232, 255, ${a.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, b.r * (0.4 + 0.5 * (ti / b.trail.length)), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        const grad = ctx.createRadialGradient(b.x - 4, b.y - 4, 1.5, b.x, b.y, b.r);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.4, '#c7e8ff');
        grad.addColorStop(0.85, '#597499');
        grad.addColorStop(1, '#1a2740');
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      }

      // Impact Particles
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Floating Score Popups
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i < this.popups.length; i++) {
        const pp = this.popups[i];
        ctx.globalAlpha = Math.max(0, pp.life / pp.maxLife);
        ctx.fillStyle = pp.color;
        ctx.fillText(pp.text, pp.x, pp.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
    }
  }

  global.CosmicGame = {
    PinballGame,
    DIFFICULTY,
    REWARDS
  };
})(window);
