import {
  COSMETIC_VERSION,
  MAX_COSMETIC_TX_HISTORY,
  ALL_COSMETICS,
  DEFAULT_OWNED_COSMETIC_IDS,
  getCosmeticById,
  formatUnlockRequirement,
} from '../config/cosmetics.config.js';

export function createDefaultUnitCosmetics() {
  return {
    skin: 'skin_original',
    trail: 'trail_default',
    projectile: 'proj_default',
    aura: 'aura_none',
    explosion: 'exp_default',
  };
}

export function createDefaultCosmeticData() {
  return {
    cosmeticVersion: COSMETIC_VERSION,
    ownedCosmeticIds: [...DEFAULT_OWNED_COSMETIC_IDS],
    equippedCosmeticsByUnit: {},
    selectedAvatarId: 'avatar_default',
    selectedProfileFrameId: 'frame_default',
    selectedPlayerTitleId: 'title_rookie',
    cosmeticTransactionHistory: [],
  };
}

export class CosmeticSystem {
  constructor({ storage, resourceSystem = null, progressionSystem = null }) {
    this.storage = storage;
    this.resourceSystem = resourceSystem;
    this.progressionSystem = progressionSystem;
    this._inFlightPurchases = new Set();
    this.syncRetroactiveUnlocks();
  }

  _getData() {
    const d = this.storage.getCosmeticData();
    if (!Array.isArray(d.ownedCosmeticIds)) d.ownedCosmeticIds = [...DEFAULT_OWNED_COSMETIC_IDS];
    for (const defId of DEFAULT_OWNED_COSMETIC_IDS) {
      if (!d.ownedCosmeticIds.includes(defId)) d.ownedCosmeticIds.push(defId);
    }
    if (!d.equippedCosmeticsByUnit || typeof d.equippedCosmeticsByUnit !== 'object') {
      d.equippedCosmeticsByUnit = {};
    }
    if (!Array.isArray(d.cosmeticTransactionHistory)) d.cosmeticTransactionHistory = [];
    return d;
  }

  isOwned(cosmeticId) {
    return this._getData().ownedCosmeticIds.includes(cosmeticId);
  }

  _meetsProgressRequirement(item) {
    const u = item?.unlock;
    if (!u) return false;
    if (u.type === 'default') return true;
    if (u.type === 'level') {
      const lvl = this.progressionSystem ? this.progressionSystem.getSnapshot().level : 1;
      return lvl >= u.value;
    }
    if (u.type === 'modernChapter') {
      const prog = this.storage.getCampaignProgress('modern');
      const done = Array.isArray(prog?.completedLevels) ? prog.completedLevels.length : 0;
      return done >= u.value * 3;
    }
    if (u.type === 'classicComplete') {
      const prog = this.storage.getCampaignProgress('classic');
      return Array.isArray(prog?.completedLevels) && prog.completedLevels.length >= 8;
    }
    if (u.type === 'bossRushComplete') {
      const achs = this.storage.getAchievements ? this.storage.getAchievements() : {};
      return Boolean(achs.modern_boss_rush_complete || achs.boss_rush_master);
    }
    if (u.type === 'achievement') {
      const achs = this.storage.getAchievements ? this.storage.getAchievements() : {};
      return Boolean(achs[u.id]);
    }
    return false;
  }

  syncRetroactiveUnlocks() {
    const d = this._getData();
    const newlyUnlocked = [];
    for (const item of ALL_COSMETICS) {
      if (d.ownedCosmeticIds.includes(item.id)) continue;
      if (item.unlock?.type !== 'shop' && this._meetsProgressRequirement(item)) {
        d.ownedCosmeticIds.push(item.id);
        newlyUnlocked.push(item.id);
      }
    }
    if (newlyUnlocked.length > 0) {
      this.storage.saveCosmeticData(d);
    }
    return newlyUnlocked;
  }

