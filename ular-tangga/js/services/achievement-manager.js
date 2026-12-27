import { db } from '../storage/database.js';

export class AchievementManager {
  constructor() {
    this.defs = [];
    this.characters = [];
    this.themes = [];
  }

  init({ achievements = [], characters = [], themes = [] }) {
    this.defs = achievements;
    this.characters = characters;
    this.themes = themes;
  }

  async getUnlockedMap() {
    const records = await db.getAll('achievements');
    const map = {};
    for (const r of records) {
      map[r.id] = r;
    }
    return map;
  }

  async evaluate(stats) {
    const unlockedMap = await this.getUnlockedMap();
    const newlyUnlocked = [];

    const unlockedChars = this.getUnlockedCharacterIds(unlockedMap);
    const enriched = {
      ...stats,
      themesPlayedCount: Array.isArray(stats.themesPlayed) ? stats.themesPlayed.length : 0,
      charactersUnlockedCount: unlockedChars.length
    };

    for (const def of this.defs) {
      if (unlockedMap[def.id]) continue;
      const val = Number(enriched[def.metric] || 0);
      if (val >= def.target) {
        const rec = { id: def.id, unlockedAt: Date.now() };
        await db.put('achievements', rec);
        unlockedMap[def.id] = rec;
        newlyUnlocked.push(def);
      }
    }

    return newlyUnlocked;
  }

  getUnlockedCharacterIds(unlockedMap) {
    return this.characters
      .filter(c => c.unlockedByDefault || (c.unlockAchievement && Boolean(unlockedMap[c.unlockAchievement])))
      .map(c => c.id);
  }

  getUnlockedThemeIds(unlockedMap) {
    return this.themes
      .filter(t => t.unlockedByDefault || (t.unlockAchievement && Boolean(unlockedMap[t.unlockAchievement])))
      .map(t => t.id);
  }
}

export const achievementManager = new AchievementManager();
