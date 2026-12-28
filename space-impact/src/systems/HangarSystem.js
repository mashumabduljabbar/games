import {
  DEFAULT_SHIP_ID,
  PLAYABLE_UNITS_CONFIG,
  getUnitConfig,
} from '../config/ships.config.js';

export class HangarSystem {
  constructor(storage) {
    this.storage = storage;
    this.syncRetroactiveUnlocks();
  }

  _getCompletedLevelsSet(mode = 'modern') {
    const modeData = this.storage.data.campaign?.[mode];
    const completed = new Set();
    if (!modeData) return completed;
    const byDiff = modeData.byDifficulty || {};
    for (const diffProg of Object.values(byDiff)) {
      if (Array.isArray(diffProg.completedLevels)) {
        for (const lv of diffProg.completedLevels) completed.add(lv);
      }
    }
    if (Array.isArray(modeData.completedLevels)) {
      for (const lv of modeData.completedLevels) completed.add(lv);
    }
    return completed;
  }

  _getHighestCompletedLevel(mode = 'modern') {
    let highest = 0;
    for (const lv of this._getCompletedLevelsSet(mode)) {
      if (lv > highest) highest = lv;
    }
    return highest;
  }

  isCampaignCompleted(mode = 'modern') {
    const requiredFinalLevel = mode === 'modern' ? 15 : 8;
    return this._getCompletedLevelsSet(mode).has(requiredFinalLevel);
  }

  syncRetroactiveUnlocks() {
    if (!this.storage.data.hangar) {
      this.storage.data.hangar = {
        unlockedUnits: [DEFAULT_SHIP_ID],
      };
    }
    const unlocked = new Set(this.storage.data.hangar.unlockedUnits || [DEFAULT_SHIP_ID]);
    unlocked.add(DEFAULT_SHIP_ID);

    const highestModern = this._getHighestCompletedLevel('modern');
    const highestClassic = this._getHighestCompletedLevel('classic');
    const modernCompleted = this.isCampaignCompleted('modern');
    const newlyUnlocked = [];

    for (const unit of PLAYABLE_UNITS_CONFIG) {
      if (unlocked.has(unit.id)) continue;
      const cond = unit.unlockCondition;
      if (!cond || cond.type === 'default') {
        unlocked.add(unit.id);
        continue;
      }
      if (cond.type === 'campaign_level') {
        const best = cond.mode === 'classic' ? highestClassic : highestModern;
        if (best >= cond.level) {
          unlocked.add(unit.id);
          newlyUnlocked.push(unit);
        }
      } else if (cond.type === 'campaign_complete') {
        const done = cond.mode === 'classic' ? this.isCampaignCompleted('classic') : modernCompleted;
        if (done) {
          unlocked.add(unit.id);
          newlyUnlocked.push(unit);
        }
      }
    }

    this.storage.data.hangar.unlockedUnits = Array.from(unlocked);
    if (newlyUnlocked.length > 0) {
      this.storage.save();
    }
    return newlyUnlocked;
  }

  isUnlocked(unitId) {
    if (unitId === DEFAULT_SHIP_ID) return true;
    const list = this.storage.data.hangar?.unlockedUnits || [DEFAULT_SHIP_ID];
    return list.includes(unitId);
  }

  getSelectedShipId() {
    const id = this.storage.getSettings().selectedUnitId || DEFAULT_SHIP_ID;
    return this.isUnlocked(id) ? id : DEFAULT_SHIP_ID;
  }

  getSelectedShip() {
    return getUnitConfig(this.getSelectedShipId());
  }

  selectShip(unitId) {
    if (!this.isUnlocked(unitId)) {
      return { ok: false, message: 'Unit ini masih terkunci.' };
    }
    this.storage.updateSettings({ selectedUnitId: unitId });
    return { ok: true, ship: getUnitConfig(unitId) };
  }

  getAllUnitsWithStatus() {
    const selectedId = this.getSelectedShipId();
    return PLAYABLE_UNITS_CONFIG.map((unit) => ({
      ...unit,
      unlocked: this.isUnlocked(unit.id),
      selected: unit.id === selectedId,
    }));
  }

  getAllShipsWithStatus() {
    return this.getAllUnitsWithStatus().filter((u) => u.type === 'ship');
  }

  getCharactersWithStatus() {
    return this.getAllUnitsWithStatus().filter((u) => u.type === 'character');
  }

  getSummary() {
    const all = this.getAllUnitsWithStatus();
    const ships = all.filter((u) => u.type === 'ship');
    const characters = all.filter((u) => u.type === 'character');
    return {
      unlocked: all.filter((u) => u.unlocked).length,
      total: all.length,
      shipsUnlocked: ships.filter((u) => u.unlocked).length,
      shipsTotal: ships.length,
      charactersUnlocked: characters.filter((u) => u.unlocked).length,
      charactersTotal: characters.length,
      selected: this.getSelectedShip(),
    };
  }
}
