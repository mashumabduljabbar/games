import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { ResourceSystem } from '../src/systems/ResourceSystem.js';
import { CosmeticSystem } from '../src/systems/CosmeticSystem.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.7.0 cosmetic shop: purchases deduct currency once and block duplicate or insufficient buys', () => {
  const storage = new StorageSystem(createMemoryStorage());
  const resSys = new ResourceSystem(storage);
  const cos = new CosmeticSystem({ storage, resourceSystem: resSys });

  // Insufficient balance
  const fail = cos.purchaseCosmetic('trail_ion'); // 600 Credits
  assert.equal(fail.ok, false);
  assert.equal(fail.reason, 'INSUFFICIENT_RESOURCES');

  resSys.grantStarterBonus(); // 1000 Credits, 3 Crystals
  const ok = cos.purchaseCosmetic('trail_ion');
  assert.equal(ok.ok, true);
  assert.equal(resSys.getBalance().credits, 400);
  assert.equal(cos.isOwned('trail_ion'), true);

  // Duplicate purchase blocked
  const dup = cos.purchaseCosmetic('trail_ion');
  assert.equal(dup.ok, false);
  assert.equal(dup.duplicate, true);
  assert.equal(resSys.getBalance().credits, 400);
});
