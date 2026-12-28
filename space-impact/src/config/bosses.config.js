export const BOSSES_CONFIG = Object.freeze({
  spawnAfterKills: 10,
  vanguardCore: {
    id: 'vanguardCore',
    name: 'Vanguard Core',
    width: 112,
    height: 92,
    maxHp: 450,
    entryX: 800,
    entrySpeed: 140,
    moveSpeedY: 110,
    contactDamage: 40,
    score: 2500,
    color: '#e11d48',
    phases: [
      { threshold: 1.0, fireInterval: 1.4, pattern: 'single', projectileSpeed: 340, projectileDamage: 20 },
      { threshold: 0.6, fireInterval: 1.15, pattern: 'spread3', projectileSpeed: 370, projectileDamage: 22 },
      { threshold: 0.3, fireInterval: 0.9, pattern: 'spread5', projectileSpeed: 400, projectileDamage: 25 },
    ],
  },
});
