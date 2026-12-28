import { DEFAULT_SHIP_ID, SHIPS_CONFIG, getShipConfig } from '../config/ships.config.js';

export class HangarSystem {
  constructor(storage) {
    this.storage = storage;
    this.syncRetroactiveUnlocks();
  }

  _getHighestCompletedLevel(mode = 'modern') {
    const modeData = this.storage.data.campaign?.[mode];
    if (!modeData) return 0;
    let highest = 0;
    const byDiff = modeData.byDifficulty || {};
    for (const diffProg of Object.values(byDiff)) {
      if (Array.isArray(diffProg.completedLevels)) {
        for (const lv of diffProg.completedLevels) {
          if (lv > highest) highest = lv;
        }
      }
    }
    if (Array.isArray(modeData.completedLevels)) {
      for (const lv of modeData.completedLevels) {
        if (lv > highest) highest = lv;
      }
    }
    return highest;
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
    const newlyUnlocked = [];

    for (const ship of SHIPS_CONFIG) {
      if (unlocked.has(ship.id)) continue;
      const cond = ship.unlockCondition;
      if (!cond || cond.type === 'default') {
        unlocked.add(ship.id);
        continue;
      }
      if (cond.type === 'campaign_level') {
        const best = cond.mode === 'classic' ? highestClassic : highestModern;
        if (best >= cond.level) {
          unlocked.add(ship.id);
          newlyUnlocked.push(ship);
        }
      }
    }

    this.storage.data.hangar.unlockedUnits = Array.from(unlocked);
    if (newlyUnlocked.length > 0) {
      this.storage.save();
    }
    return newlyUnlocked;
  }

  isUnlocked(shipId) {
    if (shipId === DEFAULT_SHIP_ID) return true;
    const list = this.storage.data.hangar?.unlockedUnits || [DEFAULT_SHIP_ID];
    return list.includes(shipId);
  }

  getSelectedShipId() {
    const id = this.storage.getSettings().selectedUnitId || DEFAULT_SHIP_ID;
    return this.isUnlocked(id) ? id : DEFAULT_SHIP_ID;
  }

  getSelectedShip() {
    return getShipConfig(this.getSelectedShipId());
  }

  selectShip(shipId) {
    if (!this.isUnlocked(shipId)) {
      return { ok: false, message: 'Pesawat ini masih terkunci.' };
    }
    this.storage.updateSettings({ selectedUnitId: shipId });
    return { ok: true, ship: getShipConfig(shipId) };
  }

  getAllShipsWithStatus() {
    const selectedId = this.getSelectedShipId();
    return SHIPS_CONFIG.map((ship) => ({
      ...ship,
      unlocked: this.isUnlocked(ship.id),
      selected: ship.id === selectedId,
    }));
  }

  getSummary() {
    const all = this.getAllShipsWithStatus();
    const unlockedCount = all.filter((s) => s.unlocked).length;
    return {
      unlocked: unlockedCount,
      total: all.length,
      selected: this.getSelectedShip(),
    };
  }
}
