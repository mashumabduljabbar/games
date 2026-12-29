import { CLASSIC_LEVELS, getClassicLevel } from '../levels/classic/classic.levels.js';
import { MODERN_LEVELS, getModernLevel } from '../levels/modern/modern.levels.js';

export const ENCOUNTER_STATES = Object.freeze({
  LEVEL_INTRO: 'LEVEL_INTRO',
  TRAVEL: 'TRAVEL',
  BOSS_APPROACH: 'BOSS_APPROACH',
  BOSS_WARNING: 'BOSS_WARNING',
  BOSS_ENTERING: 'BOSS_ENTERING',
  BOSS_FIGHT: 'BOSS_FIGHT',
  BOSS_DEFEATED: 'BOSS_DEFEATED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  WARP_JUMP: 'WARP_JUMP',
  ESCAPE_SEQUENCE: 'ESCAPE_SEQUENCE',
  CINEMATIC_ENDING: 'CINEMATIC_ENDING',
});

const ESCAPE_DURATIONS = Object.freeze({
  easy: 25,
  normal: 35,
  hard: 45,
});

export class LevelSystem {
  constructor({ eventBus = null } = {}) {
    this.eventBus = eventBus;
    this.reset();
  }

  reset() {
    this.active = false;
    this.mode = 'classic';
    this.gameType = 'campaign'; // 'campaign' | 'survival' | 'bossRush'
    this.encounterState = ENCOUNTER_STATES.LEVEL_INTRO;
    this.currentLevelNumber = 1;
    this.currentLevel = null;
    this.levelKills = 0;
    this.elapsedTravelTime = 0;
    this.maxProgressReached = 0;
    this.wave = 1;
    this.waveKills = 0;
    this.bossIndex = 0;
    this.bossWarningTriggered = false;
    this.bossSpawned = false;
    this.introTimer = 0;
    this.warningTimer = 0;
    this.clearTimer = 0;
    this.warpTimer = 0;
    this.escapeTimer = 0;
    this.escapeTotalDuration = 35;
    this.endingTimer = 0;
    this.hazardCooldown = 6.0;
    this.hazardActiveTimer = 0;
    this.campaignComplete = false;
  }

  startCampaignLevel(mode = 'classic', levelNumber = 1) {
    this.reset();
    this.active = true;
    this.mode = mode;
    this.gameType = 'campaign';
    this._loadLevel(levelNumber);
    return this.currentLevel;
  }

  startSurvival(mode = 'classic') {
    this.reset();
    this.active = true;
    this.mode = mode;
    this.gameType = 'survival';
    this.wave = 1;
    this.waveKills = 0;
    this.currentLevel = this._buildSurvivalWaveConfig(1);
    this.introTimer = 1.6;
    this.encounterState = ENCOUNTER_STATES.LEVEL_INTRO;
    if (this.eventBus) {
      this.eventBus.emit('level:intro', {
        mode: this.mode,
        level: this.currentLevel,
        levelNumber: this.wave,
        gameType: 'survival',
      });
    }
    return this.currentLevel;
  }

  startBossRush(mode = 'classic') {
    this.reset();
    this.active = true;
    this.mode = mode;
    this.gameType = 'bossRush';
    this.bossIndex = 0;
    this.currentLevelNumber = 1;
    this.currentLevel = mode === 'modern' ? getModernLevel(1) : getClassicLevel(1);
    this.introTimer = 1.6;
    this.encounterState = ENCOUNTER_STATES.LEVEL_INTRO;
    if (this.eventBus) {
      this.eventBus.emit('level:intro', {
        mode: this.mode,
        level: this.currentLevel,
        levelNumber: 1,
        gameType: 'bossRush',
      });
    }
    return this.currentLevel;
  }

