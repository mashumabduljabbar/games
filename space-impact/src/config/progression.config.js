export const PROGRESSION_VERSION = 1;
export const MIN_PLAYER_LEVEL = 1;
export const MAX_PLAYER_LEVEL = 100;
export const MAX_XP_HISTORY = 100;
export const MAX_PROCESSED_REWARD_IDS = 500;

/**
 * Calculate XP required to advance from `level` to `level + 1`.
 * Formula: round to nearest 50 of (250 + 22 * level + 2.4 * level^2).
 * At MAX_PLAYER_LEVEL (100), returns 0.
 */
export function xpRequiredForNextLevel(level) {
  const lvl = Math.floor(Number(level) || MIN_PLAYER_LEVEL);
  if (lvl < MIN_PLAYER_LEVEL) return 0;
  if (lvl >= MAX_PLAYER_LEVEL) return 0;
  const raw = 250 + 22 * lvl + 2.4 * lvl * lvl;
  return Math.round(raw / 50) * 50;
}

/**
 * Build cumulative XP thresholds for levels 1..100.
 * LEVEL_CUMULATIVE_XP[level] = minimum totalXP required to reach `level`.
 */
export const LEVEL_CUMULATIVE_XP = (() => {
  const table = [0, 0]; // index 0 unused, level 1 starts at 0 XP
  let acc = 0;
  for (let lvl = MIN_PLAYER_LEVEL; lvl < MAX_PLAYER_LEVEL; lvl++) {
    acc += xpRequiredForNextLevel(lvl);
    table[lvl + 1] = acc;
  }
  return Object.freeze(table);
})();

export const MAX_LEVEL_TOTAL_XP = LEVEL_CUMULATIVE_XP[MAX_PLAYER_LEVEL];

export const RANKS_CATALOG = Object.freeze([
  {
    id: 'cadet',
    name: 'Cadet',
    minLevel: 1,
    maxLevel: 4,
    color: '#94a3b8',
    accent: '#cbd5e1',
    badgePath: './assets/ranks/cadet.svg',
  },
  {
    id: 'rookie-pilot',
    name: 'Rookie Pilot',
    minLevel: 5,
    maxLevel: 9,
    color: '#60a5fa',
    accent: '#93c5fd',
    badgePath: './assets/ranks/rookie-pilot.svg',
  },
  {
    id: 'junior-pilot',
    name: 'Junior Pilot',
    minLevel: 10,
    maxLevel: 14,
    color: '#38bdf8',
    accent: '#7dd3fc',
    badgePath: './assets/ranks/junior-pilot.svg',
  },
  {
    id: 'senior-pilot',
    name: 'Senior Pilot',
    minLevel: 15,
    maxLevel: 19,
    color: '#2dd4bf',
    accent: '#5eead4',
    badgePath: './assets/ranks/senior-pilot.svg',
  },
  {
    id: 'lieutenant',
    name: 'Lieutenant',
    minLevel: 20,
    maxLevel: 24,
    color: '#34d399',
    accent: '#6ee7b7',
    badgePath: './assets/ranks/lieutenant.svg',
  },
  {
    id: 'captain',
    name: 'Captain',
    minLevel: 25,
    maxLevel: 29,
    color: '#4ade80',
    accent: '#86efac',
    badgePath: './assets/ranks/captain.svg',
  },
  {
    id: 'major',
    name: 'Major',
    minLevel: 30,
    maxLevel: 34,
    color: '#a3e635',
    accent: '#bef264',
    badgePath: './assets/ranks/major.svg',
  },
  {
    id: 'commander',
    name: 'Commander',
    minLevel: 35,
    maxLevel: 39,
    color: '#facc15',
    accent: '#fde047',
    badgePath: './assets/ranks/commander.svg',
  },
  {
    id: 'colonel',
    name: 'Colonel',
    minLevel: 40,
    maxLevel: 49,
    color: '#fbbf24',
    accent: '#fcd34d',
    badgePath: './assets/ranks/colonel.svg',
  },
  {
    id: 'fleet-captain',
    name: 'Fleet Captain',
    minLevel: 50,
    maxLevel: 59,
    color: '#fb923c',
    accent: '#fdba74',
    badgePath: './assets/ranks/fleet-captain.svg',
  },
  {
    id: 'commodore',
    name: 'Commodore',
    minLevel: 60,
    maxLevel: 69,
    color: '#f87171',
    accent: '#fca5a5',
    badgePath: './assets/ranks/commodore.svg',
  },
  {
    id: 'admiral',
    name: 'Admiral',
    minLevel: 70,
    maxLevel: 79,
    color: '#e879f9',
    accent: '#f0abfc',
    badgePath: './assets/ranks/admiral.svg',
  },
  {
    id: 'galactic-admiral',
    name: 'Galactic Admiral',
    minLevel: 80,
    maxLevel: 89,
    color: '#c084fc',
    accent: '#d8b4fe',
    badgePath: './assets/ranks/galactic-admiral.svg',
  },
  {
    id: 'supreme-commander',
    name: 'Supreme Commander',
    minLevel: 90,
    maxLevel: 99,
    color: '#818cf8',
    accent: '#a5b4fc',
    badgePath: './assets/ranks/supreme-commander.svg',
  },
  {
    id: 'multiverse-legend',
    name: 'Multiverse Legend',
    minLevel: 100,
    maxLevel: 100,
    color: '#ffd700',
    accent: '#fff3b0',
    badgePath: './assets/ranks/multiverse-legend.svg',
  },
]);

