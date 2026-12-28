export const STORAGE_KEY = 'space_impact_reborn_save';
export const STORAGE_SCHEMA_VERSION = 3;
export const MAX_HIGH_SCORES_PER_CATEGORY = 10;

function createDifficultyProgress() {
  return {
    easy: { unlockedLevel: 1, completedLevels: [], currentLevel: null },
    normal: { unlockedLevel: 1, completedLevels: [], currentLevel: null },
    hard: { unlockedLevel: 1, completedLevels: [], currentLevel: null },
  };
}

export function createDefaultSaveData() {
  return {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    settings: {
      playerName: 'Pilot',
      visualMode: 'classic', // 'classic' | 'modern'
      lcdTheme: 'green', // 'green' | 'bw' | 'blue'
      lcdGrid: true,
      graphicsQuality: 'medium', // 'low' | 'medium' | 'high'
      difficulty: 'normal', // 'easy' | 'normal' | 'hard'
      audioEnabled: true,
      sfxEnabled: true,
      musicEnabled: true,
      sfxVolume: 0.8,
      screenShake: true,
      flashEffects: true,
      hapticEnabled: true,
      hapticIntensity: 'normal', // 'low' | 'normal' | 'high'
      autoFire: false,
      touchControls: 'auto', // 'auto' | 'always' | 'hidden'
      mobileControlScheme: 'dpad', // 'dpad' | 'joystick' | 'drag'
      mobileControlLayout: 'right-handed', // 'right-handed' | 'left-handed'
      mobileSensitivity: 1.0,
      mobileButtonSize: 'normal', // 'small' | 'normal' | 'large'
      mobileButtonOpacity: 0.9,
    },
    highScores: {},
    campaign: {
      classic: {
        unlockedLevel: 1,
        completedLevels: [],
        currentLevel: null,
        byDifficulty: createDifficultyProgress(),
      },
      modern: {
        unlockedLevel: 1,
        completedLevels: [],
        currentLevel: null,
        byDifficulty: createDifficultyProgress(),
      },
    },
    stats: {
      gamesPlayed: 0,
      totalDurationSeconds: 0,
      totalScore: 0,
      highestScore: 0,
      enemiesDestroyed: 0,
      bossesDefeated: 0,
      shotsFired: 0,
      shotsHit: 0,
      powerUpsCollected: 0,
      wins: 0,
      losses: 0,
      highestClassicLevel: 1,
      highestSurvivalWave: 0,
      fastestBossRushSeconds: null,
      bestCombo: 0,
    },
    achievements: {},
  };
}

function deepMergeDefaults(defaults, incoming) {
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
    return structuredClone(defaults);
  }

  const result = {};
  for (const key of Object.keys(defaults)) {
    const defVal = defaults[key];
    const incVal = incoming[key];
    if (
      defVal !== null &&
      typeof defVal === 'object' &&
      !Array.isArray(defVal) &&
      key !== 'highScores' &&
      key !== 'achievements'
    ) {
      result[key] = deepMergeDefaults(defVal, incVal);
    } else if (incVal !== undefined) {
      result[key] = incVal;
    } else {
      result[key] = structuredClone(defVal);
    }
  }
  return result;
}

export class StorageSystem {
  constructor(storage = null, key = STORAGE_KEY) {
    this.storage = storage || (globalThis.localStorage ?? null);
    this.key = key;
    this.data = this.load();
  }

  migrate(raw) {
    const defaults = createDefaultSaveData();
    if (!raw || typeof raw !== 'object') {
      return defaults;
    }

    const version = typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 0;
    const migrated = deepMergeDefaults(defaults, raw);

    // v2 -> v3: normalize highScores[key] from single object to top-10 array
    if (migrated.highScores && typeof migrated.highScores === 'object') {
      for (const [k, val] of Object.entries(migrated.highScores)) {
        if (val && !Array.isArray(val) && typeof val === 'object') {
          migrated.highScores[k] = [
            {
              playerName: val.playerName || 'Pilot',
              score: Number(val.score) || 0,
              visualMode: val.visualMode || 'classic',
              gameType: val.gameType || 'campaign',
              difficulty: val.difficulty || 'normal',
              reached: val.reached ?? 1,
              bossesDefeated: val.bossesDefeated ?? 0,
              durationSeconds: val.durationSeconds ?? 0,
              date: val.date || val.updatedAt || new Date().toISOString(),
              completed: Boolean(val.completed),
            },
          ];
        }
      }
    }

    // Auto-unlock Level 04 (from v0.7.2) and Level 10 (from v0.8.1) when previous chapter is complete
    if (migrated.campaign?.modern?.byDifficulty) {
      for (const diffProg of Object.values(migrated.campaign.modern.byDifficulty)) {
        if (diffProg.completedLevels?.includes(3) && (diffProg.unlockedLevel || 1) < 4) {
          diffProg.unlockedLevel = 4;
        }
        if (diffProg.completedLevels?.includes(9) && (diffProg.unlockedLevel || 1) < 10) {
          diffProg.unlockedLevel = 10;
        }
      }
    }

    if (version < STORAGE_SCHEMA_VERSION) {
      migrated.schemaVersion = STORAGE_SCHEMA_VERSION;
    }

    return migrated;
  }

