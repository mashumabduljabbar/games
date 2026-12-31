import { GAME_CONFIG } from '../config/game.config.js';
import { ENEMIES_CONFIG } from '../config/enemies.config.js';
import { BOSSES_CONFIG } from '../config/bosses.config.js';
import { getShipConfig, BALANCE_VERSION } from '../config/ships.config.js';
import { isUpgradeActiveForMode } from '../config/upgrade.config.js';
import { getDifficultyConfig } from '../config/difficulty.config.js';
import { EventBus } from './EventBus.js';
import { GameState, GAME_STATES } from './GameState.js';
import { GameLoop } from './GameLoop.js';
import { EntityManager } from './EntityManager.js';
import { Player } from '../entities/Player.js';
import { Enemy } from '../entities/Enemy.js';
import { Boss } from '../entities/Boss.js';
import { PowerUp } from '../entities/PowerUp.js';
import { POWERUPS_CONFIG } from '../config/weapons.config.js';
import { CollisionSystem } from '../systems/CollisionSystem.js';
import { ScoreSystem } from '../systems/ScoreSystem.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { LevelSystem } from '../systems/LevelSystem.js';
import { CharacterCombatSystem } from '../systems/CharacterCombatSystem.js';
import { BossRushSystem } from '../systems/BossRushSystem.js';
import { AdvancedCombatSystem, calculateCombatRanking } from '../systems/AdvancedCombatSystem.js';
import { COMBAT_VERSION } from '../config/combat.config.js';
import { getBossRushVariant, ADVANCED_BOSS_RUSH_MODIFIERS } from '../config/boss-attacks.config.js';
import { AdvancedBossAttackSystem } from '../systems/AdvancedBossAttackSystem.js';

