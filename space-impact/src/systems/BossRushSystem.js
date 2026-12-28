import { DEFAULT_SHIP_ID, PLAYABLE_UNITS_CONFIG, getUnitConfig } from '../config/ships.config.js';
import { BOSS_RUSH_UNLOCK_MAP, BOSS_RUSH_TRANSITION_SECONDS } from '../config/boss-rush.config.js';

export class BossRushSystem {
  constructor(eventBus = null) {
    this.eventBus = eventBus;
    this.reset();
  }

  reset() {
    this.active = false;
    this.unlockedInSession = new Set([DEFAULT_SHIP_ID]);
    this.defeatedBossNumbers = new Set();
    this.inSafeSwapWindow = false;
    this.transitionTimer = 0;
    this.lastUnlockedUnits = [];
    this.initialUnitId = DEFAULT_SHIP_ID;
    this.currentUnitId = DEFAULT_SHIP_ID;
    this.unitsUsed = [DEFAULT_SHIP_ID];
    this.swapCount = 0;
    this.highestBossDefeated = 0;
  }

  startSession(visualMode = 'modern') {
    this.reset();
    // Independent Boss Rush unlock applies ONLY to Modern Boss Rush; Classic is untouched
    if (visualMode !== 'modern') {
      return;
    }
    this.active = true;
    this.unlockedInSession = new Set([DEFAULT_SHIP_ID]);
    this.initialUnitId = DEFAULT_SHIP_ID;
    this.currentUnitId = DEFAULT_SHIP_ID;
    this.unitsUsed = [DEFAULT_SHIP_ID];
  }

  isUnitUnlocked(unitId) {
    if (!this.active) return false;
    return this.unlockedInSession.has(unitId);
  }

  onBossDefeated(bossNumber) {
    if (!this.active) return { newlyUnlocked: [], transitionSeconds: 0 };
    if (this.defeatedBossNumbers.has(bossNumber)) {
      return { newlyUnlocked: [], transitionSeconds: this.transitionTimer };
    }
    this.defeatedBossNumbers.add(bossNumber);
    if (bossNumber > this.highestBossDefeated) {
      this.highestBossDefeated = bossNumber;
    }

    const rewardIds = BOSS_RUSH_UNLOCK_MAP[bossNumber] || [];
    const newlyUnlocked = [];
    for (const id of rewardIds) {
      if (!this.unlockedInSession.has(id)) {
        this.unlockedInSession.add(id);
        newlyUnlocked.push(getUnitConfig(id));
      }
    }

    this.lastUnlockedUnits = newlyUnlocked;
    // Open safe swap window & 5-second countdown unless final boss (15) was defeated
    if (bossNumber < 15) {
      this.inSafeSwapWindow = true;
      this.transitionTimer = BOSS_RUSH_TRANSITION_SECONDS;
    } else {
      this.inSafeSwapWindow = false;
      this.transitionTimer = 0;
    }

    if (this.eventBus && newlyUnlocked.length > 0) {
      this.eventBus.emit('bossRush:unlock', {
        bossNumber,
        units: newlyUnlocked,
      });
    }

    return {
      newlyUnlocked,
      transitionSeconds: this.transitionTimer,
    };
  }

  update(dt) {
    if (!this.active || !this.inSafeSwapWindow) return false;
    this.transitionTimer = Math.max(0, this.transitionTimer - dt);
    if (this.transitionTimer <= 0) {
      this.inSafeSwapWindow = false;
      return true; // transition finished -> next boss ready
    }
    return false;
  }

  closeSwapWindow() {
    this.inSafeSwapWindow = false;
    this.transitionTimer = 0;
  }

  swapUnit(newUnitId, { player, characterCombat } = {}) {
    if (!this.active) {
      return { ok: false, message: 'Fitur tukar unit hanya untuk Modern Boss Rush.' };
    }
    if (!this.unlockedInSession.has(newUnitId)) {
      return { ok: false, message: 'Unit ini masih terkunci pada sesi Boss Rush ini.' };
    }
    if (newUnitId === this.currentUnitId) {
      return { ok: true, unchanged: true, unit: getUnitConfig(newUnitId) };
    }

    const newUnit = getUnitConfig(newUnitId);

    if (player) {
      // Preserve position, HP percentage, lives, bombs, weapon, i-frames, and active buffs (anti-exploit)
      const hpRatio = player.maxHp > 0 ? Math.max(0, Math.min(1, player.hp / player.maxHp)) : 1;
      const savedX = player.x;
      const savedY = player.y;
      const savedLives = player.lives;
      const savedBombs = player.bombs;
      const savedWeapon = player.weaponId;
      const savedInvuln = player.invulnerableTimer;
      const savedShield = player.shieldTimer;
      const savedRapid = player.rapidFireTimer;
      const savedSpeed = player.speedBoostTimer;

      player.applyShipConfig(newUnit, 'modern');
      player.x = savedX;
      player.y = savedY;
      player.hp = Math.max(1, Math.min(player.maxHp, Math.round(player.maxHp * hpRatio)));
      player.lives = savedLives;
      player.bombs = savedBombs;
      player.weaponId = savedWeapon;
      player.invulnerableTimer = savedInvuln;
      player.shieldTimer = savedShield;
      player.rapidFireTimer = savedRapid;
      player.speedBoostTimer = savedSpeed;
    }

    if (characterCombat) {
      // Preserve remaining skill cooldown & ultimate lock (prevent cooldown reset exploit)
      const prevSkillCd = characterCombat.skillCooldownRemaining || 0;
      const prevUltLock = characterCombat.ultimateLockRemaining || 0;
      const prevStats = { ...characterCombat.stats };
      characterCombat.configure(newUnitId);
      characterCombat.skillCooldownRemaining = prevSkillCd;
      characterCombat.ultimateLockRemaining = prevUltLock;
      characterCombat.stats = prevStats;
    }

    this.currentUnitId = newUnitId;
    if (!this.unitsUsed.includes(newUnitId)) {
      this.unitsUsed.push(newUnitId);
    }
    this.swapCount += 1;

    if (this.eventBus) {
      this.eventBus.emit('bossRush:swapped', { unit: newUnit, swapCount: this.swapCount });
    }
    return { ok: true, unit: newUnit };
  }

  getAllUnitsWithSessionStatus() {
    return PLAYABLE_UNITS_CONFIG.map((unit) => {
      let unlockBoss = 0;
      for (const [bossNum, ids] of Object.entries(BOSS_RUSH_UNLOCK_MAP)) {
        if (ids.includes(unit.id)) {
          unlockBoss = Number(bossNum);
          break;
        }
      }
      return {
        ...unit,
        unlocked: this.unlockedInSession.has(unit.id),
        selected: unit.id === this.currentUnitId,
        bossRushUnlockLabel:
          unlockBoss === 0 ? 'Tersedia sejak awal sesi' : `Kalahkan Boss #${unlockBoss} di Boss Rush`,
      };
    });
  }

  getSummaryMetadata() {
    if (!this.active) return null;
    return {
      initialUnitId: this.initialUnitId,
      finalUnitId: this.currentUnitId,
      unitsUsed: [...this.unitsUsed],
      swapCount: this.swapCount,
      highestBossDefeated: this.highestBossDefeated,
    };
  }
}
