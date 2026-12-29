import { getShipConfig } from '../config/ships.config.js';
import {
  UPGRADE_VERSION,
  UPGRADE_ATTRIBUTES,
  UPGRADE_ATTRIBUTE_MAP,
  MAX_UPGRADE_LEVEL,
  FINAL_STAT_CAPS,
  RESET_REFUND_POLICY,
  getUpgradeCost,
  getMaxUpgradeLevelForPlayerLevel,
  getRequiredPlayerLevelForUpgrade,
} from '../config/upgrade.config.js';

export function createDefaultUnitUpgradeRecord() {
  return {
    hp: 0,
    attack: 0,
    fireRate: 0,
    speed: 0,
    defense: 0,
    spentCredits: 0,
    spentCrystals: 0,
  };
}

export function createDefaultUpgradeData() {
  return {
    upgradeVersion: UPGRADE_VERSION,
    units: {},
  };
}

function round3(n) {
  return Math.round(n * 1000) / 1000;
}

export class UnitUpgradeSystem {
  constructor({ storage, resourceSystem, hangarSystem, progressionSystem }) {
    this.storage = storage;
    this.resourceSystem = resourceSystem;
    this.hangarSystem = hangarSystem;
    this.progressionSystem = progressionSystem;
    this._inFlightTx = new Set();
  }

  getUnitUpgrades(unitId) {
    const data = this.storage.getUpgradeData();
    const raw = data.units?.[unitId];
    return {
      ...createDefaultUnitUpgradeRecord(),
      ...(raw || {}),
    };
  }

  getTotalUpgradeLevels(unitId) {
    const u = this.getUnitUpgrades(unitId);
    return u.hp + u.attack + u.fireRate + u.speed + u.defense;
  }

  getPlayerLevel() {
    if (!this.progressionSystem) return 1;
    return this.progressionSystem.getSnapshot().level || 1;
  }

  canUpgrade(unitId, attrId) {
    const attr = UPGRADE_ATTRIBUTE_MAP[attrId];
    if (!attr) {
      return { ok: false, reason: 'INVALID_ATTRIBUTE', message: 'Atribut tidak valid.' };
    }
    if (this.hangarSystem && !this.hangarSystem.isUnlocked(unitId)) {
      return {
        ok: false,
        reason: 'UNIT_LOCKED',
        message: 'Unit harus dibuka secara permanen di Campaign terlebih dahulu.',
      };
    }

    const rec = this.getUnitUpgrades(unitId);
    const currentLevel = Math.max(0, Math.min(MAX_UPGRADE_LEVEL, Math.floor(rec[attrId] || 0)));
    if (currentLevel >= MAX_UPGRADE_LEVEL) {
      return { ok: false, reason: 'MAX_LEVEL', message: 'Atribut sudah mencapai level maksimum (10).' };
    }

    const targetLevel = currentLevel + 1;
    const playerLevel = this.getPlayerLevel();
    const maxAllowed = getMaxUpgradeLevelForPlayerLevel(playerLevel);
    if (targetLevel > maxAllowed) {
      const reqPlayerLvl = getRequiredPlayerLevelForUpgrade(targetLevel);
      return {
        ok: false,
        reason: 'PLAYER_LEVEL_TOO_LOW',
        message: `Butuh Level Pilot ${reqPlayerLvl} untuk upgrade ke Lv ${targetLevel}.`,
        requiredPlayerLevel: reqPlayerLvl,
        maxAllowedLevel: maxAllowed,
      };
    }

    const cost = getUpgradeCost(targetLevel);
    const bal = this.resourceSystem.getBalance();
    if (bal.credits < cost.credits || bal.crystals < cost.crystals) {
      return {
        ok: false,
        reason: 'INSUFFICIENT_RESOURCES',
        message: `Resource tidak cukup (butuh ${cost.credits} Credits${cost.crystals > 0 ? ` & ${cost.crystals} Crystal` : ''}).`,
        cost,
        targetLevel,
      };
    }

    return {
      ok: true,
      reason: 'OK',
      message: 'Siap ditingkatkan.',
      cost,
      currentLevel,
      targetLevel,
      maxAllowedLevel: maxAllowed,
    };
  }

