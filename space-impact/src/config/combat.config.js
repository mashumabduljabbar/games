export const COMBAT_VERSION = '1.6.0';
export const LIFE_OVERFLOW_VERSION = 1;

export const LIFE_CONFIG = Object.freeze({
  defaultStartingLives: 5,
  maxLives: 10,
});

export const COMBO_CONFIG = Object.freeze({
  windowSeconds: 5.0,
  maxScoreMultiplierCap: 4.0, // cap even when combined with X2 power-up
  tiers: Object.freeze([
    { minCombo: 0, maxCombo: 4, multiplier: 1.0 },
    { minCombo: 5, maxCombo: 9, multiplier: 1.1 },
    { minCombo: 10, maxCombo: 19, multiplier: 1.25 },
    { minCombo: 20, maxCombo: 29, multiplier: 1.5 },
    { minCombo: 30, maxCombo: 49, multiplier: 1.75 },
    { minCombo: 50, maxCombo: Infinity, multiplier: 2.0 },
  ]),
});

export const CRITICAL_HIT_CONFIG = Object.freeze({
  baseChance: 0.05, // 5%
  baseDamageMultiplier: 1.5, // 150%
  maxChance: 0.25, // 25%
  maxDamageMultiplier: 2.0, // 200%
  bossPhaseDamageCapRatio: 0.34, // Critical cannot skip a full boss phase
});

export const NEAR_MISS_CONFIG = Object.freeze({
  marginPx: 26, // Separate from hitbox
  scoreBonus: 25,
  cooldownSeconds: 0.25,
  maxBonusPerRun: 2500,
});

export const COMBAT_RANKING_THRESHOLDS = Object.freeze([
  { grade: 'S+', minPoints: 95, label: 'Legenda Tempur' },
  { grade: 'S', minPoints: 85, label: 'Sempurna' },
  { grade: 'A', minPoints: 72, label: 'Sangat Baik' },
  { grade: 'B', minPoints: 58, label: 'Baik' },
  { grade: 'C', minPoints: 42, label: 'Cukup' },
  { grade: 'D', minPoints: 0, label: 'Pemula' },
]);

export function getComboMultiplier(comboCount) {
  const c = Math.max(0, Math.floor(Number(comboCount) || 0));
  for (const tier of COMBO_CONFIG.tiers) {
    if (c >= tier.minCombo && c <= tier.maxCombo) {
      return tier.multiplier;
    }
  }
  return 1.0;
}
