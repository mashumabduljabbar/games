import { POWERUPS_CONFIG, WEAPONS_CONFIG } from '../config/weapons.config.js';
import { PowerUp } from '../entities/PowerUp.js';

export class CombatSystem {
  constructor({ eventBus = null, scoreSystem = null, random = Math.random, dropChance = null } = {}) {
    this.eventBus = eventBus;
    this.scoreSystem = scoreSystem;
    this.random = random;
    this.dropChance = dropChance ?? POWERUPS_CONFIG.dropChance;
    this.megaBombFlashTimer = 0;
  }

  update(dt) {
    if (this.megaBombFlashTimer > 0) {
      this.megaBombFlashTimer = Math.max(0, this.megaBombFlashTimer - dt);
    }
  }

  handleProjectileHitEnemy(projectile, enemy, entityManager, gameState) {
    if (projectile.piercing) {
      if (projectile.hitTargets.has(enemy)) return false;
      projectile.hitTargets.add(enemy);
    } else {
      projectile.active = false;
    }

    const destroyed = enemy.takeDamage(projectile.damage);
    if (destroyed) {
      gameState.hits += 1;
      if (this.scoreSystem) {
        this.scoreSystem.addKill(enemy.score);
      }
      this.maybeSpawnPowerUp(enemy.x, enemy.y, entityManager);
      if (this.eventBus) {
        this.eventBus.emit('enemy:destroyed', { enemy, hits: gameState.hits });
      }
    }
    return destroyed;
  }

  handleProjectileHitBoss(projectile, boss, gameState) {
    // Do not allow damaging boss before it finishes entering the arena
    if (!boss.entered) {
      return false;
    }

    if (projectile.piercing) {
      if (projectile.hitTargets.has(boss)) return false;
      projectile.hitTargets.add(boss);
    } else {
      projectile.active = false;
    }

    const defeated = boss.takeDamage(projectile.damage);
    if (!defeated && boss._lastPhaseChanged && this.eventBus) {
      boss._lastPhaseChanged = false;
      this.eventBus.emit('boss:phase', { boss, phaseInfo: boss.getPhaseInfo() });
    }
    if (defeated) {
      gameState.bossesDefeated = (gameState.bossesDefeated || 0) + 1;
      if (this.scoreSystem) {
        this.scoreSystem.addKill(boss.score);
      }
      if (this.eventBus) {
        this.eventBus.emit('boss:defeated', { boss });
      }
    }
    return defeated;
  }

  handlePlayerDamaged(player, damage, onGameOver) {
    const result = player.takeDamage(damage);
    if (result.damaged && this.scoreSystem) {
      this.scoreSystem.resetCombo();
    }
    if (result.absorbedByShield && this.eventBus) {
      this.eventBus.emit('shield:broken', { player });
    }
    if (result.damaged && player.active && player.hp > 0 && player.hp / player.maxHp <= 0.3 && this.eventBus) {
      this.eventBus.emit('player:hp_critical', { hp: player.hp, maxHp: player.maxHp });
    }
    if (result.gameOver && onGameOver) {
      onGameOver();
    }
    if (this.eventBus) {
      this.eventBus.emit('player:damaged', result);
    }
    return result;
  }