export class GameEngine {
  constructor({
    config = GAME_CONFIG,
    renderer = null,
    inputSystem = null,
    unitUpgradeSystem = null,
    random = Math.random,
    loopOptions = {},
  } = {}) {
    this.config = config;
    this.renderer = renderer;
    this.inputSystem = inputSystem;
    this.unitUpgradeSystem = unitUpgradeSystem;
    this.random = random;

    this.bounds = {
      width: config.logicalWidth,
      height: config.logicalHeight,
    };

    this.eventBus = new EventBus();
    this.state = new GameState(this.eventBus);
    this.entities = new EntityManager();
    this.collisionSystem = new CollisionSystem();
    this.scoreSystem = new ScoreSystem(config.score);
    this.combatSystem = new CombatSystem({
      eventBus: this.eventBus,
      scoreSystem: this.scoreSystem,
      random: this.random,
    });
    this.levelSystem = new LevelSystem({ eventBus: this.eventBus });
    this.characterCombat = new CharacterCombatSystem(this.eventBus);
    this.bossRush = new BossRushSystem(this.eventBus);
    this.advancedCombat = new AdvancedCombatSystem({ random: this.random, enabled: true });

    this.eventBus.on('enemy:destroyed', () => {
      this.levelSystem.onEnemyDestroyed();
    });

    this.eventBus.on('boss:defeated', () => {
      if (!this.levelSystem.active) return;
      if (this.bossRush.active) {
        // Clear dangerous enemy projectiles before Boss Rush transition
        this.entities.projectiles = this.entities.projectiles.filter((p) => p.owner === 'player');
        this.bossRush.onBossDefeated(this.state.bossesDefeated || 1);
      }
      const res = this.levelSystem.onBossDefeated();
      if (this.levelSystem.advancedBossRush && this.player.active) {
        // v1.10.8 Advanced Boss Rush: Full HP recovery (100% maxHp), NO extra-life conversion
        this.player.hp = this.player.maxHp;
        this.pickupNotice = {
          title: 'BOSS DIKALAHKAN',
          detail: 'HP DIPULIHKAN 100%!',
          color: '#22c55e',
          timer: 2.6,
        };
        if (this.advancedBossAttackSystem?.onBossDefeated) {
          this.advancedBossAttackSystem.onBossDefeated();
        }
      } else if (res.interBossBonus && this.player.active) {
        const healPct =
          this.session.difficulty === 'easy'
            ? 0.3
            : this.session.difficulty === 'hard'
              ? 0.1
              : 0.2;
        const healAmt = this.session.visualMode === 'modern'
          ? Math.round(this.player.maxHp * healPct)
          : 30;
        this.player.heal(healAmt);
        this.combatSystem.maybeSpawnPowerUp(this.bounds.width * 0.65, this.bounds.height / 2, this.entities);
      }
      if (res.startEscape) {
        this.escapeSnapshot = {
          hp: Math.max(30, this.player.hp),
          lives: Math.max(1, this.player.lives),
          bombs: this.player.bombs,
          weaponId: this.player.weaponId,
          score: this.scoreSystem.score,
        };
        this.entities.clearDynamicEntities();
        this.levelSystem.startEscapeSequence(this.session.difficulty);
        return;
      }
      if (res.campaignComplete) {
        this.state.setState(GAME_STATES.VICTORY);
        if (this.inputSystem) this.inputSystem.reset();
        this.eventBus.emit('campaign:victory', this.getRunSummary(true));
      }
    });

    this.eventBus.on('boss:warning', () => {
      // Clear remaining regular enemies & enemy projectiles for a fair boss transition
      this.entities.enemies = [];
      this.entities.projectiles = this.entities.projectiles.filter((p) => p.owner === 'player');
      if (this.player && this.player.active) {
        this.player.invulnerableTimer = Math.max(this.player.invulnerableTimer, 1.5);
      }
    });

    this.eventBus.on('boss:phase', ({ phaseInfo }) => {
      this.bossPhaseNotice = {
        text: `FASE ${phaseInfo.current}/${phaseInfo.total} — BOSS SEMAKIN KUAT!`,
        timer: 2.0,
      };
    });

    this.eventBus.on('powerup:collected', ({ definition, detail }) => {
      this.runMetrics.powerUpsCollected += 1;
      if (definition) {
        this.pickupNotice = {
          title: definition.label.toUpperCase(),
          detail: detail || definition.description || '',
          color: definition.color || '#38bdf8',
          timer: 1.8,
        };
      }
    });

    this.player = new Player(config.player, config.projectile);
    this.entities.setPlayer(this.player);

    this.spawnTimer = 0;
    this.nextBossAtKills = BOSSES_CONFIG.spawnAfterKills;
    this.autoFire = false;
    this.bestScoreForSession = 0;
    this.bossPhaseNotice = null;
    this.pickupNotice = null;
    this.escapeSnapshot = null;
    this.characterCombat.configure(this.session?.selectedUnitId);
    this.runMetrics = {
      runId: `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
      shotsFired: 0,
      shotsHit: 0,
      powerUpsCollected: 0,
      runRecorded: false,
    };
    this.session = {
      visualMode: 'classic',
      gameType: 'campaign',
      difficulty: 'normal',
      levelNumber: 1,
    };
    this.difficultyConfig = getDifficultyConfig('normal');

    this.loop = new GameLoop({
      maxDeltaSeconds: config.maxDeltaSeconds,
      onUpdate: (dt) => this.update(dt),
      onRender: () => this.render(),
      ...loopOptions,
    });
  }

  setRenderer(renderer) {
    this.renderer = renderer;
    if (this.renderer) {
      this.renderer.resize();
    }
  }

  startLoop() {
    if (this.renderer) {
      this.renderer.resize();
    }
    return this.loop.start();
  }

  stopLoop() {
    return this.loop.stop();
  }

  setAutoFire(enabled) {
    this.autoFire = Boolean(enabled);
  }

  setSessionOptions({
    visualMode = 'classic',
    gameType = 'campaign',
    difficulty = 'normal',
    levelNumber = 1,
    bestScore = 0,
    selectedUnitId = 'starfighter_default',
    bossRushVariant = 'standard_original',
  } = {}) {
    const isModernBossRush = visualMode === 'modern' && gameType === 'bossRush';
    const effectiveUnitId = isModernBossRush ? 'starfighter_default' : selectedUnitId;
    const variantCfg = getBossRushVariant(bossRushVariant);
    this._hasSession = true;
    this.session = {
      visualMode,
      gameType,
      difficulty,
      levelNumber,
      selectedUnitId: effectiveUnitId,
      bossRushVariant: variantCfg.id,
    };
    this.levelSystem.expandedBossRush = Boolean(isModernBossRush && variantCfg.expanded);
    this.levelSystem.advancedBossRush = Boolean(isModernBossRush && variantCfg.advanced);
    // v1.14.1 Universal Boss Attack System: enabled for all Modern modes (Campaign, Survival, Standard & Advanced Boss Rush)
    // Standard/Campaign/Survival use gentler cadence than Advanced Boss Rush.
    this.advancedBossAttackSystem = visualMode === 'modern'
      ? new AdvancedBossAttackSystem({ difficulty, arenaWidth: this.bounds.width, arenaHeight: this.bounds.height })
      : null;
    this._advAttackIdleTimer = this.levelSystem.advancedBossRush ? 5.0 : 8.0;
    this.bestScoreForSession = bestScore;
    this.difficultyConfig = getDifficultyConfig(difficulty);
    this.player.startingLives = this.difficultyConfig.startingLives;
    const baseShipCfg = getShipConfig(effectiveUnitId);
    const applyUpgrades = isUpgradeActiveForMode(visualMode, gameType);
    const shipCfg =
      applyUpgrades && this.unitUpgradeSystem
        ? this.unitUpgradeSystem.getEffectiveShipConfig(baseShipCfg)
        : baseShipCfg;
    this.player.applyShipConfig(shipCfg, visualMode);
    this.advancedCombat.enabled = visualMode === 'modern';
    this.advancedCombat.reset();
    // v1.14.1 Universal Character Combat: enabled in both Modern & Classic when a playable character is selected
    this.characterCombat.configure(effectiveUnitId);
    this.bossRush.startSession(isModernBossRush ? 'modern' : 'classic');
    this.combatSystem.dropChance = this.difficultyConfig.powerUpDropChance;
    this.scoreSystem.baseMultiplier =
      this.difficultyConfig.scoreMultiplier + (shipCfg.stats?.scoreMultiplierBonus ?? 0);
  }

  startGame(options = null) {
    if (options) {
      this.setSessionOptions(options);
    }
    this.state.resetSession();
    this.state.bossesDefeated = 0;
    this.runMetrics = {
      runId: `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
      shotsFired: 0,
      shotsHit: 0,
      powerUpsCollected: 0,
      runRecorded: false,
    };
    this.scoreSystem.reset();
    this.advancedCombat.reset();
    this.entities.clearDynamicEntities();
    this.player.reset();
    this.spawnTimer = 0.4;
    this.nextBossAtKills = BOSSES_CONFIG.spawnAfterKills;
    this.bossPhaseNotice = null;
    this.pickupNotice = null;
    this.escapeSnapshot = null;
    this.characterCombat.configure(this.session?.selectedUnitId);

    if (options && (this.session.visualMode === 'classic' || this.session.visualMode === 'modern')) {
      const m = this.session.visualMode;
      if (this.session.gameType === 'campaign') {
        this.levelSystem.startCampaignLevel(m, this.session.levelNumber || 1);
      } else if (this.session.gameType === 'survival') {
        this.levelSystem.startSurvival(m);
      } else if (this.session.gameType === 'bossRush') {
        this.levelSystem.startBossRush(m);
      } else {
        this.levelSystem.reset();
      }
    } else {
      this.levelSystem.reset();
    }

    this.state.setState(GAME_STATES.PLAYING);
    this.startLoop();
  }