  purchaseCosmetic(cosmeticId, txId = null) {
    const item = getCosmeticById(cosmeticId);
    if (!item) return { ok: false, reason: 'NOT_FOUND', message: 'Kosmetik tidak ditemukan.' };
    if (this.isOwned(cosmeticId)) {
      return { ok: false, duplicate: true, reason: 'ALREADY_OWNED', message: 'Kosmetik sudah dimiliki.' };
    }
    if (item.unlock?.type !== 'shop') {
      return { ok: false, reason: 'NOT_PURCHASABLE', message: formatUnlockRequirement(item) };
    }

    const id = txId || `cosmetic_buy:${cosmeticId}`;
    if (this._inFlightPurchases.has(id) || (this.resourceSystem && this.resourceSystem.hasProcessedTx(id))) {
      return { ok: false, duplicate: true, reason: 'DUPLICATE_TRANSACTION', message: 'Transaksi sudah diproses.' };
    }

    if (!this.resourceSystem) {
      return { ok: false, reason: 'NO_RESOURCE_SYSTEM', message: 'Sistem resource tidak tersedia.' };
    }

    this._inFlightPurchases.add(id);
    try {
      const spend = this.resourceSystem.spend({
        txId: id,
        credits: item.unlock.credits || 0,
        crystals: item.unlock.crystals || 0,
        reason: `Beli Kosmetik: ${item.name}`,
        meta: { cosmeticId },
      });
      if (!spend.ok) {
        return {
          ok: false,
          duplicate: Boolean(spend.duplicate),
          reason: spend.reason,
          message: 'Saldo Credits atau Crystal tidak mencukupi.',
        };
      }

      const d = this._getData();
      if (!d.ownedCosmeticIds.includes(cosmeticId)) {
        d.ownedCosmeticIds.push(cosmeticId);
      }
      d.cosmeticTransactionHistory.unshift({
        txId: id,
        cosmeticId,
        name: item.name,
        credits: item.unlock.credits || 0,
        crystals: item.unlock.crystals || 0,
        timestamp: new Date().toISOString(),
      });
      if (d.cosmeticTransactionHistory.length > MAX_COSMETIC_TX_HISTORY) {
        d.cosmeticTransactionHistory = d.cosmeticTransactionHistory.slice(0, MAX_COSMETIC_TX_HISTORY);
      }
      this.storage.saveCosmeticData(d);
      return { ok: true, duplicate: false, item, balance: spend.balance };
    } finally {
      this._inFlightPurchases.delete(id);
    }
  }

  getUnitCosmetics(unitId) {
    const d = this._getData();
    return {
      ...createDefaultUnitCosmetics(),
      ...(d.equippedCosmeticsByUnit[unitId] || {}),
    };
  }

  equipForUnit(unitId, cosmeticId) {
    const item = getCosmeticById(cosmeticId);
    if (!item) return { ok: false, reason: 'NOT_FOUND' };
    if (!this.isOwned(cosmeticId)) return { ok: false, reason: 'NOT_OWNED' };
    if (!['skin', 'trail', 'projectile', 'aura', 'explosion'].includes(item.category)) {
      return { ok: false, reason: 'INVALID_SLOT' };
    }

    const d = this._getData();
    const cur = this.getUnitCosmetics(unitId);
    cur[item.category] = cosmeticId;
    d.equippedCosmeticsByUnit[unitId] = cur;
    this.storage.saveCosmeticData(d);
    return { ok: true, unitId, equipped: cur };
  }

  resetUnitCosmetics(unitId) {
    const d = this._getData();
    d.equippedCosmeticsByUnit[unitId] = createDefaultUnitCosmetics();
    this.storage.saveCosmeticData(d);
    return { ok: true, unitId, equipped: d.equippedCosmeticsByUnit[unitId] };
  }

  getPilotIdentity() {
    const d = this._getData();
    return {
      avatar: getCosmeticById(d.selectedAvatarId) || getCosmeticById('avatar_default'),
      frame: getCosmeticById(d.selectedProfileFrameId) || getCosmeticById('frame_default'),
      title: getCosmeticById(d.selectedPlayerTitleId) || getCosmeticById('title_rookie'),
    };
  }

  equipPilotIdentity(cosmeticId) {
    const item = getCosmeticById(cosmeticId);
    if (!item) return { ok: false, reason: 'NOT_FOUND' };
    if (!this.isOwned(cosmeticId)) return { ok: false, reason: 'NOT_OWNED' };

    const d = this._getData();
    if (item.category === 'avatar') d.selectedAvatarId = cosmeticId;
    else if (item.category === 'frame') d.selectedProfileFrameId = cosmeticId;
    else if (item.category === 'title') d.selectedPlayerTitleId = cosmeticId;
    else return { ok: false, reason: 'INVALID_CATEGORY' };

    this.storage.saveCosmeticData(d);
    return { ok: true, identity: this.getPilotIdentity() };
  }

  getCatalogWithStatus(category = null) {
    this.syncRetroactiveUnlocks();
    const list = category ? ALL_COSMETICS.filter((c) => c.category === category) : ALL_COSMETICS;
    return list.map((item) => ({
      ...item,
      owned: this.isOwned(item.id),
      requirementLabel: formatUnlockRequirement(item),
    }));
  }
}