  applyPowerUp(player, powerUp) {
    const def = powerUp.definition;
    powerUp.active = false;
    let detail = def.label;

    if (def.kind === 'weapon') {
      player.setWeapon(def.weaponId);
      detail = `${def.label} aktif`;
    } else if (def.kind === 'bomb') {
      const before = player.bombs;
      player.addBomb(def.amount ?? 1);
      detail = player.bombs > before ? `+${player.bombs - before} Amunisi Bom` : 'AMUNISI MAKSIMUM';
    } else if (def.kind === 'shield') {
      const wasActive = player.shieldTimer > 0;
      player.activateShield(def.duration ?? 12.0);
      detail = wasActive ? 'SHIELD DIPERBARUI' : `Perisai aktif — ${Math.round(def.duration ?? 12)} dtk`;
    } else if (def.kind === 'heal') {
      const healRes = player.heal(def.amount ?? 35, { allowOverflow: true });
      const gained = Math.round(healRes.healedActive);
      if (gained > 0 && healRes.reservePercentAdded > 0) {
        detail = `+${gained} HP • Overflow +${Math.round(healRes.reservePercentAdded)}%`;
      } else if (gained > 0) {
        detail = `+${gained} HP`;
      } else if (healRes.reservePercentAdded > 0) {
        detail = `HP Overflow +${Math.round(healRes.reservePercentAdded)}% Cadangan`;
      } else if (healRes.atMaxCapacity) {
        detail = 'NYAWA MAKSIMUM';
      } else {
        detail = 'HP SUDAH PENUH';
      }
    } else if (def.kind === 'life') {
      const lifeRes = player.addLife(def.amount ?? 1);
      if (lifeRes.added > 0) {
        detail = '+1 Nyawa';
      } else if (lifeRes.filledPartial) {
        detail = 'Cadangan Nyawa Penuh!';
      } else {
        detail = 'NYAWA MAKSIMUM';
      }
    } else if (def.kind === 'buff') {
      const dur = Math.round(def.duration ?? 12);
      if (def.buff === 'scoreMultiplier' && this.scoreSystem) {
        this.scoreSystem.activateMultiplier(def.multiplier ?? 2, def.duration ?? 15.0);
      } else {
        player.activateBuff(def.buff, def.duration ?? 12.0);
      }
      detail = `${def.label} — ${dur} dtk`;
    }

    if (this.eventBus) {
      this.eventBus.emit('powerup:collected', { definition: def, detail });
    }
  }

  triggerMegaBomb(player, entityManager, gameState) {
    if (!player.consumeSpecial()) return false;

    this.megaBombFlashTimer = WEAPONS_CONFIG.megaBomb.flashDuration;

    // Clear all enemy projectiles
    for (let i = 0; i < entityManager.projectiles.length; i += 1) {
      if (entityManager.projectiles[i].owner === 'enemy') {
        entityManager.projectiles[i].active = false;
      }
    }

    // Destroy all regular enemies
    for (let i = 0; i < entityManager.enemies.length; i += 1) {
      const enemy = entityManager.enemies[i];
      if (!enemy.active) continue;
      enemy.active = false;
      gameState.hits += 1;
      if (this.scoreSystem) {
        this.scoreSystem.addKill(enemy.score);
      }
    }

    // Deal heavy damage to active boss
    if (entityManager.boss && entityManager.boss.active) {
      const defeated = entityManager.boss.takeDamage(WEAPONS_CONFIG.megaBomb.bossDamage);
      if (defeated) {
        gameState.bossesDefeated = (gameState.bossesDefeated || 0) + 1;
        if (this.scoreSystem) {
          this.scoreSystem.addKill(entityManager.boss.score);
        }
        if (this.eventBus) {
          this.eventBus.emit('boss:defeated', { boss: entityManager.boss });
        }
      }
    }

    if (this.eventBus) {
      this.eventBus.emit('weapon:megabomb', { bombsLeft: player.bombs });
    }
    return true;
  }

  maybeSpawnPowerUp(x, y, entityManager) {
    if (this.random() > this.dropChance) return null;

    const types = POWERUPS_CONFIG.types;
    const totalWeight = types.reduce((acc, item) => acc + item.weight, 0);
    let roll = this.random() * totalWeight;
    let chosen = types[0];
    for (let i = 0; i < types.length; i += 1) {
      roll -= types[i].weight;
      if (roll <= 0) {
        chosen = types[i];
        break;
      }
    }

    const powerUp = new PowerUp({
      x,
      y,
      width: POWERUPS_CONFIG.width,
      height: POWERUPS_CONFIG.height,
      speed: POWERUPS_CONFIG.speed,
      definition: chosen,
    });
    entityManager.addPowerUp(powerUp);
    return powerUp;
  }
}
