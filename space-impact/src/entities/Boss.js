import { Projectile } from './Projectile.js';
import { CharacterAnimator } from '../systems/CharacterAnimator.js';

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
    this.animator = new CharacterAnimator();
    this.active = true;
  }

  _computePhaseIndex() {
    const ratio = this.maxHp > 0 ? this.hp / this.maxHp : 0;
    let idx = 0;
    for (let i = 0; i < this.phases.length; i += 1) {
      if (ratio <= this.phases[i].threshold) {
        idx = i;
      }
    }
    return idx;
  }

  getCurrentPhase() {
    return this.phases[this.currentPhaseIndex] || this.phases[0];
  }

  getPhaseInfo() {
    const hpPercent = this.maxHp > 0
      ? Math.max(0, Math.min(100, Math.round((this.hp / this.maxHp) * 100)))
      : 0;
    return {
      current: this.currentPhaseIndex + 1,
      total: Math.max(1, this.phases.length),
      hpPercent,
    };
  }

  takeDamage(amount) {
    if (!this.active) return false;
    this.hp = Math.max(0, this.hp - amount);
    const nextIdx = this._computePhaseIndex();
    this._lastPhaseChanged = nextIdx > this.currentPhaseIndex;
    if (this.animator) {
      this.animator.triggerDamage();
      if (nextIdx > this.currentPhaseIndex) {
        this.animator.triggerPhaseTransition();
      }
    }
    if (nextIdx > this.currentPhaseIndex) {
      this.currentPhaseIndex = nextIdx;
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

    this.age += dt;
    const minY = this.height / 2 + 56;
    const maxY = bounds.height - this.height / 2 - 20;

    if (this.movePattern === 'figure8') {
      const centerY = (minY + maxY) / 2;
      const ampY = (maxY - minY) * 0.45;
      this.y = centerY + Math.sin(this.age * 1.9) * ampY;
      this.x = this.entryX - Math.sin(this.age * 3.8) * 46;
    } else if (this.movePattern === 'charge') {
      this.y += this.directionY * this.moveSpeedY * dt;
      if (this.y <= minY) { this.y = minY; this.directionY = 1; }
      else if (this.y >= maxY) { this.y = maxY; this.directionY = -1; }
      const surge = Math.max(0, Math.sin(this.age * 1.6));
      this.x = this.entryX - surge * 110;
    } else {
      const speedMult = this.movePattern === 'hover_fast' ? 1.2 : 1.0;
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
      this.fireTimer -= dt;
      if (this.fireTimer <= 0) {
        this.fireTimer = phase.fireInterval;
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