  upgradeUnit(unitId, attrId, txId = null) {
    const id = txId || `upgrade:${unitId}:${attrId}:${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    if (this._inFlightTx.has(id) || this.resourceSystem.hasProcessedTx(id)) {
      return { ok: false, duplicate: true, reason: 'DUPLICATE_TRANSACTION', message: 'Transaksi sudah diproses.' };
    }

    const check = this.canUpgrade(unitId, attrId);
    if (!check.ok) {
      return { ...check, duplicate: false };
    }

    this._inFlightTx.add(id);
    try {
      const spendRes = this.resourceSystem.spend({
        txId: id,
        credits: check.cost.credits,
        crystals: check.cost.crystals,
        reason: `Upgrade ${unitId} ${attrId} Lv ${check.targetLevel}`,
        meta: { unitId, attrId, targetLevel: check.targetLevel },
      });
      if (!spendRes.ok) {
        return { ok: false, duplicate: Boolean(spendRes.duplicate), reason: spendRes.reason, message: 'Gagal memotong resource.' };
      }

      const data = this.storage.getUpgradeData();
      if (!data.units) data.units = {};
      const rec = this.getUnitUpgrades(unitId);
      rec[attrId] = check.targetLevel;
      rec.spentCredits = (rec.spentCredits || 0) + check.cost.credits;
      rec.spentCrystals = (rec.spentCrystals || 0) + check.cost.crystals;
      data.units[unitId] = rec;
      this.storage.saveUpgradeData(data);

      return {
        ok: true,
        duplicate: false,
        txId: id,
        unitId,
        attrId,
        newLevel: check.targetLevel,
        cost: check.cost,
        balance: spendRes.balance,
      };
    } finally {
      this._inFlightTx.delete(id);
    }
  }

  getResetPreview(unitId) {
    const rec = this.getUnitUpgrades(unitId);
    const totalLevels = this.getTotalUpgradeLevels(unitId);
    const refundCredits = Math.floor((rec.spentCredits || 0) * RESET_REFUND_POLICY.creditsRefundRate);
    const refundCrystals = Math.floor((rec.spentCrystals || 0) * RESET_REFUND_POLICY.crystalsRefundRate);
    return {
      canReset: totalLevels > 0,
      totalLevels,
      spentCredits: rec.spentCredits || 0,
      spentCrystals: rec.spentCrystals || 0,
      refundCredits,
      refundCrystals,
    };
  }

  resetUnitUpgrades(unitId, txId = null) {
    const id = txId || `reset:${unitId}:${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    if (this._inFlightTx.has(id) || this.resourceSystem.hasProcessedTx(id)) {
      return { ok: false, duplicate: true, reason: 'DUPLICATE_TRANSACTION', message: 'Reset sudah diproses.' };
    }

    const preview = this.getResetPreview(unitId);
    if (!preview.canReset) {
      return { ok: false, duplicate: false, reason: 'NO_UPGRADES', message: 'Unit belum memiliki upgrade.' };
    }

    this._inFlightTx.add(id);
    try {
      // Zero out unit upgrades & spent history FIRST to prevent any duplicate refund exploit
      const data = this.storage.getUpgradeData();
      if (!data.units) data.units = {};
      data.units[unitId] = createDefaultUnitUpgradeRecord();
      this.storage.saveUpgradeData(data);

      const earnRes = this.resourceSystem.earn({
        txId: id,
        credits: preview.refundCredits,
        crystals: preview.refundCrystals,
        reason: `Reset Upgrade ${unitId} (Refund 75% Credits)`,
        recordHistory: true,
      });

      return {
        ok: true,
        duplicate: false,
        txId: id,
        unitId,
        refundCredits: preview.refundCredits,
        refundCrystals: preview.refundCrystals,
        balance: earnRes.balance,
      };
    } finally {
      this._inFlightTx.delete(id);
    }
  }

  _computeStatsForLevels(baseStats, levels) {
    const result = {};
    for (const attr of UPGRADE_ATTRIBUTES) {
      const baseVal = Number(baseStats?.[attr.statKey] ?? 1.0);
      const lvl = Math.max(0, Math.min(MAX_UPGRADE_LEVEL, Math.floor(levels?.[attr.id] || 0)));
      const bonus = lvl * attr.perLevel;
      const cap = FINAL_STAT_CAPS[attr.statKey] ?? 2.0;
      result[attr.statKey] = round3(Math.min(cap, baseVal * (1 + bonus)));
    }
    return result;
  }

  getUnitStatComparison(unitId) {
    const shipCfg = getShipConfig(unitId);
    const baseStats = shipCfg.stats || {};
    const rec = this.getUnitUpgrades(unitId);
    const current = this._computeStatsForLevels(baseStats, rec);
    const maxLevels = { hp: 10, attack: 10, fireRate: 10, speed: 10, defense: 10 };
    const max = this._computeStatsForLevels(baseStats, maxLevels);

    const nextByAttr = {};
    for (const attr of UPGRADE_ATTRIBUTES) {
      const nextLvl = Math.min(MAX_UPGRADE_LEVEL, (rec[attr.id] || 0) + 1);
      const nextStats = this._computeStatsForLevels(baseStats, { ...rec, [attr.id]: nextLvl });
      nextByAttr[attr.id] = nextStats[attr.statKey];
    }

    const base = {};
    for (const attr of UPGRADE_ATTRIBUTES) {
      base[attr.statKey] = round3(Number(baseStats[attr.statKey] ?? 1.0));
    }

    return {
      unitId,
      name: shipCfg.name,
      tier: shipCfg.tier,
      levels: rec,
      base,
      current,
      nextByAttr,
      max,
    };
  }

  getEffectiveShipConfig(baseShipCfg) {
    if (!baseShipCfg || !baseShipCfg.id) return baseShipCfg;
    const rec = this.getUnitUpgrades(baseShipCfg.id);
    const total = rec.hp + rec.attack + rec.fireRate + rec.speed + rec.defense;
    if (total <= 0) return baseShipCfg;

    const baseAttr = baseShipCfg.attributes || {};
    const baseStats = {
      hpMultiplier: baseAttr.maxHpMultiplier ?? baseShipCfg.stats?.hpMultiplier ?? 1.0,
      damageMultiplier: baseAttr.attackMultiplier ?? baseShipCfg.stats?.damageMultiplier ?? 1.0,
      fireRateMultiplier: baseAttr.fireRateMultiplier ?? baseShipCfg.stats?.fireRateMultiplier ?? 1.0,
      speedMultiplier: baseAttr.movementSpeedMultiplier ?? baseShipCfg.stats?.speedMultiplier ?? 1.0,
      defenseMultiplier: baseAttr.defenseMultiplier ?? baseShipCfg.stats?.defenseMultiplier ?? 1.0,
    };
    const upgraded = this._computeStatsForLevels(baseStats, rec);
    return {
      ...baseShipCfg,
      attributes: {
        ...baseAttr,
        maxHpMultiplier: upgraded.hpMultiplier,
        attackMultiplier: upgraded.damageMultiplier,
        fireRateMultiplier: upgraded.fireRateMultiplier,
        movementSpeedMultiplier: upgraded.speedMultiplier,
        defenseMultiplier: upgraded.defenseMultiplier,
      },
      stats: {
        ...(baseShipCfg.stats || {}),
        ...upgraded,
      },
      upgradeLevels: {
        hp: rec.hp,
        attack: rec.attack,
        fireRate: rec.fireRate,
        speed: rec.speed,
        defense: rec.defense,
      },
    };
  }
}
