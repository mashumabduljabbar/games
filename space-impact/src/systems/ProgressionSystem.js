import {
  PROGRESSION_VERSION,
  MIN_PLAYER_LEVEL,
  MAX_PLAYER_LEVEL,
  MAX_XP_HISTORY,
  MAX_PROCESSED_REWARD_IDS,
  LEVEL_CUMULATIVE_XP,
  MAX_LEVEL_TOTAL_XP,
  xpRequiredForNextLevel,
  getRankForLevel,
  getRankById,
  getDifficultyXpMultiplier,
  LEGACY_BACKFILL_CONFIG,
} from '../config/progression.config.js';

export function createDefaultProgressionData() {
  return {
    progressionVersion: PROGRESSION_VERSION,
    totalXP: 0,
    lifetimeXPEarned: 0,
    playerLevel: MIN_PLAYER_LEVEL,
    rankId: 'cadet',
    lastLevelUpAt: null,
    firstPlayedAt: null,
    unlockedRankBadges: ['cadet'],
    processedRewardIds: [],
    xpHistory: [],
    migrationApplied: false,
  };
}

export function calculateLevelFromXP(totalXP) {
  const safeXP = Math.max(0, Math.floor(Number(totalXP) || 0));
  let level = MIN_PLAYER_LEVEL;
  for (let lvl = MAX_PLAYER_LEVEL; lvl >= MIN_PLAYER_LEVEL; lvl--) {
    if (safeXP >= LEVEL_CUMULATIVE_XP[lvl]) {
      level = lvl;
      break;
    }
  }

  const isMaxLevel = level >= MAX_PLAYER_LEVEL;
  const levelStartXP = LEVEL_CUMULATIVE_XP[level];
  const nextLevelRequired = isMaxLevel ? 0 : xpRequiredForNextLevel(level);
  const currentLevelXP = isMaxLevel ? 0 : Math.max(0, safeXP - levelStartXP);
  const xpToNextLevel = isMaxLevel ? 0 : Math.max(0, nextLevelRequired - currentLevelXP);
  const progressPercent = isMaxLevel
    ? 100
    : nextLevelRequired > 0
      ? Math.min(100, Math.max(0, Math.round((currentLevelXP / nextLevelRequired) * 100)))
      : 100;

  return {
    totalXP: safeXP,
    level,
    isMaxLevel,
    levelStartXP,
    currentLevelXP,
    nextLevelXP: nextLevelRequired,
    xpToNextLevel,
    progressPercent,
    rank: getRankForLevel(level),
    maxLevelTotalXP: MAX_LEVEL_TOTAL_XP,
  };
}

export class ProgressionSystem {
  constructor(storageSystem) {
    this.storage = storageSystem;
    this._ensureInitialized();
  }

  _ensureInitialized() {
    if (!this.storage) return;
    const data = this.storage.getProgressionData();
    const calc = calculateLevelFromXP(data.totalXP);
    data.playerLevel = calc.level;
    data.rankId = calc.rank.id;
    if (!Array.isArray(data.unlockedRankBadges) || data.unlockedRankBadges.length === 0) {
      data.unlockedRankBadges = [calc.rank.id];
    } else if (!data.unlockedRankBadges.includes(calc.rank.id)) {
      data.unlockedRankBadges.push(calc.rank.id);
    }
    if (!Array.isArray(data.processedRewardIds)) data.processedRewardIds = [];
    if (!Array.isArray(data.xpHistory)) data.xpHistory = [];
    if (!data.firstPlayedAt) {
      const history = this.storage.getScoreHistory ? this.storage.getScoreHistory() : [];
      if (history.length > 0) {
        const oldest = history[history.length - 1];
        data.firstPlayedAt = oldest?.timestamp || new Date().toISOString();
      }
    }
  }

