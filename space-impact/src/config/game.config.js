export const GAME_CONFIG = Object.freeze({
  version: '1.2.1-p1',
  logicalWidth: 960,
  logicalHeight: 540,
  maxDeltaSeconds: 0.05,
  maxDevicePixelRatio: 2,
  maxActiveEnemies: 16,
  maxActiveProjectiles: 48,

  player: {
    startX: 110,
    startY: 270,
    width: 52,
    height: 28,
    speed: 360,
    fireCooldown: 0.18,
    padding: 16,
    maxHp: 100,
    startingLives: 3,
    maxLives: 5,
    invulnerabilityDuration: 1.5,
    startingBombs: 1,
    maxBombs: 3,
  },

  projectile: {
    width: 18,
    height: 6,
    speed: 720,
    offsetX: 30,
    offsetY: 0,
  },

  enemy: {
    width: 40,
    height: 30,
    minSpeed: 150,
    maxSpeed: 240,
    spawnInterval: 1.15,
    spawnPaddingY: 36,
    cullMargin: 60,
  },

  score: {
    comboTimeout: 3.5,
    maxCombo: 20,
  },

  background: {
    starCount: 70,
    minStarSpeed: 30,
    maxStarSpeed: 130,
  },
});
