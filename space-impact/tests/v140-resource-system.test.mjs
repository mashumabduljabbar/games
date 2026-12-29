import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { ResourceSystem } from '../src/systems/ResourceSystem.js';
import {
  STARTER_GRANT,
  getEnemyCreditsReward,
  getBossCreditsReward,
  getSurvivalResourceReward,
} from '../src/config/upgrade.config.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.4.0 resource system: starter grant applies once, prevents negative balance and duplicate txId', () => {
  const storage = new StorageSystem(createMemoryStorage());
  const resSys = new ResourceSystem(storage);

  const g1 = resSys.grantStarterBonus();
  assert.equal(g1.granted, true);
  assert.equal(g1.balance.credits, STARTER_GRANT.credits);
  assert.equal(g1.balance.crystals, STARTER_GRANT.crystals);

  // Second call must NOT grant again
  const g2 = resSys.grantStarterBonus();
  assert.equal(g2.granted, false);
  assert.equal(g2.alreadyApplied, true);
  assert.equal(g2.balance.credits, 1000);

  // Earn with duplicate txId protection
  const e1 = resSys.earn({ txId: 'run1:boss:1', credits: 150, crystals: 1, reason: 'boss' });
  const e2 = resSys.earn({ txId: 'run1:boss:1', credits: 150, crystals: 1, reason: 'boss' });
  assert.equal(e1.ok, true);
  assert.equal(e2.ok, false);
  assert.equal(e2.duplicate, true);
  assert.equal(resSys.getBalance().credits, 1150);
  assert.equal(resSys.getBalance().crystals, 4);

  // Spend more than balance fails safely without mutating balance
  const failSpend = resSys.spend({ txId: 'spend:too_much', credits: 5000, crystals: 0 });
  assert.equal(failSpend.ok, false);
  assert.equal(failSpend.reason, 'INSUFFICIENT_RESOURCES');
  assert.equal(resSys.getBalance().credits, 1150);

  // Reward registry spot checks
  assert.equal(getEnemyCreditsReward({ type: 'scout', maxHp: 10 }), 2);
  assert.equal(getEnemyCreditsReward({ type: 'elite', isElite: true, maxHp: 100 }), 15);
  assert.equal(getBossCreditsReward('classic', 1), 75);
  assert.equal(getBossCreditsReward('modern', 15), 250);
  assert.deepEqual(getSurvivalResourceReward(10), { credits: 400, crystals: 2 });
});
