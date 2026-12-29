import {
  RESOURCE_VERSION,
  MAX_SAFE_RESOURCE,
  MAX_TRANSACTION_HISTORY,
  STARTER_GRANT,
} from '../config/upgrade.config.js';

const MAX_PROCESSED_TX_IDS = 500;

export function createDefaultResourceData() {
  return {
    transactionVersion: RESOURCE_VERSION,
    currentCredits: 0,
    currentCrystals: 0,
    lifetimeCreditsEarned: 0,
    lifetimeCrystalsEarned: 0,
    lifetimeCreditsSpent: 0,
    lifetimeCrystalsSpent: 0,
    starterGrantApplied: false,
    processedTxIds: [],
    transactions: [],
  };
}

function clampNonNegInt(val) {
  const n = Math.floor(Number(val) || 0);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(MAX_SAFE_RESOURCE, n);
}

export class ResourceSystem {
  constructor(storageSystem) {
    this.storage = storageSystem;
    this._sanitize();
  }

  _sanitize() {
    if (!this.storage) return;
    const d = this.storage.getResourceData();
    d.currentCredits = clampNonNegInt(d.currentCredits);
    d.currentCrystals = clampNonNegInt(d.currentCrystals);
    d.lifetimeCreditsEarned = clampNonNegInt(d.lifetimeCreditsEarned);
    d.lifetimeCrystalsEarned = clampNonNegInt(d.lifetimeCrystalsEarned);
    d.lifetimeCreditsSpent = clampNonNegInt(d.lifetimeCreditsSpent);
    d.lifetimeCrystalsSpent = clampNonNegInt(d.lifetimeCrystalsSpent);
    if (!Array.isArray(d.processedTxIds)) d.processedTxIds = [];
    if (!Array.isArray(d.transactions)) d.transactions = [];
  }

  getBalance() {
    const d = this.storage.getResourceData();
    return {
      credits: clampNonNegInt(d.currentCredits),
      crystals: clampNonNegInt(d.currentCrystals),
      lifetimeCreditsEarned: clampNonNegInt(d.lifetimeCreditsEarned),
      lifetimeCrystalsEarned: clampNonNegInt(d.lifetimeCrystalsEarned),
      lifetimeCreditsSpent: clampNonNegInt(d.lifetimeCreditsSpent),
      lifetimeCrystalsSpent: clampNonNegInt(d.lifetimeCrystalsSpent),
      starterGrantApplied: Boolean(d.starterGrantApplied),
      transactionVersion: d.transactionVersion || RESOURCE_VERSION,
    };
  }

  getTransactions() {
    const d = this.storage.getResourceData();
    return [...(d.transactions || [])];
  }

  hasProcessedTx(txId) {
    if (!txId) return false;
    const d = this.storage.getResourceData();
    return Array.isArray(d.processedTxIds) && d.processedTxIds.includes(txId);
  }

  _recordTxId(d, txId) {
    if (!txId) return;
    if (!Array.isArray(d.processedTxIds)) d.processedTxIds = [];
    if (!d.processedTxIds.includes(txId)) {
      d.processedTxIds.push(txId);
    }
    if (d.processedTxIds.length > MAX_PROCESSED_TX_IDS) {
      const permanent = d.processedTxIds.filter(
        (id) => id.startsWith('starter:') || id.startsWith('ach:') || id.startsWith('upgrade:') || id.startsWith('reset:')
      );
      const transient = d.processedTxIds.filter(
        (id) => !id.startsWith('starter:') && !id.startsWith('ach:') && !id.startsWith('upgrade:') && !id.startsWith('reset:')
      );
      const keepTransient = Math.max(50, MAX_PROCESSED_TX_IDS - permanent.length);
      d.processedTxIds = [...permanent, ...transient.slice(-keepTransient)];
    }
  }

