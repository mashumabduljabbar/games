import {
  ADVANCED_BOSS_RUSH_MODIFIERS,
  TELEGRAPH_BY_DIFFICULTY,
  DYNAMIC_POWERUP_SPAWN_CONFIG,
  getBossAttacks,
} from '../config/boss-attacks.config.js';
import { createSeededRandom } from './CalendarSystem.js';

export const ATTACK_STAGE = Object.freeze({
  IDLE: 'idle',
  PREPARATION: 'preparation',
  WARNING: 'warning',
  ATTACK: 'attack',
  RECOVERY: 'recovery',
});

export class AdvancedBossAttackSystem {
  constructor({ difficulty = 'normal', seed = 'boss_rush_seed', arenaHeight = 540, arenaWidth = 960 } = {}) {
    this.difficulty = difficulty;
    this.arenaWidth = arenaWidth;
    this.arenaHeight = arenaHeight;
    this.rng = createSeededRandom(seed);
    this.reset();
  }

  reset() {
    this.activeAttack = null; // { spec, stage, timer, lockedY, damageTickTimer, activeHazards }
    this.lastAttackId = null;
    this.cooldowns = new Map();
    this.itemSpawnTimer = this._nextItemInterval();
  }

  _nextItemInterval() {
    const { minIntervalSeconds, maxIntervalSeconds } = DYNAMIC_POWERUP_SPAWN_CONFIG;
    return minIntervalSeconds + this.rng() * (maxIntervalSeconds - minIntervalSeconds);
  }

  getTelegraphDuration(spec) {
    const range = TELEGRAPH_BY_DIFFICULTY[this.difficulty] || TELEGRAPH_BY_DIFFICULTY.normal;
    const base = spec?.telegraphDuration ?? range.defaultSec;
    return Math.max(range.min, Math.min(range.max, base));
  }

  selectNextAttack(bossId, phase = 1) {
    const all = getBossAttacks(bossId);
    const eligible = all.filter((a) => {
      const cd = this.cooldowns.get(a.attackId) || 0;
      return a.phaseRequirement <= phase && cd <= 0;
    });
    if (eligible.length === 0) return null;

    // Prevent immediate repeat when alternatives exist
    const nonRepeat = eligible.filter((a) => a.attackId !== this.lastAttackId);
    const pool = nonRepeat.length > 0 ? nonRepeat : eligible;

    const totalWeight = pool.reduce((sum, a) => sum + (a.attackWeight || 10), 0);
    let roll = this.rng() * totalWeight;
    for (const item of pool) {
      roll -= item.attackWeight || 10;
      if (roll <= 0) return item;
    }
    return pool[pool.length - 1];
  }

  startAttack(bossId, phase = 1, playerY = 270) {
    if (this.activeAttack) return null;
    const spec = this.selectNextAttack(bossId, phase);
    if (!spec) return null;

    // Clamp locked target Y so a safe zone ALWAYS remains reachable above or below
    const halfH = Math.min(spec.hazardHeight / 2, this.arenaHeight * 0.22);
    const lockedY = Math.max(halfH + 40, Math.min(this.arenaHeight - halfH - 40, playerY));

    this.lastAttackId = spec.attackId;
    this.activeAttack = {
      spec,
      stage: ATTACK_STAGE.PREPARATION,
      timer: spec.prepDuration,
      lockedY,
      hazardTop: lockedY - halfH,
      hazardBottom: lockedY + halfH,
      damageTickTimer: 0,
      damageDealtCount: 0,
    };
    return this.activeAttack;
  }

