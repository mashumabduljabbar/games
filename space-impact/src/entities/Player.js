import { Projectile } from './Projectile.js';
import { WEAPONS_CONFIG } from '../config/weapons.config.js';
import { ATTRIBUTE_CAPS } from '../config/ships.config.js';

export class Player {
  constructor(config, projectileConfig) {
    this.config = config;
    this.projectileConfig = projectileConfig;
    this.width = config.width;
    this.height = config.height;
    this.baseSpeed = config.speed;
    this.speed = config.speed;
    this.fireCooldown = config.fireCooldown;
    this.padding = config.padding;
    this.maxHp = config.maxHp ?? 100;
    this.startingLives = config.startingLives ?? 3;
    this.maxLives = config.maxLives ?? 5;
    this.invulnerabilityDuration = config.invulnerabilityDuration ?? 1.5;
    this.startingBombs = config.startingBombs ?? 1;
    this.maxBombs = config.maxBombs ?? 3;
    this.damageMultiplier = 1.0;
    this.fireRateMultiplier = 1.0;
    this.defenseMultiplier = 1.0;
    this.shipId = 'starfighter_default';
    this.shipConfig = null;
    this.reset();
  }

  applyShipConfig(shipConfig, visualMode = 'modern') {
    if (!shipConfig || visualMode === 'classic') {
      // Classic Mode Protection: always baseline 1.0 multipliers
      this.shipId = 'classic_nokia_ship';
      this.shipConfig = null;
      this.baseSpeed = this.config.speed || 260;
      this.speed = this.baseSpeed;
      this.maxHp = this.config.maxHp ?? 100;
      this.fireRateMultiplier = 1.0;
      this.damageMultiplier = 1.0;
      this.defenseMultiplier = 1.0;
      this.startingBombs = this.config.startingBombs ?? 1;
      return;
    }
    this.shipId = shipConfig.id || 'starfighter_default';
    this.shipConfig = shipConfig;
    const attr = shipConfig.attributes || {};
    const st = shipConfig.stats || {};
    const speedMult = Math.min(
      ATTRIBUTE_CAPS.maxSpeedMultiplier,
      attr.movementSpeedMultiplier ?? st.speedMultiplier ?? 1.0
    );
    const hpMult = attr.maxHpMultiplier ?? (100 + (st.maxHpBonus ?? 0)) / 100;
    this.baseSpeed = Math.round((this.config.speed || 260) * speedMult);
    this.speed = this.baseSpeed;
    this.maxHp = Math.max(1, Math.round((this.config.maxHp ?? 100) * hpMult));
    this.fireRateMultiplier = Math.min(
      ATTRIBUTE_CAPS.maxFireRateMultiplier,
      attr.fireRateMultiplier ?? st.fireRateMultiplier ?? 1.0
    );
    this.damageMultiplier = Math.min(
      ATTRIBUTE_CAPS.maxDamageMultiplier,
      attr.damageMultiplier ?? st.damageMultiplier ?? 1.0
    );
    this.defenseMultiplier = Math.min(
      ATTRIBUTE_CAPS.maxDefenseMultiplier,
      Math.max(0.5, attr.defenseMultiplier ?? 1.0)
    );
    this.startingBombs = Math.min(
      this.maxBombs,
      (this.config.startingBombs ?? 1) + (st.startingBombsBonus ?? 0)
    );
  }

  reset() {
    this.x = this.config.startX;
    this.y = this.config.startY;
    this.hp = this.maxHp;
    this.lives = this.startingLives;
    this.bombs = this.startingBombs;
    this.weaponId = 'blaster';
    this.cooldownRemaining = 0;
    this.specialCooldownRemaining = 0;
    this.invulnerableTimer = 0;
    this.shieldTimer = 0;
    this.rapidFireTimer = 0;
    this.speedBoostTimer = 0;
    this.active = true;
  }

  getWeapon() {
    return WEAPONS_CONFIG[this.weaponId] || WEAPONS_CONFIG.blaster;
  }

