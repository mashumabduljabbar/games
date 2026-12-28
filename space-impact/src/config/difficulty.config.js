export const DIFFICULTY_CONFIG = Object.freeze({
  easy: {
    id: 'easy',
    label: 'Mudah',
    startingLives: 5,
    enemySpeedMultiplier: 0.75,
    enemyHpMultiplier: 0.75,
    powerUpDropChance: 0.4,
    scoreMultiplier: 1.0,
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    startingLives: 3,
    enemySpeedMultiplier: 1.0,
    enemyHpMultiplier: 1.0,
    powerUpDropChance: 0.28,
    scoreMultiplier: 1.5,
  },
  hard: {
    id: 'hard',
    label: 'Sulit',
    startingLives: 2,
    enemySpeedMultiplier: 1.3,
    enemyHpMultiplier: 1.5,
    powerUpDropChance: 0.16,
    scoreMultiplier: 2.0,
  },
});

export function getDifficultyConfig(id) {
  return DIFFICULTY_CONFIG[id] || DIFFICULTY_CONFIG.normal;
}