  getSnapshot() {
    const data = this.storage.getProgressionData();
    const calc = calculateLevelFromXP(data.totalXP);
    return {
      ...calc,
      lifetimeXPEarned: Math.max(data.lifetimeXPEarned || 0, calc.totalXP),
      progressionVersion: data.progressionVersion || PROGRESSION_VERSION,
      lastLevelUpAt: data.lastLevelUpAt || null,
      firstPlayedAt: data.firstPlayedAt || null,
      unlockedRankBadges: [...(data.unlockedRankBadges || [calc.rank.id])],
      xpHistory: [...(data.xpHistory || [])],
      migrationApplied: Boolean(data.migrationApplied),
    };
  }

  hasProcessedReward(rewardId) {
    if (!rewardId) return false;
    const data = this.storage.getProgressionData();
    return Array.isArray(data.processedRewardIds) && data.processedRewardIds.includes(rewardId);
  }

  _recordRewardId(data, rewardId) {
    if (!rewardId) return;
    if (!Array.isArray(data.processedRewardIds)) data.processedRewardIds = [];
    if (!data.processedRewardIds.includes(rewardId)) {
      data.processedRewardIds.push(rewardId);
    }
    if (data.processedRewardIds.length > MAX_PROCESSED_REWARD_IDS) {
      // Preserve permanent milestone/achievement/migration IDs when trimming
      const permanent = data.processedRewardIds.filter(
        (id) => id.startsWith('ach:') || id.startsWith('migration:') || id.startsWith('milestone:')
      );
      const transient = data.processedRewardIds.filter(
        (id) => !id.startsWith('ach:') && !id.startsWith('migration:') && !id.startsWith('milestone:')
      );
      const keepTransientCount = Math.max(50, MAX_PROCESSED_REWARD_IDS - permanent.length);
      data.processedRewardIds = [
        ...permanent,
        ...transient.slice(-keepTransientCount),
      ];
    }
  }

  awardXP({
    rewardId = null,
    baseXP = 0,
    difficulty = 'normal',
    applyDifficultyMultiplier = true,
    source = 'gameplay',
  } = {}) {
    const data = this.storage.getProgressionData();
    if (rewardId && this.hasProcessedReward(rewardId)) {
      const snap = this.getSnapshot();
      return {
        awarded: false,
        duplicate: true,
        xpAdded: 0,
        baseXP: 0,
        multiplier: 1,
        source,
        previousLevel: snap.level,
        newLevel: snap.level,
        leveledUp: false,
        previousRank: snap.rank,
        newRank: snap.rank,
        promoted: false,
        isMaxLevel: snap.isMaxLevel,
        snapshot: snap,
      };
    }

    const cleanBase = Math.max(0, Number(baseXP) || 0);
    const multiplier = applyDifficultyMultiplier ? getDifficultyXpMultiplier(difficulty) : 1.0;
    const xpAdded = Math.max(0, Math.round(cleanBase * multiplier));

    const before = calculateLevelFromXP(data.totalXP);
    if (!data.firstPlayedAt) {
      data.firstPlayedAt = new Date().toISOString();
    }

    data.totalXP = Math.max(0, Math.floor(Number(data.totalXP) || 0)) + xpAdded;
    data.lifetimeXPEarned = Math.max(0, Math.floor(Number(data.lifetimeXPEarned) || 0)) + xpAdded;

    const after = calculateLevelFromXP(data.totalXP);
    const leveledUp = after.level > before.level && before.level < MAX_PLAYER_LEVEL;
    const promoted = after.rank.id !== before.rank.id && leveledUp;

    data.playerLevel = after.level;
    data.rankId = after.rank.id;

    if (leveledUp) {
      data.lastLevelUpAt = new Date().toISOString();
    }

    if (!Array.isArray(data.unlockedRankBadges)) {
      data.unlockedRankBadges = ['cadet'];
    }
    if (!data.unlockedRankBadges.includes(after.rank.id)) {
      data.unlockedRankBadges.push(after.rank.id);
    }

    if (rewardId) {
      this._recordRewardId(data, rewardId);
    }

    this.storage.saveProgressionData(data);

    return {
      awarded: xpAdded > 0 || Boolean(rewardId),
      duplicate: false,
      xpAdded,
      baseXP: cleanBase,
      multiplier,
      source,
      previousLevel: before.level,
      newLevel: after.level,
      leveledUp,
      previousRank: before.rank,
      newRank: after.rank,
      promoted,
      isMaxLevel: after.isMaxLevel,
      snapshot: this.getSnapshot(),
    };
  }

