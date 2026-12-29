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
    this.maxLives = Math.max(10, this.config.maxLives ?? 10);
    const initialTotal = Math.max(1, Math.min(this.maxLives, this.startingLives || 5));
    this.reserveLives = Array(Math.max(0, initialTotal - 1)).fill(100);
    this.lives = 1 + this.reserveLives.length;
    this.lifeOverflowVersion = 1;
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

  getLifeSnapshot() {
    const reserves = Array.isArray(this.reserveLives) ? [...this.reserveLives] : [];
    const partialReserves = reserves.filter((p) => p < 100);
    return {
      activeHP: this.hp,
      maxHP: this.maxHp,
      lives: this.active ? 1 + reserves.length : 0,
      maxLives: this.maxLives,
      reserveLives: reserves,
      fullReservesCount: reserves.filter((p) => p >= 100).length,
      partialReservePercent: partialReserves.length > 0 ? Math.round(partialReserves[0]) : 0,
      lifeOverflowVersion: this.lifeOverflowVersion || 1,
    };
  }

  heal(amount, { allowOverflow = false } = {}) {
    const cleanAmt = Math.max(0, Number(amount) || 0);
    if (cleanAmt <= 0 || !this.active) {
      return { healedActive: 0, overflowHP: 0, reservePercentAdded: 0, livesAdded: 0, atMaxCapacity: false };
    }

    const beforeHp = this.hp;
    const needed = Math.max(0, this.maxHp - this.hp);
    const healedActive = Math.min(needed, cleanAmt);
    this.hp = Math.min(this.maxHp, this.hp + healedActive);

    const overflowHP = Math.max(0, beforeHp + cleanAmt - this.maxHp);
    if (!allowOverflow || overflowHP <= 0) {
      return { healedActive, overflowHP: 0, reservePercentAdded: 0, livesAdded: 0, atMaxCapacity: false };
    }

    if (!Array.isArray(this.reserveLives)) {
      this.reserveLives = Array(Math.max(0, (this.lives || 1) - 1)).fill(100);
    }

    let remainingPct = (overflowHP / Math.max(1, this.maxHp)) * 100;
    let reservePercentAdded = 0;
    let livesAdded = 0;

    // 1. Fill existing partial reserve lives first
    for (let i = 0; i < this.reserveLives.length && remainingPct > 0; i++) {
      if (this.reserveLives[i] < 100) {
        const room = 100 - this.reserveLives[i];
        const add = Math.min(room, remainingPct);
        this.reserveLives[i] = Math.min(100, Math.round((this.reserveLives[i] + add) * 100) / 100);
        remainingPct -= add;
        reservePercentAdded += add;
      }
    }

    // 2. Create new reserve lives while total lives < maxLives
    while (remainingPct > 0 && 1 + this.reserveLives.length < this.maxLives) {
      const add = Math.min(100, remainingPct);
      this.reserveLives.push(Math.round(add * 100) / 100);
      remainingPct -= add;
      reservePercentAdded += add;
      livesAdded += 1;
    }

    this.lives = 1 + this.reserveLives.length;
    const allFull = this.lives >= this.maxLives && this.reserveLives.every((p) => p >= 100);
    return {
      healedActive,
      overflowHP,
      reservePercentAdded: Math.round(reservePercentAdded * 100) / 100,
      livesAdded,
      atMaxCapacity: allFull && remainingPct > 0,
    };
  }

  addLife(amount = 1) {
    if (!Array.isArray(this.reserveLives)) {
      this.reserveLives = Array(Math.max(0, (this.lives || 1) - 1)).fill(100);
    }
    let added = 0;
    let filledPartial = false;
    const count = Math.max(1, Math.floor(Number(amount) || 1));

    for (let i = 0; i < count; i++) {
      if (1 + this.reserveLives.length < this.maxLives) {
        this.reserveLives.push(100);
        added += 1;
      } else {
        // Fallback at max lives (10): complete an existing partial reserve if present
        const partialIdx = this.reserveLives.findIndex((p) => p < 100);
        if (partialIdx !== -1) {
          this.reserveLives[partialIdx] = 100;
          filledPartial = true;
        }
      }
    }

    this.lives = this.active ? 1 + this.reserveLives.length : 0;
    const atMax = this.lives >= this.maxLives && this.reserveLives.every((p) => p >= 100);
    return { added, filledPartial, atMax, lives: this.lives };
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

    // HP reached 0 -> lose a life (consume partial reserve first if available)
    if (!Array.isArray(this.reserveLives)) {
      this.reserveLives = Array(Math.max(0, (this.lives || 1) - 1)).fill(100);
    }
    // Sync if external code directly mutated player.lives (e.g. player.lives = 1)
    const expectedReserves = Math.max(0, (this.lives || 1) - 1);
    if (this.reserveLives.length > expectedReserves) {
      this.reserveLives = this.reserveLives.slice(0, expectedReserves);
    }
    if (this.reserveLives.length > 0) {
      const partialIdx = this.reserveLives.findIndex((p) => p < 100);
      const useIdx = partialIdx !== -1 ? partialIdx : this.reserveLives.length - 1;
      const pct = this.reserveLives.splice(useIdx, 1)[0];
      this.lives = 1 + this.reserveLives.length;
      this.hp = Math.max(1, Math.round(this.maxHp * (pct / 100)));
      this.weaponId = 'blaster';
      this.invulnerableTimer = this.invulnerabilityDuration;
      return {
        damaged: true,
        absorbedByShield: false,
        lostLife: true,
        gameOver: false,
        respawnPercent: pct,
      };
    }

    this.lives = 0;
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