  _buildSurvivalWaveConfig(wave) {
    if (this.mode === 'modern') {
      const chapterIdx = wave <= 50 ? Math.floor((wave - 1) / 10) : (wave - 1) % 5;
      const offset = (wave - 1) % 3;
      const levelIdx = Math.min(MODERN_LEVELS.length - 1, chapterIdx * 3 + offset);
      const base = MODERN_LEVELS[levelIdx];
      return {
        ...base,
        number: wave,
        name: `Gelombang ${wave}`,
        subtitle: `Multiverse Survivor • ${base.location}`,
        warningDuration: 3,
        spawnInterval: Math.max(0.52, 1.05 - (wave - 1) * 0.03),
        killTarget: 10,
        speedScale: Math.min(1.6, 1.0 + (wave - 1) * 0.03),
        hpScale: Math.min(2.0, 1.0 + (wave - 1) * 0.04),
      };
    }

    const base = CLASSIC_LEVELS[(wave - 1) % CLASSIC_LEVELS.length];
    return {
      number: wave,
      name: `Gelombang ${wave}`,
      subtitle: 'Bertahan Hidup',
      bgType: base.bgType,
      warningDuration: 3,
      spawnInterval: Math.max(0.55, 1.15 - (wave - 1) * 0.06),
      killTarget: 10,
      speedScale: Math.min(1.55, 0.95 + (wave - 1) * 0.06),
      hpScale: Math.min(1.8, 1.0 + (wave - 1) * 0.08),
      enemyPool: base.enemyPool,
      boss: base.boss,
    };
  }

  _loadLevel(levelNumber) {
    this.currentLevelNumber = levelNumber;
    this.currentLevel =
      this.mode === 'modern'
        ? getModernLevel(levelNumber)
        : getClassicLevel(levelNumber);
    this.levelKills = 0;
    this.elapsedTravelTime = 0;
    this.maxProgressReached = 0;
    this.bossWarningTriggered = false;
    this.bossSpawned = false;
    this.introTimer = 2.0;
    this.warningTimer = 0;
    this.clearTimer = 0;
    this.hazardCooldown = 6.0;
    this.hazardActiveTimer = 0;
    this.encounterState = ENCOUNTER_STATES.LEVEL_INTRO;

    if (this.eventBus) {
      this.eventBus.emit('level:intro', {
        mode: this.mode,
        level: this.currentLevel,
        levelNumber: this.currentLevelNumber,
        gameType: 'campaign',
      });
    }
  }

  skipIntro() {
    if (this.encounterState === ENCOUNTER_STATES.CINEMATIC_ENDING) {
      this.endingTimer = 0;
      this.campaignComplete = true;
      return true;
    }
    if (this.warpTimer > 0 && this.encounterState === ENCOUNTER_STATES.WARP_JUMP) {
      this.warpTimer = 0;
      this._loadLevel(this.currentLevelNumber + 1);
      return true;
    }
    if (this.introTimer > 0) {
      this.introTimer = 0;
      if (this.encounterState === ENCOUNTER_STATES.LEVEL_INTRO) {
        this._enterPostIntroState();
      }
      return true;
    }
    return false;
  }

  isWarpActive() {
    return this.active && this.encounterState === ENCOUNTER_STATES.WARP_JUMP;
  }

  isEscapeActive() {
    return this.active && this.encounterState === ENCOUNTER_STATES.ESCAPE_SEQUENCE;
  }

  isEndingActive() {
    return this.active && this.encounterState === ENCOUNTER_STATES.CINEMATIC_ENDING;
  }

  getEscapeProgress() {
    if (!this.isEscapeActive() || this.escapeTotalDuration <= 0) return 0;
    return Math.max(0, Math.min(1, 1 - this.escapeTimer / this.escapeTotalDuration));
  }

  startEscapeSequence(difficulty = 'normal') {
    this.escapeTotalDuration = ESCAPE_DURATIONS[difficulty] || 35;
    this.escapeTimer = this.escapeTotalDuration;
    this.encounterState = ENCOUNTER_STATES.ESCAPE_SEQUENCE;
    if (this.eventBus) {
      this.eventBus.emit('escape:start', { duration: this.escapeTotalDuration });
    }
  }

  _enterPostIntroState() {
    if (this.gameType === 'bossRush') {
      this._triggerBossWarning();
    } else {
      this.encounterState = ENCOUNTER_STATES.TRAVEL;
    }
  }

