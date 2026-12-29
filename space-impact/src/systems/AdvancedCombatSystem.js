import {
  COMBO_CONFIG,
  CRITICAL_HIT_CONFIG,
  NEAR_MISS_CONFIG,
  COMBAT_RANKING_THRESHOLDS,
  getComboMultiplier,
} from '../config/combat.config.js';

export class AdvancedCombatSystem {
  constructor({ random = Math.random, enabled = true } = {}) {
    this.random = random;
    this.enabled = Boolean(enabled);
    this.reset();
  }

  reset() {
    this.combo = 0;
    this.comboTimer = 0;
    this.highestCombo = 0;
    this.comboSum = 0;
    this.comboSamples = 0;

    this.nearMissCooldown = 0;
    this.nearMissScoreTotal = 0;
    this._nearMissedProjectiles = new WeakSet();

    this.stats = {
      damageDealt: 0,
      damageReceived: 0,
      criticalHits: 0,
      criticalDamage: 0,
      highestCombo: 0,
      averageCombo: 0,
      nearMisses: 0,
      healingReceived: 0,
      hpOverflowGenerated: 0,
      additionalLivesEarned: 0,
      livesConsumed: 0,
    };
  }

  update(dt, paused = false) {
    if (paused) return;
    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.resetCombo();
      }
    }
    if (this.nearMissCooldown > 0) {
      this.nearMissCooldown = Math.max(0, this.nearMissCooldown - dt);
    }
  }

  registerKill() {
    this.combo += 1;
    this.comboTimer = COMBO_CONFIG.windowSeconds;
    this.comboSum += this.combo;
    this.comboSamples += 1;
    if (this.combo > this.highestCombo) {
      this.highestCombo = this.combo;
      this.stats.highestCombo = this.highestCombo;
    }
    this.stats.averageCombo = Math.round((this.comboSum / Math.max(1, this.comboSamples)) * 10) / 10;
    return {
      combo: this.combo,
      multiplier: getComboMultiplier(this.combo),
      windowRemaining: this.comboTimer,
    };
  }

  resetCombo() {
    this.combo = 0;
    this.comboTimer = 0;
  }

  getScoreMultiplier(extraMultiplier = 1.0) {
    const comboMult = this.enabled ? getComboMultiplier(this.combo) : 1.0;
    return Math.min(COMBO_CONFIG.maxScoreMultiplierCap, comboMult * (Number(extraMultiplier) || 1.0));
  }

  rollCriticalHit(baseDamage, { bonusChance = 0, bonusMultiplier = 0, targetMaxHp = null, isBoss = false } = {}) {
    const cleanBase = Math.max(1, Number(baseDamage) || 1);
    if (!this.enabled) {
      return { damage: Math.round(cleanBase), isCritical: false, multiplier: 1.0 };
    }

    const chance = Math.min(CRITICAL_HIT_CONFIG.maxChance, Math.max(0, CRITICAL_HIT_CONFIG.baseChance + bonusChance));
    const isCritical = this.random() < chance;
    if (!isCritical) {
      this.stats.damageDealt += Math.round(cleanBase);
      return { damage: Math.round(cleanBase), isCritical: false, multiplier: 1.0 };
    }

    const mult = Math.min(
      CRITICAL_HIT_CONFIG.maxDamageMultiplier,
      Math.max(1.0, CRITICAL_HIT_CONFIG.baseDamageMultiplier + bonusMultiplier)
    );
    let finalDamage = Math.round(cleanBase * mult);

    // Boss phase protection: a single critical hit cannot skip an entire boss phase
    if (isBoss && targetMaxHp && targetMaxHp > 0) {
      const phaseCap = Math.max(1, Math.floor(targetMaxHp * CRITICAL_HIT_CONFIG.bossPhaseDamageCapRatio));
      finalDamage = Math.min(finalDamage, phaseCap);
    }

    this.stats.damageDealt += finalDamage;
    this.stats.criticalHits += 1;
    this.stats.criticalDamage += finalDamage;
    return { damage: finalDamage, isCritical: true, multiplier: mult };
  }

  checkNearMiss(player, enemyProjectile) {
    if (!this.enabled || !player || !player.active || !enemyProjectile || !enemyProjectile.active) {
      return { triggered: false, scoreBonus: 0 };
    }
    if (this.nearMissCooldown > 0 || this._nearMissedProjectiles.has(enemyProjectile)) {
      return { triggered: false, scoreBonus: 0 };
    }

    const pb = player.getBounds ? player.getBounds() : { left: player.x - 20, right: player.x + 20, top: player.y - 12, bottom: player.y + 12 };
    const eb = enemyProjectile.getBounds
      ? enemyProjectile.getBounds()
      : { left: enemyProjectile.x - 5, right: enemyProjectile.x + 5, top: enemyProjectile.y - 5, bottom: enemyProjectile.y + 5 };

    // Must NOT be colliding
    const colliding = !(eb.right < pb.left || eb.left > pb.right || eb.bottom < pb.top || eb.top > pb.bottom);
    if (colliding) {
      return { triggered: false, scoreBonus: 0 };
    }

    const m = NEAR_MISS_CONFIG.marginPx;
    const withinMargin = !(
      eb.right < pb.left - m ||
      eb.left > pb.right + m ||
      eb.bottom < pb.top - m ||
      eb.top > pb.bottom + m
    );
    if (!withinMargin) {
      return { triggered: false, scoreBonus: 0 };
    }

    this._nearMissedProjectiles.add(enemyProjectile);
    this.nearMissCooldown = NEAR_MISS_CONFIG.cooldownSeconds;
    this.stats.nearMisses += 1;

    const remainingCap = Math.max(0, NEAR_MISS_CONFIG.maxBonusPerRun - this.nearMissScoreTotal);
    const bonus = Math.min(NEAR_MISS_CONFIG.scoreBonus, remainingCap);
    this.nearMissScoreTotal += bonus;
    return { triggered: true, scoreBonus: bonus };
  }

  recordDamageReceived(amount, lostLife = false) {
    this.stats.damageReceived += Math.max(0, Math.round(Number(amount) || 0));
    if (lostLife) {
      this.stats.livesConsumed += 1;
      this.resetCombo();
    }
  }

  recordHealing({ healedActive = 0, overflowHP = 0, livesAdded = 0 } = {}) {
    this.stats.healingReceived += Math.max(0, Math.round(healedActive));
    this.stats.hpOverflowGenerated += Math.max(0, Math.round(overflowHP));
    this.stats.additionalLivesEarned += Math.max(0, Math.round(livesAdded));
  }

  getStatsSnapshot() {
    return { ...this.stats };
  }
}

