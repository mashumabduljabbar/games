import { Projectile } from './Projectile.js';
import { CharacterAnimator } from '../systems/CharacterAnimator.js';
import { getBossPhaseConfig } from '../config/boss-phases.config.js';

export class Boss {
  constructor(config, logicalWidth = 960, logicalHeight = 540) {
    this.config = config;
    this.id = config.id;
    this.spriteId = config.spriteId || 'boss';
    this.bossStyle = config.bossStyle || null;
    this.name = config.name;
    this.width = config.width;
    this.height = config.height;
    this.maxHp = config.maxHp;
    this.hp = config.maxHp;
    this.entryX = config.entryX;
    this.entrySpeed = config.entrySpeed;
    this.movePattern = config.movePattern || 'vertical';
    this.moveSpeedY = config.moveSpeedY;
    this.contactDamage = config.contactDamage;
    this.score = config.score;
    this.color = config.color;
    this.phases = config.phases;

    this.x = logicalWidth + this.width / 2 + 20;
    this.y = logicalHeight / 2;
    this.age = 0;
    this.directionY = 1;
    this.entered = false;
    this.fireTimer = 1.0;
    this.currentPhaseIndex = 0;
    this.phaseTransitionTimer = 0;
    this.shieldTimer = 0;
    this.shieldTheme = config.shieldTheme || null;
    this.animator = new CharacterAnimator();
    this.active = true;
  }

  activateBossShield(duration = 2.5, theme = null) {
    this.shieldTimer = Math.max(this.shieldTimer, duration);
    if (theme) this.shieldTheme = theme;
  }

  isShieldActive() {
    return this.shieldTimer > 0;
  }

  _computePhaseIndex() {
    const ratio = this.maxHp > 0 ? this.hp / this.maxHp : 0;
    let idx = 0;
    for (let i = 0; i < this.phases.length; i += 1) {
      const thresh = typeof this.phases[i].threshold === 'number'
        ? this.phases[i].threshold
        : typeof this.phases[i].hpRatio === 'number'
          ? this.phases[i].hpRatio
          : 1 - i / Math.max(1, this.phases.length);
      if (ratio <= thresh) {
        idx = i;
      }
    }
    return idx;
  }

  getPhaseConfig() {
    return getBossPhaseConfig(this.id, this.currentPhaseIndex);
  }

  isEnraged() {
    const cfg = this.getPhaseConfig();
    if (cfg) return Boolean(cfg.isEnrage);
    return this.phases.length > 1 && this.currentPhaseIndex === this.phases.length - 1;
  }

  getCurrentPhase() {
    return this.phases[this.currentPhaseIndex] || this.phases[0];
  }

  getPhaseInfo() {
    const hpPercent = this.maxHp > 0
      ? Math.max(0, Math.min(100, Math.round((this.hp / this.maxHp) * 100)))
      : 0;
    const cfg = this.getPhaseConfig();
    return {
      current: this.currentPhaseIndex + 1,
      total: Math.max(1, this.phases.length),
      hpPercent,
      phaseName: cfg?.phaseName || this.getCurrentPhase()?.name || `Fase ${this.currentPhaseIndex + 1}`,
      isEnrage: this.isEnraged(),
      inTransition: this.phaseTransitionTimer > 0,
      thresholds: this.phases
        .slice(1)
        .map((p, i) =>
          typeof p.threshold === 'number'
            ? p.threshold
            : typeof p.hpRatio === 'number'
              ? p.hpRatio
              : 1 - (i + 1) / Math.max(1, this.phases.length)
        ),
    };
  }

  takeDamage(amount) {
    if (!this.active) return false;
    if (this.shieldTimer > 0) {
      return false;
    }
    this.hp = Math.max(0, this.hp - amount);
    const computedIdx = this._computePhaseIndex();
    // Prevent skipping phases on massive single-hit burst damage while alive
    const nextIdx = this.hp > 0 ? Math.min(this.currentPhaseIndex + 1, computedIdx) : computedIdx;
    this._lastPhaseChanged = nextIdx > this.currentPhaseIndex;
    if (this.animator) {
      this.animator.triggerDamage();
      if (this._lastPhaseChanged) {
        this.animator.triggerPhaseTransition();
      }
    }
    if (this._lastPhaseChanged) {
      this.currentPhaseIndex = nextIdx;
      const cfg = this.getPhaseConfig();
      this.phaseTransitionTimer = cfg?.transition?.durationSec ?? 0.9;
    }
    if (this.hp <= 0) {
      this.active = false;
      return true;
    }
    return false;
  }

