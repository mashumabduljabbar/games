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

export const ADV_POWERUP_INTERVALS = Object.freeze({
  easy: { min: 4, max: 6, firstMin: 3, firstMax: 4.2 },
  normal: { min: 5, max: 8, firstMin: 3.2, firstMax: 4.8 },
  hard: { min: 7, max: 10, firstMin: 3.8, firstMax: 5.0 },
});

export const ADV_POWERUP_DISTRIBUTIONS = Object.freeze({
  easy: {
    health_recovery: 40,
    extra_life: 20,
    energy_shield: 15,
    mega_bomb: 10,
    weapon_triple: 5,
    weapon_plasma: 5,
    rapid_fire: 5,
  },
  normal: {
    health_recovery: 35,
    extra_life: 15,
    energy_shield: 15,
    mega_bomb: 10,
    weapon_triple: 8,
    weapon_plasma: 7,
    rapid_fire: 10,
  },
  hard: {
    health_recovery: 30,
    extra_life: 10,
    energy_shield: 15,
    mega_bomb: 10,
    weapon_triple: 10,
    weapon_plasma: 10,
    rapid_fire: 15,
  },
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
    this.nonHpStreakLowHp = 0;
    this.bossesWithout1Up = 0;
    this.got1UpThisBoss = false;
    this.pendingGuaranteed1Up = false;
    this.pityTriggersThisBoss = 0;
    this.itemSpawnTimer = this._firstItemInterval();
  }

  onBossDefeated() {
    if (this.got1UpThisBoss) {
      this.bossesWithout1Up = 0;
    } else {
      this.bossesWithout1Up += 1;
      if (this.bossesWithout1Up >= 3) {
        this.pendingGuaranteed1Up = true;
      }
    }
    this.got1UpThisBoss = false;
    this.pityTriggersThisBoss = 0;
    this.itemSpawnTimer = this._firstItemInterval();
  }

  _firstItemInterval() {
    const cfg = ADV_POWERUP_INTERVALS[this.difficulty] || ADV_POWERUP_INTERVALS.normal;
    return cfg.firstMin + this.rng() * (cfg.firstMax - cfg.firstMin);
  }

  _nextItemInterval() {
    const cfg = ADV_POWERUP_INTERVALS[this.difficulty] || ADV_POWERUP_INTERVALS.normal;
    return cfg.min + this.rng() * (cfg.max - cfg.min);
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
    const baseWeights = ADV_POWERUP_DISTRIBUTIONS[this.difficulty] || ADV_POWERUP_DISTRIBUTIONS.normal;
    const weights = { ...baseWeights };

    const hpRatio = player && player.active && player.maxHp > 0 ? player.hp / player.maxHp : 1;
    const lives = player?.lives ?? 5;
    const maxLives = player?.maxLives ?? 10;

    let id = null;

    // 1. Guaranteed 1UP Pity after 3 consecutive bosses without 1UP opportunity (bounded, only if lives < maxLives)
    if (this.pendingGuaranteed1Up && lives < maxLives && this.pityTriggersThisBoss < 3) {
      id = 'extra_life';
      this.pendingGuaranteed1Up = false;
      this.bossesWithout1Up = 0;
      this.pityTriggersThisBoss += 1;
    }
    // 2. Guaranteed HP Pity: max 2 consecutive non-HP spawns when HP < 50% (bounded per boss)
    else if (hpRatio < 0.5 && this.nonHpStreakLowHp >= 2 && this.pityTriggersThisBoss < 4) {
      id = 'health_recovery';
      this.nonHpStreakLowHp = 0;
      this.pityTriggersThisBoss += 1;
    }

    if (!id) {
      if (lives >= maxLives) {
        weights.extra_life = 0;
      } else if (lives <= 3) {
        weights.extra_life = Math.round((weights.extra_life || 10) * 1.85);
      }

      if (hpRatio < 0.25) {
        weights.health_recovery = Math.round((weights.health_recovery || 30) * 2.1);
      } else if (hpRatio < 0.5) {
        weights.health_recovery = Math.round((weights.health_recovery || 30) * 1.5);
      }

      if (player && (player.bombs ?? 1) === 0) {
        weights.mega_bomb = Math.round((weights.mega_bomb || 10) * 1.4);
      }
      if (player && (player.shieldTimer ?? 0) <= 0) {
        weights.energy_shield = Math.round((weights.energy_shield || 15) * 1.2);
      }

      const entries = Object.entries(weights).filter(([, w]) => w > 0);
      const total = entries.reduce((s, [, w]) => s + w, 0);
      let roll = this.rng() * total;
      id = entries[0]?.[0] || 'health_recovery';
      for (const [k, w] of entries) {
        roll -= w;
        if (roll <= 0) {
          id = k;
          break;
        }
      }
    }

    // Update pity trackers
    if (id === 'health_recovery') {
      this.nonHpStreakLowHp = 0;
    } else if (hpRatio < 0.5) {
      this.nonHpStreakLowHp += 1;
    }
    if (id === 'extra_life') {
      this.got1UpThisBoss = true;
      this.bossesWithout1Up = 0;
      this.pendingGuaranteed1Up = false;
    }

    // Pick Y strictly outside active hazard zone and HUD margins
    let y = 92 + this.rng() * (this.arenaHeight - 176);
    if (this.activeAttack && y >= this.activeAttack.hazardTop - 20 && y <= this.activeAttack.hazardBottom + 20) {
      y = this.activeAttack.hazardTop > 140 ? 88 : this.arenaHeight - 80;
    }

    return {
      powerUpId: id,
      x: Math.round(this.arenaWidth * 0.72),
      y: Math.round(Math.max(88, Math.min(this.arenaHeight - 76, y))),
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