export function calculateCombatRanking({
  completed = false,
  gameType = 'campaign',
  difficulty = 'normal',
  accuracyPercent = 0,
  damageReceived = 0,
  bossesDefeated = 0,
  highestCombo = 0,
  survivalWave = 0,
} = {}) {
  let points = 0;

  if (gameType === 'survival') {
    points += Math.min(45, survivalWave * 2.2);
    points += Math.min(20, bossesDefeated * 6);
  } else if (gameType === 'bossRush') {
    points += completed ? 45 : Math.min(35, bossesDefeated * 4);
    points += Math.min(20, bossesDefeated * 2);
  } else {
    points += completed ? 45 : 15;
    points += Math.min(15, bossesDefeated * 10);
  }

  points += Math.min(18, Math.round((Math.max(0, Math.min(100, accuracyPercent)) / 100) * 18));
  points += Math.min(15, Math.round((Math.min(50, highestCombo) / 50) * 15));

  // Low damage bonus (does NOT scale with extra lives)
  if (damageReceived === 0) points += 12;
  else if (damageReceived <= 60) points += 8;
  else if (damageReceived <= 150) points += 4;

  // Difficulty bonus
  if (difficulty === 'hard') points += 8;
  else if (difficulty === 'normal') points += 4;

  const finalPoints = Math.max(0, Math.min(100, Math.round(points)));
  for (const t of COMBAT_RANKING_THRESHOLDS) {
    if (finalPoints >= t.minPoints) {
      return { grade: t.grade, label: t.label, points: finalPoints };
    }
  }
  return { grade: 'D', label: 'Pemula', points: finalPoints };
}