  recordSessionSummary({
    runId,
    visualMode = 'classic',
    gameMode = 'campaign',
    difficulty = 'normal',
    xpEarned = 0,
    levelBefore = 1,
    levelAfter = 1,
    promotedToRankId = null,
    timestamp = new Date().toISOString(),
  } = {}) {
    const data = this.storage.getProgressionData();
    if (!Array.isArray(data.xpHistory)) data.xpHistory = [];

    if (runId && data.xpHistory.some((item) => item.runId === runId)) {
      return { recorded: false, duplicate: true };
    }

    const entry = {
      runId: runId || `xp_${Date.now().toString(36)}`,
      timestamp,
      visualMode,
      gameMode,
      difficulty,
      xpEarned: Math.max(0, Math.round(Number(xpEarned) || 0)),
      levelBefore: Math.max(MIN_PLAYER_LEVEL, Math.min(MAX_PLAYER_LEVEL, Math.floor(levelBefore || 1))),
      levelAfter: Math.max(MIN_PLAYER_LEVEL, Math.min(MAX_PLAYER_LEVEL, Math.floor(levelAfter || 1))),
      promotedToRankId: promotedToRankId || null,
      promotedToRankName: promotedToRankId ? getRankById(promotedToRankId).name : null,
    };

    data.xpHistory.unshift(entry);
    if (data.xpHistory.length > MAX_XP_HISTORY) {
      data.xpHistory = data.xpHistory.slice(0, MAX_XP_HISTORY);
    }

    this.storage.saveProgressionData(data);
    return { recorded: true, duplicate: false, entry };
  }

  runLegacyMigration() {
    const data = this.storage.getProgressionData();
    if (data.migrationApplied) {
      return { migrated: false, alreadyApplied: true, backfillXP: 0 };
    }

    const stats = this.storage.getStats ? this.storage.getStats() : {};
    const achievements = this.storage.getAchievements ? this.storage.getAchievements() : {};
    const classicProg = this.storage.getCampaignProgress ? this.storage.getCampaignProgress('classic') : {};
    const modernProg = this.storage.getCampaignProgress ? this.storage.getCampaignProgress('modern') : {};

    const enemies = Math.max(0, Number(stats.enemiesDestroyed) || 0);
    const bosses = Math.max(0, Number(stats.bossesDefeated) || 0);
    const wins = Math.max(0, Number(stats.wins) || 0);
    const achCount = Object.keys(achievements || {}).length;
    const classicCompleted = Array.isArray(classicProg?.completedLevels) ? classicProg.completedLevels.length : 0;
    const modernCompleted = Array.isArray(modernProg?.completedLevels) ? modernProg.completedLevels.length : 0;

    const backfillXP = Math.round(
      enemies * LEGACY_BACKFILL_CONFIG.perEnemyDestroyed +
        bosses * LEGACY_BACKFILL_CONFIG.perBossDefeated +
        wins * LEGACY_BACKFILL_CONFIG.perWin +
        achCount * LEGACY_BACKFILL_CONFIG.perAchievement +
        classicCompleted * LEGACY_BACKFILL_CONFIG.perCompletedClassicLevel +
        modernCompleted * LEGACY_BACKFILL_CONFIG.perCompletedModernLevel
    );

    data.migrationApplied = true;
    if (!data.firstPlayedAt && (enemies > 0 || bosses > 0 || wins > 0 || achCount > 0)) {
      data.firstPlayedAt = new Date().toISOString();
    }
    this.storage.saveProgressionData(data);

    if (backfillXP > 0) {
      const res = this.awardXP({
        rewardId: 'migration:legacy_v130',
        baseXP: backfillXP,
        applyDifficultyMultiplier: false,
        source: 'legacy_migration',
      });
      return { migrated: true, alreadyApplied: false, backfillXP, result: res };
    }

    return { migrated: true, alreadyApplied: false, backfillXP: 0 };
  }
}