  getRunSummary(completed = false) {
    const reached =
      this.session.gameType === 'survival'
        ? this.levelSystem.wave
        : this.session.gameType === 'bossRush'
          ? this.state.bossesDefeated || 0
          : this.levelSystem.currentLevelNumber || 1;
    return {
      runId: this.runMetrics.runId || `run_${Date.now().toString(36)}`,
      visualMode: this.session.visualMode,
      gameType: this.session.gameType,
      difficulty: this.session.difficulty,
      score: this.scoreSystem.score,
      enemiesDestroyed: this.state.hits,
      bossesDefeated: this.state.bossesDefeated || 0,
      shotsFired: this.runMetrics.shotsFired,
      shotsHit: this.runMetrics.shotsHit,
      powerUpsCollected: this.runMetrics.powerUpsCollected,
      durationSeconds: this.state.elapsedTime,
      reached,
      completed,
      bestCombo: this.scoreSystem.maxComboReached,
      livesRemaining: this.player.lives,
      selectedUnitId:
        this.bossRush.active
          ? this.bossRush.currentUnitId
          : this.session.selectedUnitId ||
            (this.session.visualMode === 'modern' ? 'starfighter_default' : 'classic_nokia_ship'),
      bossRushMeta: this.bossRush.getSummaryMetadata(),
      unitTier:
        this.session.visualMode === 'modern'
          ? getShipConfig(this.session.selectedUnitId).tier
          : 'Common',
      balanceVersion: BALANCE_VERSION,
      combatVersion: COMBAT_VERSION,
      bossRushVariant: this.session.bossRushVariant || 'standard_original',
      scoreCategoryKey:
        this.session.gameType === 'bossRush' && this.session.visualMode === 'modern'
          ? getBossRushVariant(this.session.bossRushVariant).scoreCategoryKey
          : this.session.gameType,
      combatRanking: calculateCombatRanking({
        completed,
        gameType: this.session.gameType,
        difficulty: this.session.difficulty,
        accuracyPercent:
          this.runMetrics.shotsFired > 0
            ? Math.round((this.runMetrics.shotsHit / this.runMetrics.shotsFired) * 100)
            : 0,
        damageReceived: this.advancedCombat.stats.damageReceived,
        bossesDefeated: this.state.bossesDefeated || 0,
        highestCombo: Math.max(this.scoreSystem.maxComboReached || 0, this.advancedCombat.stats.highestCombo || 0),
        survivalWave: this.session.gameType === 'survival' ? this.levelSystem.wave : 0,
      }),
      advancedCombatStats: this.advancedCombat.getStatsSnapshot(),
      lifeSnapshot: this.player.getLifeSnapshot(),
      skillActivations: this.characterCombat.stats.skillActivations,
      ultimateActivations: this.characterCombat.stats.ultimateActivations,
      abilityDamage: this.characterCombat.stats.abilityDamage,
      abilityKills: this.characterCombat.stats.abilityKills,
    };
  }