export function getRankForLevel(level) {
  const clamped = Math.max(MIN_PLAYER_LEVEL, Math.min(MAX_PLAYER_LEVEL, Math.floor(Number(level) || 1)));
  for (const rank of RANKS_CATALOG) {
    if (clamped >= rank.minLevel && clamped <= rank.maxLevel) {
      return rank;
    }
  }
  return RANKS_CATALOG[0];
}

export function getRankById(rankId) {
  return RANKS_CATALOG.find((r) => r.id === rankId) || RANKS_CATALOG[0];
}

export const DIFFICULTY_XP_MULTIPLIER = Object.freeze({
  easy: 1.0,
  normal: 1.25,
  hard: 1.5,
});

export function getDifficultyXpMultiplier(difficulty) {
  return DIFFICULTY_XP_MULTIPLIER[difficulty] ?? 1.0;
}

export const XP_REWARDS = Object.freeze({
  enemies: Object.freeze({
    scout: 5,
    striker: 10,
    heavy: 20,
    elite: 35,
  }),
  boss: Object.freeze({
    classic: 100,
    modernByLevel: Object.freeze({
      1: 150,
      2: 165,
      3: 180,
      4: 200,
      5: 215,
      6: 230,
      7: 250,
      8: 265,
      9: 280,
      10: 300,
      11: 320,
      12: 340,
      13: 360,
      14: 380,
      15: 400,
    }),
  }),
  milestones: Object.freeze({
    levelComplete: 100,
    chapterComplete: 300,
    classicCampaignComplete: 750,
    modernCampaignComplete: 1500,
    classicBossRushComplete: 750,
    modernBossRushComplete: 1500,
  }),
  survival: Object.freeze({
    waveBase: 25,
    waveIncrement: 5,
    waveCap: 100,
  }),
  achievements: Object.freeze({
    common: 50,
    uncommon: 100,
    rare: 150,
    epic: 200,
    legendary: 250,
  }),
});

export function getEnemyXpReward(enemy) {
  if (!enemy) return XP_REWARDS.enemies.scout;
  const type = String(enemy.type || enemy.archetype || '').toLowerCase();
  if (enemy.isElite || type.includes('elite') || type.includes('commander') || (enemy.maxHp || 0) >= 90) {
    return XP_REWARDS.enemies.elite;
  }
  if (type.includes('heavy') || type.includes('tank') || type.includes('cruiser') || (enemy.maxHp || 0) >= 50) {
    return XP_REWARDS.enemies.heavy;
  }
  if (type.includes('striker') || type.includes('shooter') || type.includes('sine') || type.includes('dive') || (enemy.maxHp || 0) >= 25) {
    return XP_REWARDS.enemies.striker;
  }
  return XP_REWARDS.enemies.scout;
}

export function getBossXpReward(visualMode, levelNumber = 1) {
  if (visualMode === 'modern') {
    const lvl = Math.max(1, Math.min(15, Math.floor(Number(levelNumber) || 1)));
    return XP_REWARDS.boss.modernByLevel[lvl] || 150;
  }
  return XP_REWARDS.boss.classic;
}

export function getSurvivalWaveXpReward(waveNumber) {
  const w = Math.max(1, Math.floor(Number(waveNumber) || 1));
  const raw = XP_REWARDS.survival.waveBase + (w - 1) * XP_REWARDS.survival.waveIncrement;
  return Math.min(XP_REWARDS.survival.waveCap, raw);
}

export function getAchievementXpReward(achievement) {
  if (!achievement) return XP_REWARDS.achievements.common;
  if (typeof achievement.xpReward === 'number' && achievement.xpReward > 0) {
    return achievement.xpReward;
  }
  const cat = String(achievement.category || '').toLowerCase();
  if (cat === 'mastery' || cat === 'multiverse') return XP_REWARDS.achievements.legendary;
  if (cat === 'boss_rush' || cat === 'campaign') return XP_REWARDS.achievements.rare;
  if (cat === 'survival' || cat === 'combat') return XP_REWARDS.achievements.uncommon;
  return XP_REWARDS.achievements.common;
}

export const LEGACY_BACKFILL_CONFIG = Object.freeze({
  perEnemyDestroyed: 4,
  perBossDefeated: 120,
  perWin: 100,
  perAchievement: 75,
  perCompletedClassicLevel: 80,
  perCompletedModernLevel: 120,
});