  _triggerBossWarning() {
    if (this.bossWarningTriggered || this.bossSpawned) return false;
    this.bossWarningTriggered = true;
    this.encounterState = ENCOUNTER_STATES.BOSS_WARNING;
    this.warningTimer = this.currentLevel?.warningDuration ?? 3.0;
    if (this.eventBus) {
      this.eventBus.emit('boss:warning', {
        mode: this.mode,
        gameType: this.gameType,
        boss: this.getActiveBossConfig(),
        duration: this.warningTimer,
      });
    }
    return true;
  }

  isIntroActive() {
    return this.active && this.encounterState === ENCOUNTER_STATES.LEVEL_INTRO;
  }

  isWarningActive() {
    return this.active && this.encounterState === ENCOUNTER_STATES.BOSS_WARNING;
  }

  isClearActive() {
    return (
      this.active &&
      (this.encounterState === ENCOUNTER_STATES.LEVEL_COMPLETE ||
        this.encounterState === ENCOUNTER_STATES.BOSS_DEFEATED)
    );
  }

  canSpawnRegularEnemies() {
    if (!this.active || this.gameType === 'bossRush') return false;
    return (
      this.encounterState === ENCOUNTER_STATES.TRAVEL ||
      this.encounterState === ENCOUNTER_STATES.BOSS_APPROACH
    );
  }

  getTravelProgress() {
    if (!this.active || this.gameType !== 'campaign' || !this.currentLevel) return 0;
    if (
      this.encounterState === ENCOUNTER_STATES.BOSS_WARNING ||
      this.encounterState === ENCOUNTER_STATES.BOSS_ENTERING ||
      this.encounterState === ENCOUNTER_STATES.BOSS_FIGHT ||
      this.encounterState === ENCOUNTER_STATES.BOSS_DEFEATED ||
      this.encounterState === ENCOUNTER_STATES.LEVEL_COMPLETE
    ) {
      return 1;
    }

    const minDur = Math.max(0.001, Number(this.currentLevel.minTravelDuration) || 45);
    const maxDur = Math.max(minDur, Number(this.currentLevel.maxTravelDuration) || 60);
    const killTarget = Number(this.currentLevel.killTarget) || 0;

    const timeProgress = this.elapsedTravelTime / maxDur;
    const killRatio = killTarget > 0 ? this.levelKills / killTarget : 0;
    const acceleratedProgress = Math.min(this.elapsedTravelTime / minDur, killRatio);

    const raw = Math.max(timeProgress, acceleratedProgress);
    const safe = Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0;
    this.maxProgressReached = Math.max(this.maxProgressReached, safe);
    return this.maxProgressReached;
  }

  canTriggerBossEncounter() {
    if (!this.active || !this.currentLevel || this.bossWarningTriggered || this.bossSpawned) {
      return false;
    }

    if (this.gameType === 'campaign') {
      const minDur = Math.max(0, Number(this.currentLevel.minTravelDuration) || 45);
      const maxDur = Math.max(minDur, Number(this.currentLevel.maxTravelDuration) || 60);
      const killTarget = Math.max(1, Number(this.currentLevel.killTarget) || 1);
      return (
        this.elapsedTravelTime >= maxDur ||
        (this.elapsedTravelTime >= minDur && this.levelKills >= killTarget)
      );
    }

    if (this.gameType === 'survival') {
      const interval = this.mode === 'modern' ? 5 : 3;
      return this.wave % interval === 0 && this.waveKills >= 4;
    }

    if (this.gameType === 'bossRush') {
      return !this.isIntroActive() && !this.isClearActive();
    }

    return false;
  }

  shouldSpawnBoss() {
    return (
      this.active &&
      !this.bossSpawned &&
      this.encounterState === ENCOUNTER_STATES.BOSS_ENTERING
    );
  }

  onEnemyDestroyed() {
    if (!this.active || this.bossWarningTriggered || this.bossSpawned) return;
    if (this.gameType === 'campaign') {
      this.levelKills += 1;
    } else if (this.gameType === 'survival') {
      this.waveKills += 1;
      if (this.waveKills >= 10) {
        this.wave += 1;
        this.waveKills = 0;
        this.currentLevel = this._buildSurvivalWaveConfig(this.wave);
        if (this.eventBus) {
          this.eventBus.emit('survival:wave', { wave: this.wave });
        }
      }
    }
  }