  swapBossRushUnit(unitId) {
    return this.swapUnitUniversal(unitId, { useBossRushRules: true });
  }

  /**
   * v1.14.1 Universal Mid-Game Unit Selection:
   * Works across ALL modes (Classic/Modern Campaign, Survival, Boss Rush Standard/Advanced/Extended).
   * Preserves score, lives, proportional HP, bombs, active power-ups, boss HP/state, and skill cooldown.
   */
  swapUnitUniversal(unitId, { useBossRushRules = false } = {}) {
    if (useBossRushRules) {
      const res = this.bossRush.swapUnit(unitId, {
        player: this.player,
        characterCombat: this.characterCombat,
      });
      if (res.ok && !res.unchanged) {
        this.session.selectedUnitId = unitId;
        if (this.player) {
          this.player.active = true;
          this.player.x = Math.max(40, Math.min(this.bounds.width - 40, this.player.x || 120));
          this.player.y = Math.max(40, Math.min(this.bounds.height - 40, this.player.y || this.bounds.height / 2));
        }
      }
      return res;
    }

    if (!unitId) return { ok: false, reason: 'invalid_unit' };
    if (unitId === this.session?.selectedUnitId) {
      return { ok: true, unchanged: true, unitId };
    }

    const baseShipCfg = getShipConfig(unitId);
    if (!baseShipCfg || baseShipCfg.id !== unitId) return { ok: false, reason: 'unknown_unit' };

    // Preserve combat state & cooldowns (no exploit reset!)
    const prevCooldown = this.characterCombat?.skillCooldownRemaining || 0;
    const prevHpRatio = this.player && this.player.maxHp > 0
      ? Math.max(0.01, Math.min(1, this.player.hp / this.player.maxHp))
      : 1;
    const prevLives = this.player?.lives ?? 5;
    const prevBombs = this.player?.bombs ?? 1;
    const prevShield = this.player?.shieldTimer ?? 0;
    const prevX = this.player?.x ?? 120;
    const prevY = this.player?.y ?? this.bounds.height / 2;

    const visualMode = this.session?.visualMode || 'modern';
    const gameType = this.session?.gameType || 'campaign';
    const applyUpgrades = isUpgradeActiveForMode(visualMode, gameType);
    const shipCfg =
      applyUpgrades && this.unitUpgradeSystem
        ? this.unitUpgradeSystem.getEffectiveShipConfig(baseShipCfg)
        : baseShipCfg;

    this.player.applyShipConfig(shipCfg, visualMode);
    this.player.hp = Math.max(1, Math.round(this.player.maxHp * prevHpRatio));
    this.player.lives = prevLives;
    this.player.bombs = prevBombs;
    this.player.shieldTimer = prevShield;
    this.player.x = Math.max(40, Math.min(this.bounds.width - 40, prevX));
    this.player.y = Math.max(40, Math.min(this.bounds.height - 40, prevY));
    this.player.active = true;

    this.characterCombat.configure(unitId);
    if (this.characterCombat.isCharacterActive() && prevCooldown > 0) {
      this.characterCombat.skillCooldownRemaining = Math.min(
        this.characterCombat.profile?.specialSkill?.cooldown || prevCooldown,
        prevCooldown
      );
    }

    this.session.selectedUnitId = unitId;
    return { ok: true, unchanged: false, unitId };
  }