  update(dt, bounds, spawnProjectile = null, player = null) {
    if (!this.active) return;

    if (this.animator) {
      this.animator.update(dt, { entered: this.entered, active: this.active });
    }

    if (!this.entered) {
      this.x -= this.entrySpeed * dt;
      if (this.x <= this.entryX) {
        this.x = this.entryX;
        this.entered = true;
      }
      return;
    }

    if (this.shieldTimer > 0) {
      this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    }

    if (this.phaseTransitionTimer > 0) {
      this.phaseTransitionTimer = Math.max(0, this.phaseTransitionTimer - dt);
      return;
    }

    this.age += dt;
    const phaseCfg = this.getPhaseConfig();
    const phaseSpeedMult = phaseCfg?.combatProfile?.speedMultiplier ?? 1.0;
    const minY = this.height / 2 + 56;
    const maxY = bounds.height - this.height / 2 - 20;

    if (this.movePattern === 'figure8') {
      const centerY = (minY + maxY) / 2;
      const ampY = (maxY - minY) * 0.45;
      this.y = centerY + Math.sin(this.age * 1.9 * phaseSpeedMult) * ampY;
      this.x = this.entryX - Math.sin(this.age * 3.8 * phaseSpeedMult) * 46;
    } else if (this.movePattern === 'charge') {
      this.y += this.directionY * this.moveSpeedY * phaseSpeedMult * dt;
      if (this.y <= minY) { this.y = minY; this.directionY = 1; }
      else if (this.y >= maxY) { this.y = maxY; this.directionY = -1; }
      const surge = Math.max(0, Math.sin(this.age * 1.6 * phaseSpeedMult));
      this.x = this.entryX - surge * 110;
    } else {
      const speedMult = (this.movePattern === 'hover_fast' ? 1.2 : 1.0) * phaseSpeedMult;
      this.y += this.directionY * this.moveSpeedY * speedMult * dt;
      if (this.y <= minY) {
        this.y = minY;
        this.directionY = 1;
      } else if (this.y >= maxY) {
        this.y = maxY;
        this.directionY = -1;
      }
    }

    if (spawnProjectile) {
      const phase = this.getCurrentPhase();
      const fireRateMult = phaseCfg?.combatProfile?.fireRateMultiplier ?? 1.0;
      this.fireTimer -= dt * fireRateMult;
      if (this.fireTimer <= 0) {
        this.fireTimer = phase.fireInterval || 1.1;
        this._firePattern(phase, spawnProjectile, player);
      }
    }
  }

  _firePattern(phase, spawnProjectile, player = null) {
    if (this.animator) {
      this.animator.triggerAttack();
    }
    const originX = this.x - this.width / 2 - 8;
    const originY = this.y;
    const speed = phase.projectileSpeed;

    const emit = (angle, offsetY = 0) => {
      spawnProjectile(
        new Projectile({
          x: originX,
          y: originY + offsetY,
          width: 14,
          height: 8,
          speed,
          vx: -Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          damage: phase.projectileDamage,
          owner: 'enemy',
          color: '#f43f5e',
        })
      );
    };

    if (phase.pattern === 'spread5') {
      [-0.36, -0.18, 0, 0.18, 0.36].forEach((a) => emit(a));
    } else if (phase.pattern === 'spread3') {
      [-0.22, 0, 0.22].forEach((a) => emit(a));
    } else if (phase.pattern === 'burst') {
      emit(0, -18);
      emit(0, 0);
      emit(0, 18);
    } else if (phase.pattern === 'wave') {
      emit(-0.15, -14);
      emit(0.15, 14);
    } else if (phase.pattern === 'aimed' && player) {
      const dx = originX - player.x;
      const dy = player.y - originY;
      const aimAngle = Math.atan2(dy, Math.max(40, dx));
      emit(aimAngle);
      emit(aimAngle - 0.16);
      emit(aimAngle + 0.16);
    } else {
      emit(0);
    }
  }

  getBounds() {
    return {
      left: this.x - this.width / 2,
      right: this.x + this.width / 2,
      top: this.y - this.height / 2,
      bottom: this.y + this.height / 2,
    };
  }
}