  getActiveBossConfig() {
    if (!this.currentLevel) return CLASSIC_LEVELS[0].boss;
    if (this.gameType === 'bossRush') {
      const list = this.mode === 'modern' ? MODERN_LEVELS : CLASSIC_LEVELS;
      const base = list[this.bossIndex]?.boss || list[0].boss;
      return { ...base, maxHp: Math.round(base.maxHp * 0.9) };
    }
    return this.currentLevel.boss;
  }

  markBossSpawned() {
    this.bossSpawned = true;
    this.encounterState = ENCOUNTER_STATES.BOSS_ENTERING;
  }

  markBossEntered() {
    if (this.encounterState === ENCOUNTER_STATES.BOSS_ENTERING) {
      this.encounterState = ENCOUNTER_STATES.BOSS_FIGHT;
    }
  }

  onBossDefeated() {
    if (
      !this.active ||
      !this.currentLevel ||
      this.encounterState === ENCOUNTER_STATES.BOSS_DEFEATED ||
      this.encounterState === ENCOUNTER_STATES.LEVEL_COMPLETE
    ) {
      return { campaignComplete: false, nextLevel: null };
    }
    this.encounterState = ENCOUNTER_STATES.BOSS_DEFEATED;

    if (this.gameType === 'survival') {
      this.bossSpawned = false;
      this.bossWarningTriggered = false;
      this.wave += 1;
      this.waveKills = 0;
      this.currentLevel = this._buildSurvivalWaveConfig(this.wave);
      this.encounterState = ENCOUNTER_STATES.TRAVEL;
      return { campaignComplete: false, nextLevel: this.wave, interBossBonus: true };
    }

    if (this.gameType === 'bossRush') {
      const totalBosses =
        this.mode === 'modern' ? (this.expandedBossRush ? 20 : 15) : this.getTotalLevels();
      const defeatedCount = this.bossIndex + 1;
      const isFinal = defeatedCount >= totalBosses;
      if (isFinal) {
        this.campaignComplete = true;
        this.encounterState = ENCOUNTER_STATES.LEVEL_COMPLETE;
        return { campaignComplete: true, nextLevel: null };
      }
      this.clearTimer = 2.0;
      this.encounterState = ENCOUNTER_STATES.LEVEL_COMPLETE;
      return { campaignComplete: false, nextLevel: defeatedCount + 1, interBossBonus: true };
    }

    // Campaign mode
    const completedNumber = this.currentLevelNumber;
    const totalLevels = this.getTotalLevels();
    const isFinal = completedNumber >= totalLevels;

    if (this.eventBus) {
      this.eventBus.emit('level:completed', {
        mode: this.mode,
        levelNumber: completedNumber,
        level: this.currentLevel,
        isFinal,
      });
    }

    if (this.mode === 'modern' && completedNumber === 15) {
      // Trigger Battleworld Escape Sequence (preserved from v0.9.0)
      return { campaignComplete: false, startEscape: true, nextLevel: null };
    }

    if (isFinal) {
      this.campaignComplete = true;
      this.encounterState = ENCOUNTER_STATES.LEVEL_COMPLETE;
      return { campaignComplete: true, nextLevel: null };
    }

    this.clearTimer = 2.2;
    this.encounterState = ENCOUNTER_STATES.LEVEL_COMPLETE;
    return { campaignComplete: false, nextLevel: completedNumber + 1 };
  }