  restartGame() {
    this.startGame(
      this._hasSession ? { ...this.session, bestScore: this.bestScoreForSession } : null
    );
  }

  retryEscape() {
    if (!this.escapeSnapshot) return false;
    this.entities.clearDynamicEntities();
    this.player.reset();
    this.player.hp = this.escapeSnapshot.hp;
    this.player.lives = this.escapeSnapshot.lives;
    this.player.bombs = this.escapeSnapshot.bombs;
    this.player.setWeapon(this.escapeSnapshot.weaponId);
    this.scoreSystem.score = this.escapeSnapshot.score;
    this.runMetrics.runRecorded = false;
    this.levelSystem.startEscapeSequence(this.session.difficulty);
    this.state.setState(GAME_STATES.PLAYING);
    return true;
  }

  pauseGame() {
    if (this.state.is(GAME_STATES.PLAYING)) {
      this.state.setState(GAME_STATES.PAUSED);
      if (this.inputSystem) this.inputSystem.reset();
    }
  }

  resumeGame() {
    if (this.state.is(GAME_STATES.PAUSED)) {
      if (this.inputSystem) this.inputSystem.reset();
      if (this.loop) {
        if (typeof this.loop.resetClock === 'function') this.loop.resetClock();
        if (!this.loop.running) this.startLoop();
      }
      this.state.setState(GAME_STATES.PLAYING);
    }
  }

  togglePause() {
    if (this.state.is(GAME_STATES.PLAYING)) {
      this.pauseGame();
    } else if (this.state.is(GAME_STATES.PAUSED)) {
      this.resumeGame();
    }
  }

  _pickEnemyArchetype() {
    const list = Object.values(ENEMIES_CONFIG);
    const totalWeight = list.reduce((acc, item) => acc + item.weight, 0);
    let roll = this.random() * totalWeight;
    for (let i = 0; i < list.length; i += 1) {
      roll -= list[i].weight;
      if (roll <= 0) return list[i];
    }
    return list[0];
  }

  spawnEnemy() {
    let archetype = this._pickEnemyArchetype();
    let pattern = 'straight';
    let levelSpeedScale = 1;
    let levelHpScale = 1;

    if (this.levelSystem.active && this.levelSystem.currentLevel) {
      const spec = this.levelSystem.pickEnemySpec(this.random);
      archetype = ENEMIES_CONFIG[spec.type] || archetype;
      pattern = spec.pattern || 'straight';
      levelSpeedScale = this.levelSystem.currentLevel.speedScale || 1;
      levelHpScale = this.levelSystem.currentLevel.hpScale || 1;
    }

    const enemyCfg = this.config.enemy;
    const minY = enemyCfg.spawnPaddingY + 28;
    const maxY = this.bounds.height - enemyCfg.spawnPaddingY;
    const y = minY + this.random() * (maxY - minY);
    const speed =
      (archetype.minSpeed + this.random() * (archetype.maxSpeed - archetype.minSpeed)) *
      this.difficultyConfig.enemySpeedMultiplier *
      levelSpeedScale;
    const hp = Math.max(
      1,
      Math.round(archetype.hp * this.difficultyConfig.enemyHpMultiplier * levelHpScale)
    );

    const enemy = new Enemy({
      x: this.bounds.width + archetype.width / 2,
      y,
      width: archetype.width,
      height: archetype.height,
      speed,
      hp,
      contactDamage: archetype.contactDamage,
      score: archetype.score,
      color: archetype.color,
      type: archetype.id,
      pattern,
      canFire: archetype.canFire,
      fireInterval: archetype.fireInterval ?? 2.2,
      projectileSpeed: archetype.projectileSpeed ?? 300,
      projectileDamage: archetype.projectileDamage ?? 18,
      cullMargin: enemyCfg.cullMargin,
    });
    this.entities.addEnemy(enemy);
    return enemy;
  }

  spawnBoss(bossConfig = BOSSES_CONFIG.vanguardCore) {
    if (this.entities.boss && this.entities.boss.active) return this.entities.boss;
    const effectiveCfg =
      this.levelSystem.advancedBossRush && bossConfig?.maxHp
        ? { ...bossConfig, maxHp: Math.round(bossConfig.maxHp * ADVANCED_BOSS_RUSH_MODIFIERS.hpMultiplier) }
        : bossConfig;
    const boss = new Boss(effectiveCfg, this.bounds.width, this.bounds.height);
    if (this.advancedBossAttackSystem) {
      this.advancedBossAttackSystem.reset();
      this.advancedBossAttackSystem.itemSpawnTimer = 9.0; // First item within 8-12s
      this._advAttackIdleTimer = 5.5; // First special attack within 5-10s
    }
    this.entities.setBoss(boss);
    this.eventBus.emit('boss:spawned', { boss });
    return boss;
  }

