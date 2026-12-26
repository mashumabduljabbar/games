(function (global) {
  'use strict';

  const DIFFICULTY = {
    easy: { gravity: 780, ballSaverSec: 16, nudgeLimit: 4, extraBallStep: 120000 },
    normal: { gravity: 920, ballSaverSec: 11, nudgeLimit: 3, extraBallStep: 180000 },
    hard: { gravity: 1080, ballSaverSec: 7, nudgeLimit: 2, extraBallStep: 260000 }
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

      this.state = 'menu'; // menu | playing | paused | gameover
      this.rafId = null;
      this.lastTime = 0;
      this.accumulator = 0;
      this.fixedDt = 1 / 60;

      this.particles = [];
      this.popups = [];
      this.shakeTime = 0;
      this.shakeX = 0;
      this.shakeY = 0;

      this.resetGameState();
    }

    resetGameState() {
      this.table = global.CosmicTable.createTable();
      this.missions.reset();
      this.score = 0;
      this.ballsLeft = 3;
      this.multIndex = 0;
      this.multiplier = 1;
      this.ballBonus = 0;
      this.comboCount = 0;
      this.comboTimer = 0;
      this.nextExtraBallScore = DIFFICULTY[this.difficulty].extraBallStep;

      this.plungerCharging = false;
      this.plungerPower = 0;
      this.ballSaverTimer = 0;
      this.nudgeWarnings = 0;
      this.nudgeDecayTimer = 0;
      this.tilted = false;
      this.balls = [];
      this.particles = [];
      this.popups = [];
      this.statusTicker = 'HOLD SPACE OR LAUNCH';
      this.spawnBallInPlunger();
      this.emitHud();
    }

    spawnBallInPlunger() {
      const b = global.CosmicPhysics.createBall(493, 886, 0, 0);
      b.inPlunger = true;
      this.balls.push(b);
      this.tilted = false;
      this.nudgeWarnings = 0;
    }

    spawnMultiball(count) {
      const toAdd = Math.min(count || 2, 3 - this.balls.length);
      for (let i = 0; i < toAdd; i++) {
        const b = global.CosmicPhysics.createBall(220 + i * 55, 220, (i === 0 ? -180 : 180), -120);
        b.inPlunger = false;
        this.balls.push(b);
      }
      this.ballSaverTimer = Math.max(this.ballSaverTimer, 8);
      global.CosmicAudio.play('multiball');
      this.showToast('MULTIBALL ACTIVATED!');
      this.unlockAchievement('multiball_master');
    }

    startNewGame() {
      this.resetGameState();
      this.state = 'playing';
      global.CosmicAudio.unlock();
      global.CosmicAudio.startMusic();
      this.emitHud();
    }

    pause() {
      if (this.state !== 'playing') return;
      this.state = 'paused';
      this.clearInputs();
      global.CosmicAudio.suspend();
      if (this.cb.onPause) this.cb.onPause();
    }

    resume() {
      if (this.state !== 'paused') return;
      this.state = 'playing';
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
      if (this.state !== 'playing') return;
      const idx = side === 'left' ? 0 : 1;
      const f = this.table.flippers[idx];
      if (pressed && !f.pressed && !this.tilted) {
        global.CosmicAudio.play('flipper');
      }
      f.pressed = !!pressed;
    }

    setPlunger(charging) {
      if (this.state !== 'playing') return;
      if (charging) {
        this.plungerCharging = true;
      } else if (this.plungerCharging) {
        this.plungerCharging = false;
        this.releasePlunger();
      }
    }

    releasePlunger() {
      const power = Math.max(0.28, this.plungerPower);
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
        global.CosmicAudio.play('launch', power);
        this.ballSaverTimer = DIFFICULTY[this.difficulty].ballSaverSec;
        this.statusTicker = 'BALL SAVER ACTIVE';
        this.unlockAchievement('first_launch');
      }
      this.plungerPower = 0;
      this.emitHud();
    }

    nudge(dir) {
      if (this.state !== 'playing' || this.tilted) return;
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
        this.showToast('TILT! FLIPPERS LOCKED');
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
      this.showToast(this.nudgeWarnings === limit ? 'TILT WARNING!' : 'NUDGE!');
    }

    addScore(points, x, y, color, countCombo) {
      if (this.tilted) return;
      let total = Math.round(points * this.multiplier);
      if (countCombo) {
        this.comboCount += 1;
        this.comboTimer = 3.2;
        if (this.comboCount >= 3) {
          total = Math.round(total * (1 + Math.min(1.5, this.comboCount * 0.15)));
        }
        if (this.comboCount >= 5) {
          this.unlockAchievement('combo_5');
        }
      }
      this.score += total;
      this.ballBonus += Math.round(points * 0.15);

      if (x != null && y != null && this.fxEnabled) {
        this.popups.push({
          x, y, text: '+' + total.toLocaleString(),
          color: color || '#38e8ff', life: 0.9, maxLife: 0.9
        });
      }

      if (this.score >= this.nextExtraBallScore) {
        this.ballsLeft += 1;
        this.nextExtraBallScore += DIFFICULTY[this.difficulty].extraBallStep;
        global.CosmicAudio.play('extraBall');
        this.showToast('EXTRA BALL EARNED!');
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
        this.showToast('MISSION: ' + res.started.name.toUpperCase());
        this.statusTicker = res.started.name;
      }
      if (res.completed) {
        const m = res.completed;
        this.addScore(m.reward, 270, 420, '#3df59e', false);
        global.CosmicAudio.play('missionComplete');
        this.showToast('COMPLETE! +' + m.reward.toLocaleString());
        this.unlockAchievement('mission_1');
        if (this.missions.completedCount >= 8) this.unlockAchievement('legend_rank');
        this.applyMissionEffect(m.effect);
      }
      if (res.promoted) this.onPromotion(res.promoted);
      if (res.progressChanged) this.emitHud();
    }

    applyMissionEffect(effect) {
      if (effect === 'ballSaver') {
        this.ballSaverTimer = Math.max(this.ballSaverTimer, 14);
        this.statusTicker = 'BALL SAVER EXTENDED';
      } else if (effect === 'multiplier') {
        this.advanceMultiplier();
      } else if (effect === 'multiball') {
        this.spawnMultiball(2);
      } else if (effect === 'extraBall') {
        this.ballsLeft += 1;
        global.CosmicAudio.play('extraBall');
        this.showToast('MISSION REWARD: EXTRA BALL!');
      } else if (effect === 'jackpotMultiball') {
        const jp = 100000 * this.multiplier;
        this.addScore(jp, 270, 340, '#ff8a2a', false);
        global.CosmicAudio.play('jackpot');
        this.showToast('GALACTIC JACKPOT +' + jp.toLocaleString() + '!');
        this.unlockAchievement('jackpot_hit');
        this.spawnMultiball(2);
      }
    }

    advanceMultiplier() {
      if (this.multIndex < MULTIPLIERS.length - 1) {
        this.multIndex += 1;
        this.multiplier = MULTIPLIERS[this.multIndex];
        this.showToast('MULTIPLIER ' + this.multiplier + 'x!');
      }
    }

    onPromotion(rank) {
      global.CosmicAudio.play('promotion');
      this.showToast('PROMOTED: ' + rank.name.toUpperCase());
      if (rank.name === 'Stellar Captain') this.unlockAchievement('rank_captain');
    }

    unlockAchievement(id) {
      if (this.cb.onAchievement) this.cb.onAchievement(id);
    }

    showToast(msg) {
      if (this.cb.onToast) this.cb.onToast(msg);
    }

    spawnParticles(x, y, color, count) {
      if (!this.fxEnabled) return;
      const n = Math.min(count || 10, 18);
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
        if (this.state === 'playing') {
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

      if (this.plungerCharging) {
        this.plungerPower = Math.min(1, this.plungerPower + dt * 1.15);
      }
      if (this.ballSaverTimer > 0) this.ballSaverTimer = Math.max(0, this.ballSaverTimer - dt);
      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.comboCount = 0;
      }
      if (this.nudgeDecayTimer > 0) {
        this.nudgeDecayTimer -= dt;
        if (this.nudgeDecayTimer <= 0 && this.nudgeWarnings > 0) this.nudgeWarnings -= 1;
      }
      if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);

      // Update cooldowns & flashes
      for (let i = 0; i < t.bumpers.length; i++) t.bumpers[i].flash = Math.max(0, t.bumpers[i].flash - dt * 5);
      for (let i = 0; i < t.slingshots.length; i++) t.slingshots[i].flash = Math.max(0, t.slingshots[i].flash - dt * 6);
      for (let i = 0; i < t.rollovers.length; i++) t.rollovers[i].cooldown = Math.max(0, t.rollovers[i].cooldown - dt);
      for (let i = 0; i < t.targets.length; i++) t.targets[i].flash = Math.max(0, t.targets[i].flash - dt * 5);
      t.ramp.cooldown = Math.max(0, t.ramp.cooldown - dt);
      t.ramp.flash = Math.max(0, t.ramp.flash - dt * 4);
      t.kicker.cooldown = Math.max(0, t.kicker.cooldown - dt);
      t.kicker.flash = Math.max(0, t.kicker.flash - dt * 4);
      t.spinner.cooldown = Math.max(0, t.spinner.cooldown - dt);

      // Spinner rotation scoring (100/rotation)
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

      // Physics substeps (6x for anti-tunneling)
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
          // Subtle spin curve + air damping
          b.vx += b.spin * 1.4 * subDt;
          b.vx *= (1 - 0.06 * subDt);
          b.vy *= (1 - 0.06 * subDt);
          b.spin *= (1 - 0.9 * subDt);

          b.x += b.vx * subDt;
          b.y += b.vy * subDt;

          // Walls
          for (let wi = 0; wi < t.walls.length; wi++) {
            const hit = P.resolveSegment(b, t.walls[wi], 0.58, 0);
            if (hit && hit.impact > 240) {
              global.CosmicAudio.play('collision', Math.min(1, hit.impact / 900));
            }
          }

          // Slingshots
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

          // Bumpers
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

          // Drop Targets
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
                this.checkTargetBank(tg.bank);
              }
            }
          }

          // Flippers
          for (let fi = 0; fi < t.flippers.length; fi++) {
            P.resolveFlipper(b, t.flippers[fi]);
          }

          P.capVelocity(b);
        }

        // Ball-to-ball collisions
        for (let i = 0; i < this.balls.length; i++) {
          for (let j = i + 1; j < this.balls.length; j++) {
            if (P.resolveBallToBall(this.balls[i], this.balls[j])) {
              global.CosmicAudio.play('collision', 0.7);
            }
          }
        }
      }

      // Trigger sensors (rollovers, spinner, ramp, kicker) & stuck ball rescue
      for (let bi = this.balls.length - 1; bi >= 0; bi--) {
        const b = this.balls[bi];
        if (b.x < 462) b.inPlunger = false;

        // Trail
        if (this.fxEnabled) {
          b.trail.push({ x: b.x, y: b.y });
          if (b.trail.length > 8) b.trail.shift();
        }

        // Rolling sound
        const spd = Math.hypot(b.vx, b.vy);
        if (!b.inPlunger && spd > 180) {
          global.CosmicAudio.play('rolling', Math.min(1, spd / 900));
        }

        // Rollovers
        for (let ri = 0; ri < t.rollovers.length; ri++) {
          const ro = t.rollovers[ri];
          if (ro.cooldown <= 0 && Math.hypot(b.x - ro.x, b.y - ro.y) < ro.r + b.r * 0.5) {
            ro.cooldown = 0.6;
            ro.lit = true;
            this.addScore(250, ro.x, ro.y, '#38e8ff', false);
            global.CosmicAudio.play('rollover');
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
          this.addScore(5000, t.ramp.x, t.ramp.y, '#b35cff', true);
          global.CosmicAudio.play('ramp');
          this.spawnParticles(t.ramp.x, t.ramp.y, '#b35cff', 16);
          this.triggerMissionEvent('ramp', 1);
          // Smoothly guide ball to left inlane
          b.x = 80; b.y = 665; b.vx = 10; b.vy = 240;
        }

        // Warp Kicker
        if (t.kicker.cooldown <= 0 && b.kickerHold <= 0 &&
            Math.hypot(b.x - t.kicker.x, b.y - t.kicker.y) < t.kicker.r) {
          t.kicker.cooldown = 2.0;
          t.kicker.flash = 1;
          b.x = t.kicker.x; b.y = t.kicker.y;
          b.kickerHold = 0.45;
          this.addScore(2500, t.kicker.x, t.kicker.y, '#ff8a2a', true);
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

      // Particles & popups
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pp = this.popups[i];
        pp.y -= 36 * dt;
        pp.life -= dt;
        if (pp.life <= 0) this.popups.splice(i, 1);
      }

      this.emitHud();
    }

    checkTargetBank(bank) {
      const bankTargets = this.table.targets.filter((t) => t.bank === bank);
      if (bankTargets.every((t) => t.hit)) {
        this.addScore(10000, bank === 'left' ? 90 : 400, 480, '#ff8a2a', true);
        this.showToast('TARGET SEQUENCE +10,000!');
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
      if (this.balls.length > 0) {
        global.CosmicAudio.play('drain');
        return;
      }

      if (this.ballSaverTimer > 0 && !this.tilted) {
        this.showToast('BALL SAVED!');
        this.spawnBallInPlunger();
        const b = this.balls[0];
        b.inPlunger = false;
        b.vx = -35;
        b.vy = -1320;
        global.CosmicAudio.play('launch', 0.9);
        return;
      }

      // End-of-ball bonus
      if (!this.tilted && this.ballBonus > 0) {
        const finalBonus = this.ballBonus * this.multiplier;
        this.score += finalBonus;
        this.showToast('BALL BONUS +' + finalBonus.toLocaleString());
      }
      this.ballBonus = 0;
      this.multIndex = 0;
      this.multiplier = 1;
      this.ballsLeft -= 1;
      global.CosmicAudio.play('drain');

      if (this.ballsLeft <= 0) {
        this.state = 'gameover';
        global.CosmicAudio.stopMusic();
        global.CosmicAudio.play('gameOver');
        if (this.cb.onGameOver) this.cb.onGameOver(this.score, this.missions.getRank().name);
      } else {
        this.spawnBallInPlunger();
        this.statusTicker = 'BALL ' + (4 - Math.min(3, this.ballsLeft)) + ' READY';
      }
      this.emitHud();
    }

    emitHud() {
      if (!this.cb.onHud) return;
      const m = this.missions.activeMission;
      this.cb.onHud({
        score: this.score,
        balls: this.ballsLeft,
        multiplier: this.multiplier,
        rank: this.missions.getRank().name,
        rankProgress: this.missions.getRankProgress(this.score),
        missionName: m ? m.name : 'Standby',
        missionDesc: m ? m.desc : 'Hit targets, rollovers, or ramps to start next mission!',
        missionProgress: m ? this.missions.progress : this.missions.activationHits,
        missionGoal: m ? m.goal : this.missions.activationRequired,
        power: this.plungerPower,
        ticker: this.ballSaverTimer > 0 ? ('BALL SAVER ' + Math.ceil(this.ballSaverTimer) + 's') : this.statusTicker
      });
    }

    serialize() {
      return {
        score: this.score,
        ballsLeft: this.ballsLeft,
        multIndex: this.multIndex,
        ballBonus: this.ballBonus,
        nextExtraBallScore: this.nextExtraBallScore,
        difficulty: this.difficulty,
        missions: this.missions.serialize()
      };
    }

    deserialize(data) {
      if (!data || typeof data !== 'object') return false;
      this.resetGameState();
      this.score = Math.max(0, Number(data.score) || 0);
      this.ballsLeft = Math.max(1, Number(data.ballsLeft) || 3);
      this.multIndex = Math.max(0, Math.min(MULTIPLIERS.length - 1, Number(data.multIndex) || 0));
      this.multiplier = MULTIPLIERS[this.multIndex];
      this.ballBonus = Math.max(0, Number(data.ballBonus) || 0);
      this.nextExtraBallScore = Math.max(100000, Number(data.nextExtraBallScore) || DIFFICULTY[this.difficulty].extraBallStep);
      if (data.difficulty && DIFFICULTY[data.difficulty]) this.difficulty = data.difficulty;
      this.missions.deserialize(data.missions);
      this.emitHud();
      return true;
    }

    render(timeSec) {
      const ctx = this.ctx;
      const t = this.table;
      ctx.save();
      ctx.scale(this.dprCap, this.dprCap);

      // Background space gradient
      const bg = ctx.createLinearGradient(0, 0, 0, t.height);
      bg.addColorStop(0, '#070c22');
      bg.addColorStop(0.55, '#0c1538');
      bg.addColorStop(1, '#060916');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, t.width, t.height);

      if (this.shakeTime > 0) {
        ctx.translate(this.shakeX * (this.shakeTime / 0.18), this.shakeY * (this.shakeTime / 0.18));
      }

      // Subtle perspective deck grid
      ctx.strokeStyle = 'rgba(56, 232, 255, 0.06)';
      ctx.lineWidth = 1;
      for (let y = 120; y < 900; y += 60) {
        ctx.beginPath();
        ctx.moveTo(28, y);
        ctx.lineTo(468, y);
        ctx.stroke();
      }

      // Starfield
      for (let i = 0; i < t.stars.length; i++) {
        const st = t.stars[i];
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * 2.2 + st.twinkle));
        ctx.fillStyle = `rgba(210, 235, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Center cosmic emblem
      ctx.save();
      ctx.translate(248, 550);
      ctx.strokeStyle = 'rgba(179, 92, 255, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = this.ballSaverTimer > 0 ? '#3df59e' : 'rgba(56, 232, 255, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = this.ballSaverTimer > 0 ? '#3df59e' : 'rgba(146, 166, 204, 0.35)';
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(this.ballSaverTimer > 0 ? 'SHIELD ON' : 'GALACTIC', 0, 4);
      ctx.restore();

      // Rollovers
      for (let i = 0; i < t.rollovers.length; i++) {
        const ro = t.rollovers[i];
        ctx.beginPath();
        ctx.arc(ro.x, ro.y, ro.r, 0, Math.PI * 2);
        ctx.fillStyle = ro.lit ? 'rgba(56, 232, 255, 0.35)' : 'rgba(16, 28, 66, 0.85)';
        ctx.fill();
        ctx.strokeStyle = ro.lit ? '#38e8ff' : 'rgba(56, 232, 255, 0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = ro.lit ? '#ffffff' : '#7ea8cc';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ro.label, ro.x, ro.y);
      }

      // Orbital Ramp portal
      ctx.save();
      ctx.beginPath();
      ctx.arc(t.ramp.x, t.ramp.y, t.ramp.r, 0, Math.PI * 2);
      ctx.fillStyle = t.ramp.flash > 0 ? 'rgba(179, 92, 255, 0.6)' : 'rgba(179, 92, 255, 0.2)';
      ctx.fill();
      ctx.strokeStyle = '#b35cff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#eef6ff';
      ctx.font = 'bold 10px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('RAMP', t.ramp.x, t.ramp.y + 3);
      ctx.restore();

      // Warp Kicker
      ctx.save();
      ctx.beginPath();
      ctx.arc(t.kicker.x, t.kicker.y, t.kicker.r, 0, Math.PI * 2);
      ctx.fillStyle = t.kicker.flash > 0 ? 'rgba(255, 138, 42, 0.65)' : 'rgba(255, 138, 42, 0.18)';
      ctx.fill();
      ctx.strokeStyle = '#ff8a2a';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#ffd2a6';
      ctx.font = 'bold 9px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('WARP', t.kicker.x, t.kicker.y + 3);
      ctx.restore();

      // Hyperspace Spinner
      ctx.save();
      ctx.translate(t.spinner.x, t.spinner.y);
      const spinScale = Math.cos(t.spinner.angle);
      ctx.fillStyle = '#38e8ff';
      ctx.fillRect(-t.spinner.w / 2, -3 * Math.abs(spinScale) - 1, t.spinner.w, 6 * Math.abs(spinScale) + 2);
      ctx.restore();

      // Drop Targets
      for (let i = 0; i < t.targets.length; i++) {
        const tg = t.targets[i];
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.r, 0, Math.PI * 2);
        ctx.fillStyle = tg.hit ? '#3df59e' : (tg.flash > 0 ? '#ffffff' : '#1b2b5e');
        ctx.fill();
        ctx.strokeStyle = tg.hit ? '#ffffff' : '#3df59e';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Bumpers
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

      // Walls & Rails
      ctx.lineCap = 'round';
      for (let i = 0; i < t.walls.length; i++) {
        const w = t.walls[i];
        ctx.beginPath();
        ctx.moveTo(w.x1, w.y1);
        ctx.lineTo(w.x2, w.y2);
        ctx.strokeStyle = w.oneWay ? 'rgba(61, 245, 158, 0.65)' : '#38e8ff';
        ctx.lineWidth = w.thickness || 4;
        ctx.stroke();
      }

      // Spring Plunger visual
      const comp = this.plungerPower * 42;
      ctx.fillStyle = '#ff8a2a';
      ctx.fillRect(481, 900 + comp * 0.4, 24, 10);
      ctx.strokeStyle = '#92a6cc';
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

      // Balls (metallic chrome sphere + trail)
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

      // Particles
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
    DIFFICULTY
  };
})(window);