  update(dt) {
    if (!this.active) return { transitionedToNext: false };

    if (this.encounterState === ENCOUNTER_STATES.LEVEL_INTRO) {
      this.introTimer = Math.max(0, this.introTimer - dt);
      if (this.introTimer === 0) {
        this._enterPostIntroState();
      }
      return { transitionedToNext: false };
    }

    if (
      this.encounterState === ENCOUNTER_STATES.TRAVEL ||
      this.encounterState === ENCOUNTER_STATES.BOSS_APPROACH
    ) {
      this.elapsedTravelTime += dt;
      if (this.gameType === 'campaign') {
        const progress = this.getTravelProgress();
        if (progress >= 0.8 && this.encounterState === ENCOUNTER_STATES.TRAVEL) {
          this.encounterState = ENCOUNTER_STATES.BOSS_APPROACH;
        }
      }
      if (this.canTriggerBossEncounter()) {
        this._triggerBossWarning();
      }
    } else if (this.encounterState === ENCOUNTER_STATES.BOSS_WARNING) {
      this.warningTimer = Math.max(0, this.warningTimer - dt);
      if (this.warningTimer === 0) {
        this.encounterState = ENCOUNTER_STATES.BOSS_ENTERING;
      }
    } else if (this.encounterState === ENCOUNTER_STATES.LEVEL_COMPLETE) {
      if (this.clearTimer > 0) {
        this.clearTimer = Math.max(0, this.clearTimer - dt);
        if (this.clearTimer === 0 && !this.campaignComplete) {
          if (this.gameType === 'bossRush') {
            this.bossIndex += 1;
            this.currentLevelNumber = this.bossIndex + 1;
            this.currentLevel =
              this.mode === 'modern'
                ? getModernLevel(this.currentLevelNumber)
                : getClassicLevel(this.currentLevelNumber);
            this.bossSpawned = false;
            this.bossWarningTriggered = false;
            this.introTimer = 1.2;
            this.encounterState = ENCOUNTER_STATES.LEVEL_INTRO;
            return { transitionedToNext: true };
          }
          if (this.mode === 'modern' && this.gameType === 'campaign') {
            this.warpTimer = 2.2;
            this.encounterState = ENCOUNTER_STATES.WARP_JUMP;
            return { transitionedToNext: false };
          }
          this._loadLevel(this.currentLevelNumber + 1);
          return { transitionedToNext: true };
        }
      }
    } else if (this.encounterState === ENCOUNTER_STATES.WARP_JUMP) {
      this.warpTimer = Math.max(0, this.warpTimer - dt);
      if (this.warpTimer === 0) {
        this._loadLevel(this.currentLevelNumber + 1);
        return { transitionedToNext: true };
      }
    } else if (this.encounterState === ENCOUNTER_STATES.ESCAPE_SEQUENCE) {
      this.escapeTimer = Math.max(0, this.escapeTimer - dt);
      if (this.escapeTimer === 0) {
        this.endingTimer = 8.0;
        this.encounterState = ENCOUNTER_STATES.CINEMATIC_ENDING;
        if (this.eventBus) {
          this.eventBus.emit('ending:start', {});
        }
        return { enteredEnding: true };
      }
    } else if (this.encounterState === ENCOUNTER_STATES.CINEMATIC_ENDING) {
      this.endingTimer = Math.max(0, this.endingTimer - dt);
      if (this.endingTimer === 0) {
        this.campaignComplete = true;
        return { endingFinished: true };
      }
    }

    // Modern environmental hazards during active gameplay
    if (
      this.mode === 'modern' &&
      this.currentLevel?.hazardType &&
      (this.encounterState === ENCOUNTER_STATES.TRAVEL ||
        this.encounterState === ENCOUNTER_STATES.BOSS_APPROACH ||
        this.encounterState === ENCOUNTER_STATES.BOSS_FIGHT)
    ) {
      if (this.hazardActiveTimer > 0) {
        this.hazardActiveTimer = Math.max(0, this.hazardActiveTimer - dt);
      } else {
        this.hazardCooldown -= dt;
        if (this.hazardCooldown <= 0) {
          this.hazardActiveTimer = 2.6;
          this.hazardCooldown = 8.5;
          if (this.eventBus) {
            this.eventBus.emit('hazard:triggered', {
              hazardType: this.currentLevel.hazardType,
            });
          }
        }
      }
    }

    return { transitionedToNext: false };
  }

  pickEnemySpec(random = Math.random) {
    if (!this.currentLevel || !this.currentLevel.enemyPool?.length) {
      return { type: 'scout', pattern: 'straight' };
    }
    const pool = this.currentLevel.enemyPool;
    const total = pool.reduce((acc, item) => acc + item.weight, 0);
    let roll = random() * total;
    for (let i = 0; i < pool.length; i += 1) {
      roll -= pool[i].weight;
      if (roll <= 0) return pool[i];
    }
    return pool[0];
  }

  getTotalLevels() {
    return this.mode === 'modern' ? MODERN_LEVELS.length : CLASSIC_LEVELS.length;
  }
}