  update(dt) {
    if (this.renderer && !this.state.is(GAME_STATES.PAUSED)) {
      this.renderer.updateBackground(dt);
    }

    if (!this.state.is(GAME_STATES.PLAYING)) {
      return;
    }

    this.state.elapsedTime += dt;
    this.scoreSystem.update(dt);
    this.combatSystem.update(dt);
    if (this.bossPhaseNotice) {
      this.bossPhaseNotice.timer -= dt;
      if (this.bossPhaseNotice.timer <= 0) this.bossPhaseNotice = null;
    }
    if (this.pickupNotice) {
      this.pickupNotice.timer -= dt;
      if (this.pickupNotice.timer <= 0) this.pickupNotice = null;
    }

    const levelTick = this.levelSystem.update(dt);
    if (levelTick.transitionedToNext) {
      this.entities.clearDynamicEntities();
      this.spawnTimer = 0.6;
    }
    if (levelTick.endingFinished) {
      this.state.setState(GAME_STATES.VICTORY);
      if (this.inputSystem) this.inputSystem.reset();
      this.eventBus.emit('campaign:victory', this.getRunSummary(true));
      return;
    }

    // 1. Update player, standard weapon, and special weapon (Mega Bomb)
    const rawInput = this.inputSystem
      ? this.inputSystem.getState()
      : { moveX: 0, moveY: 0, fire: false, special: false };
    // Auto-fire only during active combat (never during intro, warning, warp, or clear)
    const allowAutoFire =
      this.autoFire &&
      (!this.levelSystem.active ||
        (!this.levelSystem.isIntroActive() &&
          !this.levelSystem.isWarningActive() &&
          !this.levelSystem.isWarpActive() &&
          !this.levelSystem.isClearActive()));

    const inputState = {
      ...rawInput,
      fire: rawInput.fire || allowAutoFire,
    };

    // Skip intro, warp jump, or cinematic ending when player presses fire
    if (
      (this.levelSystem.isIntroActive() ||
        this.levelSystem.isWarpActive() ||
        this.levelSystem.isEndingActive()) &&
      rawInput.fire
    ) {
      const wasEnding = this.levelSystem.isEndingActive();
      this.levelSystem.skipIntro();
      if (wasEnding) {
        this.state.setState(GAME_STATES.VICTORY);
        if (this.inputSystem) this.inputSystem.reset();
        this.eventBus.emit('campaign:victory', this.getRunSummary(true));
        return;
      }
    }

    // Apply bounded Modern environmental hazard effects (frost slow / gentle gravity pull)
    const hazardActive = this.levelSystem.hazardActiveTimer > 0;
    const hazardType = this.levelSystem.currentLevel?.hazardType;
    const effectiveDt = hazardActive && hazardType === 'frost_wave' ? dt * 0.68 : dt;

    const onAbilityEnemyDestroyed = (enemy) => {
      this.state.addHit();
      this.scoreSystem.addKill(enemy.score);
      this.eventBus.emit('enemy:destroyed', { enemy });
    };
    const onAbilityBossDamaged = (boss, dmg) => {
      if (!boss || !boss.active || boss._defeatedHandled) return;
      const defeated = boss.takeDamage(dmg);
      if (!defeated && boss._lastPhaseChanged) {
        boss._lastPhaseChanged = false;
        this.eventBus.emit('boss:phase', { boss, phaseInfo: boss.getPhaseInfo() });
      }
      if (defeated && !boss._defeatedHandled) {
        boss._defeatedHandled = true;
        this.state.bossesDefeated = (this.state.bossesDefeated || 0) + 1;
        this.scoreSystem.addKill(boss.score);
        this.eventBus.emit('boss:defeated', { boss });
      }
    };

    this.bossRush.update(dt);
    this.characterCombat.update(dt, {
      player: this.player,
      entities: this.entities,
      onEnemyDestroyed: onAbilityEnemyDestroyed,
      onBossDamaged: onAbilityBossDamaged,
    });

    if (
      this.inputSystem?.consumeSkillPress &&
      this.inputSystem.consumeSkillPress() &&
      this.characterCombat.isCharacterActive()
    ) {
      this.characterCombat.activateSpecialSkill({
        player: this.player,
        entities: this.entities,
        onEnemyDestroyed: onAbilityEnemyDestroyed,
        onBossDamaged: onAbilityBossDamaged,
      });
    }

    const buff = this.characterCombat.getPlayerBuffMultipliers();
    const playerEffectiveDt = effectiveDt * (1 + (buff.speedBonus || 0));

    const maxProjectiles = this.config.maxActiveProjectiles ?? 48;
    let firedThisTick = false;
    this.player.update(playerEffectiveDt, inputState, this.bounds, (projectile) => {
      if (this.entities.projectiles.length < maxProjectiles) {
        if (buff.damageBonus > 0) {
          projectile.damage = Math.round(projectile.damage * (1 + buff.damageBonus));
        }
        if (this.player.shipConfig?.projectileColor && projectile.owner === 'player') {
          projectile.color = this.player.shipConfig.projectileColor;
        }
        this.entities.addProjectile(projectile);
        this.runMetrics.shotsFired += 1;
        firedThisTick = true;
      }
    });
    if (hazardActive && hazardType === 'gravity_well') {
      this.player.y = Math.min(
        this.bounds.height - this.player.height / 2 - this.player.padding,
        this.player.y + 42 * dt
      );
    }
    if (firedThisTick) {
      this.eventBus.emit('player:shoot', { weaponId: this.player.weaponId });
    }

    const specialTriggered = this.inputSystem?.consumeSpecialPress
      ? this.inputSystem.consumeSpecialPress()
      : inputState.special;
    if (specialTriggered) {
      if (this.characterCombat.isCharacterActive()) {
        this.characterCombat.activateUltimate({
          player: this.player,
          entities: this.entities,
          onEnemyDestroyed: onAbilityEnemyDestroyed,
          onBossDamaged: onAbilityBossDamaged,
        });
      } else {
        this.combatSystem.triggerMegaBomb(this.player, this.entities, this.state);
      }
    }

    // 2. Spawn regular enemies or boss (using Boss Encounter State Machine)
    const maxEnemies = this.config.maxActiveEnemies ?? 16;
    // During Battleworld Escape Sequence, spawn falling debris/enemies to dodge
    if (this.levelSystem.isEscapeActive()) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        if (this.entities.enemies.length < maxEnemies) {
          this.spawnEnemy();
        }
        this.spawnTimer = 0.55;
      }
    } else if (this.levelSystem.active) {
      if (this.levelSystem.shouldSpawnBoss() && !this.entities.boss) {
        this.spawnBoss(this.levelSystem.getActiveBossConfig());
        this.levelSystem.markBossSpawned();
      } else if (this.levelSystem.canSpawnRegularEnemies() && !this.entities.boss) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          if (this.entities.enemies.length < maxEnemies) {
            this.spawnEnemy();
          }
          this.spawnTimer = this.levelSystem.currentLevel.spawnInterval;
        }
      }
    } else if (!this.entities.boss) {
      if (this.state.hits >= this.nextBossAtKills) {
        this.spawnBoss();
        this.nextBossAtKills += BOSSES_CONFIG.spawnAfterKills;
      } else {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          if (this.entities.enemies.length < maxEnemies) {
            this.spawnEnemy();
          }
          this.spawnTimer = this.config.enemy.spawnInterval;
        }
      }
    }

    // 3. Update projectiles (with homing target list)
    const homingTargets = this.entities.boss
      ? [...this.entities.enemies, this.entities.boss]
      : this.entities.enemies;

    const enemyTimeScale = this.characterCombat.getEnemyTimeScale();
    for (let i = 0; i < this.entities.projectiles.length; i += 1) {
      const p = this.entities.projectiles[i];
      const pDt = p.owner === 'enemy' ? dt * enemyTimeScale : dt;
      p.update(pDt, this.bounds, homingTargets);
    }

    // 4. Update enemies (bounded Time Distortion slow only on regular enemies, never global dt)
    for (let i = 0; i < this.entities.enemies.length; i += 1) {
      this.entities.enemies[i].update(dt * enemyTimeScale, (proj) => this.entities.addProjectile(proj));
    }

    // 5. Update boss
    if (this.entities.boss && this.entities.boss.active) {
      this.entities.boss.update(
        dt,
        this.bounds,
        (proj) => this.entities.addProjectile(proj),
        this.player
      );
      if (this.entities.boss.entered && this.levelSystem.active) {
        this.levelSystem.markBossEntered();
      }
      // 5b. Advanced Boss Rush runtime: unique special attacks + dynamic power-ups
      if (this.entities.boss.entered && this.advancedBossAttackSystem) {
        if (!this.advancedBossAttackSystem.activeAttack) {
          this._advAttackIdleTimer = Math.max(0, (this._advAttackIdleTimer ?? 5.5) - dt);
          if (this._advAttackIdleTimer <= 0) {
            const phaseIdx = (this.entities.boss.currentPhaseIndex ?? 0) + 1;
            const started = this.advancedBossAttackSystem.startAttack(
              this.entities.boss.id || 'modern_01',
              phaseIdx,
              this.player.y
            );
            this._advAttackIdleTimer = started ? 2.5 : 1.0;
          }
        }
        const advRes = this.advancedBossAttackSystem.update(dt, {
          paused: false,
          player: this.player,
          activeItemsCount: this.entities.powerUps.length,
        });
        if (advRes.damageTick > 0) {
          this.combatSystem.handlePlayerDamaged(this.player, advRes.damageTick, () => this.triggerGameOver());
        }
        if (advRes.spawnPowerUp) {
          const def =
            POWERUPS_CONFIG.types.find((t) => t.id === advRes.spawnPowerUp.powerUpId) ||
            POWERUPS_CONFIG.types[0];
          if (def) {
            this.entities.addPowerUp(
              new PowerUp({ x: advRes.spawnPowerUp.x, y: advRes.spawnPowerUp.y, definition: def })
            );
          }
        }
      }
    }

    // 6. Update power-ups
    for (let i = 0; i < this.entities.powerUps.length; i += 1) {
      this.entities.powerUps[i].update(dt);
    }

    // 7. Collision detection & combat resolution
    const onGameOver = () => {
      this.state.setState(GAME_STATES.GAME_OVER);
      if (this.inputSystem) this.inputSystem.reset();
      this.eventBus.emit('player:gameover', this.getRunSummary(false));
    };

    const collisionResult = this.collisionSystem.check(this.entities, {
      onProjectileHitEnemy: (projectile, enemy) => {
        this.runMetrics.shotsHit += 1;
        this.eventBus.emit('enemy:hit', { enemy });
        this.combatSystem.handleProjectileHitEnemy(projectile, enemy, this.entities, this.state);
      },
      onProjectileHitBoss: (projectile, boss) => {
        this.runMetrics.shotsHit += 1;
        this.eventBus.emit('enemy:hit', { boss });
        this.combatSystem.handleProjectileHitBoss(projectile, boss, this.state);
      },
      onEnemyProjectileHitPlayer: (player, projectile) => {
        this.combatSystem.handlePlayerDamaged(player, projectile.damage, onGameOver);
      },
      onPlayerHitEnemy: (player, enemy) => {
        this.combatSystem.handlePlayerDamaged(player, enemy.contactDamage, onGameOver);
      },
      onPlayerHitBoss: (player, boss) => {
        this.combatSystem.handlePlayerDamaged(player, boss.contactDamage, onGameOver);
      },
      onPlayerCollectPowerUp: (player, powerUp) => {
        this.combatSystem.applyPowerUp(player, powerUp);
      },
    });

    // 8. Cleanup inactive entities
    this.entities.cleanup();

    this.eventBus.emit('engine:tick', {
      fps: this.loop.fps,
      entities: this.entities.getTotalCount(),
      hits: this.state.hits,
      score: this.scoreSystem.score,
      combo: this.scoreSystem.combo,
      state: this.state.current,
      collisionResult,
    });
  }

  render() {
    if (this.renderer) {
      this.renderer.render(this.entities, this.state, {
        scoreSystem: this.scoreSystem,
        combatSystem: this.combatSystem,
        levelSystem: this.levelSystem,
        bestScore: this.bestScoreForSession,
        bossPhaseNotice: this.bossPhaseNotice,
        pickupNotice: this.pickupNotice,
        advancedBossAttack: this.advancedBossAttackSystem?.activeAttack || null,
        bossRushVariant: this.session.bossRushVariant || 'standard_original',
        characterCombat: this.characterCombat,
        characterEffects: this.characterCombat?.activeVisualEffects || [],
      });
    }
  }

  getDebugStats() {
    return {
      fps: this.loop.fps,
      entities: this.entities.getTotalCount(),
      enemies: this.entities.enemies.length,
      projectiles: this.entities.projectiles.length,
      powerUps: this.entities.powerUps.length,
      hits: this.state.hits,
      score: this.scoreSystem.score,
      combo: this.scoreSystem.combo,
      lives: this.player.lives,
      hp: this.player.hp,
      weapon: this.player.getWeapon().label,
      bombs: this.player.bombs,
      state: this.state.current,
    };
  }
}