  update(dt, { paused = false, player = null, activeItemsCount = 0 } = {}) {
    if (paused) return { stageChanged: false, damageTick: 0, spawnPowerUp: null };

    // Tick cooldowns
    for (const [id, cd] of this.cooldowns.entries()) {
      const next = Math.max(0, cd - dt);
      if (next <= 0) this.cooldowns.delete(id);
      else this.cooldowns.set(id, next);
    }

    let stageChanged = false;
    let damageTick = 0;

    if (this.activeAttack) {
      const cur = this.activeAttack;
      cur.timer -= dt;

      if (cur.stage === ATTACK_STAGE.PREPARATION && cur.timer <= 0) {
        cur.stage = ATTACK_STAGE.WARNING;
        cur.timer = this.getTelegraphDuration(cur.spec);
        stageChanged = true;
      } else if (cur.stage === ATTACK_STAGE.WARNING && cur.timer <= 0) {
        cur.stage = ATTACK_STAGE.ATTACK;
        cur.timer = cur.spec.activeDuration;
        cur.damageTickTimer = 0; // First tick ready on contact
        stageChanged = true;
      } else if (cur.stage === ATTACK_STAGE.ATTACK) {
        // Damage ONLY active during ATTACK stage, gated by damageInterval (never every frame!)
        cur.damageTickTimer -= dt;
        if (player && player.active && player.y >= cur.hazardTop && player.y <= cur.hazardBottom) {
          if (cur.damageTickTimer <= 0) {
            damageTick = Math.round(cur.spec.damage * ADVANCED_BOSS_RUSH_MODIFIERS.damageMultiplier);
            cur.damageTickTimer = cur.spec.damageInterval;
            cur.damageDealtCount += 1;
          }
        }
        if (cur.timer <= 0) {
          cur.stage = ATTACK_STAGE.RECOVERY;
          cur.timer = cur.spec.recoveryDuration;
          stageChanged = true;
        }
      } else if (cur.stage === ATTACK_STAGE.RECOVERY && cur.timer <= 0) {
        this.cooldowns.set(cur.spec.attackId, cur.spec.cooldown);
        this.activeAttack = null;
        stageChanged = true;
      }
    }

    // Dynamic Power-Up Spawner (respects pause, active cap, adaptive weights, and safe-zone placement)
    let spawnPowerUp = null;
    this.itemSpawnTimer -= dt;
    if (this.itemSpawnTimer <= 0) {
      this.itemSpawnTimer = this._nextItemInterval();
      if (activeItemsCount < DYNAMIC_POWERUP_SPAWN_CONFIG.maxActiveItems) {
        spawnPowerUp = this.pickSafePowerUpSpawn(player);
      }
    }

    return { stageChanged, damageTick, spawnPowerUp };
  }

  pickSafePowerUpSpawn(player = null) {
    const baseWeights = DYNAMIC_POWERUP_SPAWN_CONFIG.weights;
    const weights = { ...baseWeights };

    // v1.10.3 Adaptive Power-Up Drop (bounded, fair, never guarantees infinite healing)
    if (player && player.active) {
      const hpRatio = player.maxHp > 0 ? player.hp / player.maxHp : 1;
      if (hpRatio < 0.45) {
        weights.health_recovery = Math.round(baseWeights.health_recovery * 1.65);
      }
      if ((player.bombs ?? 1) === 0) {
        weights.mega_bomb = Math.round(baseWeights.mega_bomb * 1.5);
      }
      if ((player.shieldTimer ?? 0) <= 0) {
        weights.shield = Math.round(baseWeights.shield * 1.25);
      }
      if ((player.lives ?? 5) >= (player.maxLives ?? 10)) {
        weights.extra_life = 0; // No wasted 1UP when already at 10 lives
      }
    }

    const entries = Object.entries(weights).filter(([, w]) => w > 0);
    const total = entries.reduce((s, [, w]) => s + w, 0);
    let roll = this.rng() * total;
    let id = entries[0][0];
    for (const [k, w] of entries) {
      roll -= w;
      if (roll <= 0) {
        id = k;
        break;
      }
    }

    // Pick Y strictly outside active hazard zone
    let y = 80 + this.rng() * (this.arenaHeight - 160);
    if (this.activeAttack && y >= this.activeAttack.hazardTop - 20 && y <= this.activeAttack.hazardBottom + 20) {
      y = this.activeAttack.hazardTop > 120 ? 70 : this.arenaHeight - 70;
    }

    return {
      powerUpId: id,
      x: Math.round(this.arenaWidth * 0.65),
      y: Math.round(y),
    };
  }

  hasReachableSafeZone() {
    if (!this.activeAttack) return true;
    const topSafe = this.activeAttack.hazardTop;
    const bottomSafe = this.arenaHeight - this.activeAttack.hazardBottom;
    // At least 60px of safe vertical space must exist
    return Math.max(topSafe, bottomSafe) >= 60;
  }
}
