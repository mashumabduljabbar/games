import { ACHIEVEMENTS_CATALOG, ACHIEVEMENT_TIERS } from '../config/achievements.config.js';

export class AchievementSystem {
  constructor({ storage, eventBus = null } = {}) {
    this.storage = storage;
    this.eventBus = eventBus;
    this.evaluateRetroactive();
  }

  isUnlocked(id) {
    return Boolean(this.storage?.data?.achievements?.[id]);
  }

  unlock(id) {
    if (!this.storage || this.isUnlocked(id)) return false;
    const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === id);
    if (!def) return false;

    this.storage.data.achievements[id] = {
      unlockedAt: new Date().toISOString(),
    };
    this.storage.save();

    if (this.eventBus) {
      this.eventBus.emit('achievement:unlocked', {
        achievement: def,
        tier: ACHIEVEMENT_TIERS[def.tier] || ACHIEVEMENT_TIERS.bronze,
      });
    }

    // Check meta-achievement: Space Impact Legend (all other 39 unlocked)
    if (id !== 'space_impact_legend') {
      const others = ACHIEVEMENTS_CATALOG.filter((a) => a.id !== 'space_impact_legend');
      if (others.every((a) => this.isUnlocked(a.id))) {
        this.unlock('space_impact_legend');
      }
    }
    return true;
  }

  evaluateRetroactive() {
    if (!this.storage) return;
    const s = this.storage.getStats();
    if (s.gamesPlayed >= 1) this.unlock('first_flight');
    if (s.bossesDefeated >= 1) this.unlock('first_blood');
    if (s.enemiesDestroyed >= 100) this.unlock('rookie_hunter');
    if (s.enemiesDestroyed >= 1000) this.unlock('veteran_hunter');
    if (s.enemiesDestroyed >= 10000) this.unlock('galactic_hunter');
    if (s.bossesDefeated >= 25) this.unlock('boss_hunter');
    if (s.bossesDefeated >= 100) this.unlock('boss_destroyer');
    if (s.powerUpsCollected >= 250) this.unlock('power_collector');
    if (s.highestSurvivalWave >= 5) this.unlock('first_survivor');
    if (s.highestSurvivalWave >= 10) this.unlock('wave_breaker');
    if (s.highestSurvivalWave >= 25) this.unlock('survival_expert');

    // Check campaign completions
    const classicDiffs = Object.values(this.storage.data.campaign?.classic?.byDifficulty || {});
    if (classicDiffs.some((d) => d.completedLevels?.includes(1))) this.unlock('retro_pilot');
    if (classicDiffs.some((d) => d.completedLevels?.includes(8))) this.unlock('nokia_legend');
    if (this.storage.data.campaign?.classic?.byDifficulty?.hard?.completedLevels?.includes(8)) {
      this.unlock('classic_master');
    }

    const modernDiffs = Object.values(this.storage.data.campaign?.modern?.byDifficulty || {});
    if (modernDiffs.some((d) => d.completedLevels?.includes(3))) this.unlock('planetary_defender');
    if (modernDiffs.some((d) => d.completedLevels?.includes(6))) this.unlock('galactic_hero');
    if (modernDiffs.some((d) => d.completedLevels?.includes(9))) this.unlock('cosmic_guardian');
    if (modernDiffs.some((d) => d.completedLevels?.includes(12))) this.unlock('universal_protector');
    if (modernDiffs.some((d) => d.completedLevels?.includes(15))) {
      this.unlock('multiverse_champion');
      this.unlock('escape_battleworld');
    }
    if (this.storage.data.campaign?.modern?.byDifficulty?.hard?.completedLevels?.includes(15)) {
      this.unlock('modern_master');
    }
    if (this.isUnlocked('nokia_legend') && this.isUnlocked('multiverse_champion')) {
      this.unlock('multiverse_explorer');
    }
  }

  evaluateRunSummary(summary) {
    this.unlock('first_flight');
    if (summary.shotsFired >= 20 && summary.shotsHit / summary.shotsFired >= 0.8) {
      this.unlock('sharpshooter');
    }
    if (summary.gameType === 'survival') {
      if (summary.reached >= 5) this.unlock('first_survivor');
      if (summary.reached >= 10) this.unlock('wave_breaker');
      if (summary.reached >= 25) this.unlock('survival_expert');
      if (summary.visualMode === 'modern') {
        if (summary.reached >= 40) this.unlock('cosmic_survivor');
        if (summary.reached >= 50) this.unlock('multiverse_survivor');
        if (summary.reached >= 75) this.unlock('endless_warrior');
        if (summary.reached >= 100) this.unlock('immortal_legend');
      }
    }
    if (summary.gameType === 'bossRush') {
      if (summary.bossesDefeated >= 3) this.unlock('boss_challenger');
      if (summary.visualMode === 'classic' && summary.completed) this.unlock('retro_conqueror');
      if (summary.visualMode === 'modern') {
        if (summary.bossesDefeated >= 9) this.unlock('cosmic_challenger');
        if (summary.bossesDefeated >= 12) this.unlock('universal_challenger');
        if (summary.completed) {
          this.unlock('boss_rush_master');
          if (summary.difficulty === 'hard') this.unlock('ultimate_conqueror');
        }
      }
    }
    this.evaluateRetroactive();
  }

  getSummary() {
    const unlockedCount = ACHIEVEMENTS_CATALOG.filter((a) => this.isUnlocked(a.id)).length;
    return {
      unlocked: unlockedCount,
      total: ACHIEVEMENTS_CATALOG.length,
      percent: Math.round((unlockedCount / ACHIEVEMENTS_CATALOG.length) * 100),
    };
  }

  getList(category = 'all') {
    return ACHIEVEMENTS_CATALOG.filter((a) => category === 'all' || a.category === category).map((a) => ({
      ...a,
      tierInfo: ACHIEVEMENT_TIERS[a.tier] || ACHIEVEMENT_TIERS.bronze,
      unlocked: this.isUnlocked(a.id),
      unlockedAt: this.storage?.data?.achievements?.[a.id]?.unlockedAt || null,
    }));
  }
}
