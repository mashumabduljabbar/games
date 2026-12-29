export const RESOURCE_VERSION = 1;
export const UPGRADE_VERSION = 1;
export const MAX_SAFE_RESOURCE = 999_999_999;
export const MAX_TRANSACTION_HISTORY = 120;
export const MAX_UPGRADE_LEVEL = 10;

export const STARTER_GRANT = Object.freeze({
  credits: 1000,
  crystals: 3,
});

export const RESET_REFUND_POLICY = Object.freeze({
  creditsRefundRate: 0.75,
  crystalsRefundRate: 0,
});

export const UPGRADE_ATTRIBUTES = Object.freeze([
  { id: 'hp', label: 'Daya Tahan (HP)', statKey: 'hpMultiplier', perLevel: 0.03, maxBonus: 0.3, icon: '❤️' },
  { id: 'attack', label: 'Serangan (Attack)', statKey: 'damageMultiplier', perLevel: 0.025, maxBonus: 0.25, icon: '⚔️' },
  { id: 'fireRate', label: 'Laju Tembak (Fire Rate)', statKey: 'fireRateMultiplier', perLevel: 0.02, maxBonus: 0.2, icon: '⚡' },
  { id: 'speed', label: 'Kecepatan (Speed)', statKey: 'speedMultiplier', perLevel: 0.015, maxBonus: 0.15, icon: '💨' },
  { id: 'defense', label: 'Pertahanan (Defense)', statKey: 'defenseMultiplier', perLevel: 0.02, maxBonus: 0.2, icon: '🛡️' },
]);

export const UPGRADE_ATTRIBUTE_MAP = Object.freeze(
  Object.fromEntries(UPGRADE_ATTRIBUTES.map((a) => [a.id, a]))
);

export const FINAL_STAT_CAPS = Object.freeze({
  hpMultiplier: 2.0,
  damageMultiplier: 1.85,
  fireRateMultiplier: 1.75,
  speedMultiplier: 1.55,
  defenseMultiplier: 1.75,
});

export function getUpgradeCost(targetLevel) {
  const lvl = Math.floor(Number(targetLevel) || 0);
  if (lvl < 1 || lvl > MAX_UPGRADE_LEVEL) return null;
  const credits = 250 * lvl;
  let crystals = 0;
  if (lvl >= 6 && lvl <= 7) crystals = 1;
  else if (lvl >= 8 && lvl <= 9) crystals = 2;
  else if (lvl === 10) crystals = 3;
  return { targetLevel: lvl, credits, crystals };
}

export function getMaxUpgradeLevelForPlayerLevel(playerLevel) {
  const lvl = Math.max(1, Math.floor(Number(playerLevel) || 1));
  if (lvl >= 40) return 10;
  if (lvl >= 20) return 7;
  if (lvl >= 10) return 5;
  return 3;
}

export function getRequiredPlayerLevelForUpgrade(targetLevel) {
  const t = Math.floor(Number(targetLevel) || 1);
  if (t <= 3) return 1;
  if (t <= 5) return 10;
  if (t <= 7) return 20;
  return 40;
}

export const RESOURCE_REWARDS = Object.freeze({
  enemies: Object.freeze({
    scout: 2,
    striker: 4,
    heavy: 8,
    elite: 15,
  }),
  boss: Object.freeze({
    classic: 75,
    modernByLevel: Object.freeze({
      1: 100,
      2: 110,
      3: 120,
      4: 130,
      5: 140,
      6: 150,
      7: 165,
      8: 175,
      9: 185,
      10: 200,
      11: 210,
      12: 220,
      13: 230,
      14: 240,
      15: 250,
    }),
  }),
  milestones: Object.freeze({
    levelComplete: { credits: 150, crystals: 0 },
    chapterComplete: { credits: 500, crystals: 2 },
    classicCampaignComplete: { credits: 1000, crystals: 3 },
    modernCampaignComplete: { credits: 2000, crystals: 5 },
    classicBossRushComplete: { credits: 750, crystals: 2 },
    modernBossRushComplete: { credits: 1500, crystals: 3 },
  }),
  survival: Object.freeze({
    creditsPerWave: 40,
    crystalEveryNWaves: 5,
    maxWaveCreditsPerRun: 1200,
    maxWaveCrystalsPerRun: 6,
  }),
  achievements: Object.freeze({
    common: { credits: 50, crystals: 0 },
    uncommon: { credits: 100, crystals: 0 },
    rare: { credits: 150, crystals: 1 },
    epic: { credits: 200, crystals: 1 },
    legendary: { credits: 250, crystals: 2 },
  }),
});

export function getEnemyCreditsReward(enemy) {
  if (!enemy) return RESOURCE_REWARDS.enemies.scout;
  const type = String(enemy.type || enemy.archetype || '').toLowerCase();
  if (enemy.isElite || type.includes('elite') || type.includes('commander') || (enemy.maxHp || 0) >= 90) {
    return RESOURCE_REWARDS.enemies.elite;
  }
  if (type.includes('heavy') || type.includes('tank') || type.includes('cruiser') || (enemy.maxHp || 0) >= 50) {
    return RESOURCE_REWARDS.enemies.heavy;
  }
  if (type.includes('striker') || type.includes('shooter') || type.includes('sine') || type.includes('dive') || (enemy.maxHp || 0) >= 25) {
    return RESOURCE_REWARDS.enemies.striker;
  }
  return RESOURCE_REWARDS.enemies.scout;
}

export function getBossCreditsReward(visualMode, levelNumber = 1) {
  if (visualMode === 'modern') {
    const lvl = Math.max(1, Math.min(15, Math.floor(Number(levelNumber) || 1)));
    return RESOURCE_REWARDS.boss.modernByLevel[lvl] || 100;
  }
  return RESOURCE_REWARDS.boss.classic;
}

export function getSurvivalResourceReward(waveReached) {
  const w = Math.max(0, Math.floor(Number(waveReached) || 0));
  if (w <= 0) return { credits: 0, crystals: 0 };
  const credits = Math.min(
    RESOURCE_REWARDS.survival.maxWaveCreditsPerRun,
    w * RESOURCE_REWARDS.survival.creditsPerWave
  );
  const crystals = Math.min(
    RESOURCE_REWARDS.survival.maxWaveCrystalsPerRun,
    Math.floor(w / RESOURCE_REWARDS.survival.crystalEveryNWaves)
  );
  return { credits, crystals };
}

export function getAchievementResourceReward(achievement) {
  if (!achievement) return RESOURCE_REWARDS.achievements.common;
  const cat = String(achievement.category || '').toLowerCase();
  if (cat === 'mastery' || cat === 'multiverse') return RESOURCE_REWARDS.achievements.legendary;
  if (cat === 'boss_rush' || cat === 'campaign') return RESOURCE_REWARDS.achievements.rare;
  if (cat === 'survival' || cat === 'combat') return RESOURCE_REWARDS.achievements.uncommon;
  return RESOURCE_REWARDS.achievements.common;
}

export function isUpgradeActiveForMode(visualMode, gameType) {
  return visualMode === 'modern' && (gameType === 'campaign' || gameType === 'survival');
}