  _appendTransaction(d, entry) {
    if (!Array.isArray(d.transactions)) d.transactions = [];
    d.transactions.unshift({
      ...entry,
      timestamp: entry.timestamp || new Date().toISOString(),
    });
    if (d.transactions.length > MAX_TRANSACTION_HISTORY) {
      d.transactions = d.transactions.slice(0, MAX_TRANSACTION_HISTORY);
    }
  }

  grantStarterBonus() {
    const d = this.storage.getResourceData();
    if (d.starterGrantApplied || this.hasProcessedTx('starter:v140')) {
      return { granted: false, alreadyApplied: true, balance: this.getBalance() };
    }
    d.starterGrantApplied = true;
    this.storage.saveResourceData(d);
    const res = this.earn({
      txId: 'starter:v140',
      credits: STARTER_GRANT.credits,
      crystals: STARTER_GRANT.crystals,
      reason: 'Starter Grant v1.4.0',
      recordHistory: true,
    });
    return { granted: res.ok, alreadyApplied: false, balance: this.getBalance() };
  }

  earn({ txId = null, credits = 0, crystals = 0, reason = 'reward', recordHistory = false } = {}) {
    const d = this.storage.getResourceData();
    if (txId && this.hasProcessedTx(txId)) {
      return { ok: false, duplicate: true, creditsAdded: 0, crystalsAdded: 0, balance: this.getBalance() };
    }

    const addCredits = clampNonNegInt(credits);
    const addCrystals = clampNonNegInt(crystals);

    d.currentCredits = clampNonNegInt(d.currentCredits + addCredits);
    d.currentCrystals = clampNonNegInt(d.currentCrystals + addCrystals);
    d.lifetimeCreditsEarned = clampNonNegInt(d.lifetimeCreditsEarned + addCredits);
    d.lifetimeCrystalsEarned = clampNonNegInt(d.lifetimeCrystalsEarned + addCrystals);

    if (txId) this._recordTxId(d, txId);
    if (recordHistory && (addCredits > 0 || addCrystals > 0)) {
      this._appendTransaction(d, {
        txId: txId || `earn_${Date.now().toString(36)}`,
        type: 'earn',
        credits: addCredits,
        crystals: addCrystals,
        reason,
      });
    }

    this.storage.saveResourceData(d);
    return {
      ok: true,
      duplicate: false,
      creditsAdded: addCredits,
      crystalsAdded: addCrystals,
      balance: this.getBalance(),
    };
  }

  spend({ txId = null, credits = 0, crystals = 0, reason = 'upgrade', meta = null } = {}) {
    const d = this.storage.getResourceData();
    if (txId && this.hasProcessedTx(txId)) {
      return { ok: false, duplicate: true, reason: 'DUPLICATE_TRANSACTION', balance: this.getBalance() };
    }

    const costCredits = clampNonNegInt(credits);
    const costCrystals = clampNonNegInt(crystals);

    if (d.currentCredits < costCredits || d.currentCrystals < costCrystals) {
      return { ok: false, duplicate: false, reason: 'INSUFFICIENT_RESOURCES', balance: this.getBalance() };
    }

    d.currentCredits = clampNonNegInt(d.currentCredits - costCredits);
    d.currentCrystals = clampNonNegInt(d.currentCrystals - costCrystals);
    d.lifetimeCreditsSpent = clampNonNegInt(d.lifetimeCreditsSpent + costCredits);
    d.lifetimeCrystalsSpent = clampNonNegInt(d.lifetimeCrystalsSpent + costCrystals);

    if (txId) this._recordTxId(d, txId);
    this._appendTransaction(d, {
      txId: txId || `spend_${Date.now().toString(36)}`,
      type: 'spend',
      credits: -costCredits,
      crystals: -costCrystals,
      reason,
      meta,
    });

    this.storage.saveResourceData(d);
    return {
      ok: true,
      duplicate: false,
      creditsSpent: costCredits,
      crystalsSpent: costCrystals,
      balance: this.getBalance(),
    };
  }
}