  setWeapon(weaponId) {
    if (WEAPONS_CONFIG[weaponId]) {
      this.weaponId = weaponId;
    }
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  addLife(amount = 1) {
    this.lives = Math.min(this.maxLives, this.lives + amount);
  }

  addBomb(amount = 1) {
    this.bombs = Math.min(this.maxBombs, this.bombs + amount);
  }

  activateShield(duration) {
    this.shieldTimer = Math.max(this.shieldTimer, duration);
  }

  activateBuff(buff, duration) {
    if (buff === 'rapidFire') {
      this.rapidFireTimer = Math.max(this.rapidFireTimer, duration);
    } else if (buff === 'speedBoost') {
      this.speedBoostTimer = Math.max(this.speedBoostTimer, duration);
    }
  }

  takeDamage(amount) {
    if (!this.active || this.invulnerableTimer > 0) {
      return { damaged: false, absorbedByShield: false, lostLife: false, gameOver: false };
    }

    if (this.shieldTimer > 0) {
      this.shieldTimer = 0;
      this.invulnerableTimer = 0.6;
      return { damaged: false, absorbedByShield: true, lostLife: false, gameOver: false };
    }

    const defMult = Math.max(0.5, Math.min(ATTRIBUTE_CAPS.maxDefenseMultiplier, this.defenseMultiplier || 1.0));
    const effectiveDamage = Math.max(1, Math.round(amount / defMult));
    this.hp = Math.max(0, this.hp - effectiveDamage);
    if (this.hp > 0) {
      this.invulnerableTimer = this.invulnerabilityDuration * 0.6;
      return { damaged: true, absorbedByShield: false, lostLife: false, gameOver: false };
    }

    // HP reached 0 -> lose a life
    this.lives -= 1;
    if (this.lives > 0) {
      this.hp = this.maxHp;
      this.weaponId = 'blaster';
      this.invulnerableTimer = this.invulnerabilityDuration;
      return { damaged: true, absorbedByShield: false, lostLife: true, gameOver: false };
    }

    this.active = false;
    return { damaged: true, absorbedByShield: false, lostLife: true, gameOver: true };
  }

  canUseSpecial() {
    return this.active && this.bombs > 0 && this.specialCooldownRemaining <= 0;
  }

  consumeSpecial() {
    if (!this.canUseSpecial()) return false;
    this.bombs -= 1;
    this.specialCooldownRemaining = WEAPONS_CONFIG.megaBomb.cooldown;
    return true;
  }

  update(dt, inputState, bounds, spawnProjectile) {
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
    }
    if (this.shieldTimer > 0) {
      this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    }
    if (this.rapidFireTimer > 0) {
      this.rapidFireTimer = Math.max(0, this.rapidFireTimer - dt);
    }
    if (this.speedBoostTimer > 0) {
      this.speedBoostTimer = Math.max(0, this.speedBoostTimer - dt);
    }
    if (this.specialCooldownRemaining > 0) {
      this.specialCooldownRemaining = Math.max(0, this.specialCooldownRemaining - dt);
    }

    const effectiveSpeed = this.speedBoostTimer > 0 ? this.baseSpeed * 1.35 : this.baseSpeed;
    this.speed = effectiveSpeed;

    let moveX = inputState.moveX || 0;
    let moveY = inputState.moveY || 0;

    const magnitude = Math.hypot(moveX, moveY);
    if (magnitude > 1) {
      moveX /= magnitude;
      moveY /= magnitude;
    }

    this.x += moveX * effectiveSpeed * dt;
    this.y += moveY * effectiveSpeed * dt;

    const minX = this.width / 2 + this.padding;
    const maxX = bounds.width - this.width / 2 - this.padding;
    const minY = this.height / 2 + this.padding;
    const maxY = bounds.height - this.height / 2 - this.padding;

    if (this.x < minX) this.x = minX;
    if (this.x > maxX) this.x = maxX;
    if (this.y < minY) this.y = minY;
    if (this.y > maxY) this.y = maxY;

    if (this.cooldownRemaining > 0) {
      this.cooldownRemaining = Math.max(0, this.cooldownRemaining - dt);
    }

    if (inputState.fire && this.cooldownRemaining <= 0 && spawnProjectile) {
      const weapon = this.getWeapon();
      const cooldownMult = this.rapidFireTimer > 0 ? 0.6 : 1.0;
      this.cooldownRemaining = weapon.cooldown * cooldownMult;
      this._fireWeapon(weapon, spawnProjectile);
    }
  }

  _fireWeapon(weapon, spawnProjectile) {
    const baseX = this.x + this.projectileConfig.offsetX;
    const baseY = this.y + this.projectileConfig.offsetY;

    const makeProj = (x, y, vx, vy = 0) =>
      new Projectile({
        x,
        y,
        width: weapon.width,
        height: weapon.height,
        speed: weapon.speed,
        vx,
        vy,
        damage: weapon.damage,
        owner: 'player',
        color: weapon.color,
        piercing: weapon.piercing,
        homing: weapon.homing,
        turnRate: weapon.turnRate ?? 5.0,
      });

    if (weapon.pattern === 'double') {
      const dy = weapon.spreadY ?? 12;
      spawnProjectile(makeProj(baseX, baseY - dy, weapon.speed, 0));
      spawnProjectile(makeProj(baseX, baseY + dy, weapon.speed, 0));
      return;
    }

    if (weapon.pattern === 'triple') {
      const angle = weapon.spreadAngle ?? 0.16;
      spawnProjectile(makeProj(baseX, baseY, weapon.speed, 0));
      spawnProjectile(
        makeProj(baseX, baseY - 6, Math.cos(-angle) * weapon.speed, Math.sin(-angle) * weapon.speed)
      );
      spawnProjectile(
        makeProj(baseX, baseY + 6, Math.cos(angle) * weapon.speed, Math.sin(angle) * weapon.speed)
      );
      return;
    }

    spawnProjectile(makeProj(baseX, baseY, weapon.speed, 0));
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