  load() {
    if (!this.storage) {
      return createDefaultSaveData();
    }

    try {
      const serialized = this.storage.getItem(this.key);
      if (!serialized) {
        return createDefaultSaveData();
      }
      const parsed = JSON.parse(serialized);
      return this.migrate(parsed);
    } catch {
      return createDefaultSaveData();
    }
  }

  save() {
    if (!this.storage) return false;
    try {
      this.storage.setItem(this.key, JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }

  getSettings() {
    return { ...this.data.settings };
  }

  updateSettings(partial) {
    this.data.settings = { ...this.data.settings, ...partial };
    this.save();
    return this.getSettings();
  }

  static makeHighScoreKey(visualMode, gameType, difficulty) {
    return `${visualMode}:${gameType}:${difficulty}`;
  }

  getCategoryHighScores(visualMode = 'classic', gameType = 'campaign', difficulty = 'normal') {
    const key = StorageSystem.makeHighScoreKey(visualMode, gameType, difficulty);
    const list = this.data.highScores[key];
    return Array.isArray(list) ? [...list] : [];
  }

  getBestScore(visualMode = 'classic', gameType = 'campaign', difficulty = 'normal') {
    const list = this.getCategoryHighScores(visualMode, gameType, difficulty);
    return list.length > 0 ? list[0].score : 0;
  }

  recordRun({
    visualMode = 'classic',
    gameType = 'campaign',
    difficulty = 'normal',
    score = 0,
    enemiesDestroyed = 0,
    bossesDefeated = 0,
    shotsFired = 0,
    shotsHit = 0,
    powerUpsCollected = 0,
    durationSeconds = 0,
    reached = 1,
    completed = false,
    bestCombo = 0,
    playerName = null,
  }) {
    const key = StorageSystem.makeHighScoreKey(visualMode, gameType, difficulty);
    const currentList = this.getCategoryHighScores(visualMode, gameType, difficulty);
    const previousBest = currentList.length > 0 ? currentList[0].score : 0;
    const isNewHighScore = score > 0 && score > previousBest;

    const record = {
      playerName: playerName || this.data.settings.playerName || 'Pilot',
      score,
      visualMode,
      gameType,
      difficulty,
      reached,
      bossesDefeated,
      durationSeconds: Math.round(durationSeconds * 10) / 10,
      date: new Date().toISOString(),
      completed: Boolean(completed),
    };

    if (score > 0 || completed) {
      currentList.push(record);
      currentList.sort((a, b) => b.score - a.score);
      this.data.highScores[key] = currentList.slice(0, MAX_HIGH_SCORES_PER_CATEGORY);
    }

    const s = this.data.stats;
    s.gamesPlayed += 1;
    s.totalDurationSeconds = Math.round((s.totalDurationSeconds + durationSeconds) * 10) / 10;
    s.totalScore += score;
    if (score > s.highestScore) s.highestScore = score;
    s.enemiesDestroyed += enemiesDestroyed;
    s.bossesDefeated += bossesDefeated;
    s.shotsFired += shotsFired;
    s.shotsHit += shotsHit;
    s.powerUpsCollected += powerUpsCollected;
    if (completed) s.wins += 1;
    else s.losses += 1;
    if (bestCombo > s.bestCombo) s.bestCombo = bestCombo;

    if (visualMode === 'classic' && gameType === 'campaign' && reached > s.highestClassicLevel) {
      s.highestClassicLevel = reached;
    }
    if (gameType === 'survival' && reached > s.highestSurvivalWave) {
      s.highestSurvivalWave = reached;
    }
    if (gameType === 'bossRush' && completed && durationSeconds > 0) {
      if (s.fastestBossRushSeconds === null || durationSeconds < s.fastestBossRushSeconds) {
        s.fastestBossRushSeconds = Math.round(durationSeconds * 10) / 10;
      }
    }

    this.save();
    return {
      isNewHighScore,
      highScore: this.getBestScore(visualMode, gameType, difficulty),
      record,
    };
  }

  getHighScores() {
    const all = [];
    for (const list of Object.values(this.data.highScores)) {
      if (Array.isArray(list)) all.push(...list);
    }
    return all.sort((a, b) => b.score - a.score);
  }

  getStats() {
    const s = this.data.stats;
    const accuracy = s.shotsFired > 0 ? Math.round((s.shotsHit / s.shotsFired) * 100) : 0;
    return { ...s, accuracy };
  }

  getCampaignProgress(visualMode = 'classic', difficulty = 'normal') {
    const modeData = this.data.campaign[visualMode];
    if (!modeData) return { unlockedLevel: 1, completedLevels: [], currentLevel: null };
    if (!modeData.byDifficulty) {
      modeData.byDifficulty = createDifficultyProgress();
    }
    if (!modeData.byDifficulty[difficulty]) {
      modeData.byDifficulty[difficulty] = { unlockedLevel: 1, completedLevels: [], currentLevel: null };
    }
    return modeData.byDifficulty[difficulty];
  }

  hasCampaignProgress(visualMode = null, difficulty = null) {
    if (visualMode && difficulty) {
      return Boolean(this.getCampaignProgress(visualMode, difficulty).currentLevel);
    }
    if (visualMode) {
      const modeData = this.data.campaign[visualMode];
      if (!modeData) return false;
      if (modeData.currentLevel) return true;
      return Object.values(modeData.byDifficulty || {}).some((d) => Boolean(d.currentLevel));
    }
    return this.hasCampaignProgress('classic') || this.hasCampaignProgress('modern');
  }

  setCampaignCurrentLevel(visualMode, levelNumber, difficulty = 'normal') {
    const modeData = this.data.campaign[visualMode];
    if (!modeData) return;
    modeData.currentLevel = levelNumber;
    const diffProg = this.getCampaignProgress(visualMode, difficulty);
    diffProg.currentLevel = levelNumber;
    this.save();
  }

  completeCampaignLevel(visualMode, difficulty, levelNumber, totalLevels = 8) {
    const diffProg = this.getCampaignProgress(visualMode, difficulty);
    if (!diffProg.completedLevels.includes(levelNumber)) {
      diffProg.completedLevels.push(levelNumber);
      diffProg.completedLevels.sort((a, b) => a - b);
    }
    if (levelNumber < totalLevels) {
      diffProg.unlockedLevel = Math.max(diffProg.unlockedLevel, levelNumber + 1);
      diffProg.currentLevel = levelNumber + 1;
    } else {
      diffProg.unlockedLevel = totalLevels;
      diffProg.currentLevel = null;
      if (visualMode === 'classic') {
        this.data.achievements.classic_campaign_complete = {
          unlockedAt: new Date().toISOString(),
          difficulty,
        };
      } else if (visualMode === 'modern') {
        this.data.achievements.modern_campaign_complete = {
          unlockedAt: new Date().toISOString(),
          difficulty,
        };
      }
    }
    const modeData = this.data.campaign[visualMode];
    if (modeData) {
      modeData.unlockedLevel = Math.max(modeData.unlockedLevel || 1, diffProg.unlockedLevel);
      modeData.currentLevel = diffProg.currentLevel;
    }
    this.save();
    return diffProg;
  }

  resetControlSettings() {
    const def = createDefaultSaveData().settings;
    return this.updateSettings({
      autoFire: def.autoFire,
      touchControls: def.touchControls,
      mobileControlScheme: def.mobileControlScheme,
      mobileControlLayout: def.mobileControlLayout,
      mobileSensitivity: def.mobileSensitivity,
      mobileButtonSize: def.mobileButtonSize,
      mobileButtonOpacity: def.mobileButtonOpacity,
    });
  }

  resetProgress() {
    const preservedSettings = this.getSettings();
    this.data = createDefaultSaveData();
    this.data.settings = preservedSettings;
    this.save();
    return this.data;
  }

  exportJSON() {
    return JSON.stringify(this.data, null, 2);
  }

  importJSON(jsonText) {
    if (typeof jsonText !== 'string' || jsonText.length > 512000) return false;
    const backup = structuredClone(this.data);
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
      if (parsed.schemaVersion !== undefined && typeof parsed.schemaVersion !== 'number') {
        return false;
      }
      this.data = this.migrate(parsed);
      this.save();
      return true;
    } catch {
      this.data = backup;
      return false;
    }
  }
}
