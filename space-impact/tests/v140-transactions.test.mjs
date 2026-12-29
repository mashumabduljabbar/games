import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { HangarSystem } from '../src/systems/HangarSystem.js';
import { ProgressionSystem } from '../src/systems/ProgressionSystem.js';
import { ResourceSystem } from '../src/systems/ResourceSystem.js';
import { UnitUpgradeSystem } from '../src/systems/UnitUpgradeSystem.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.4.0 transactions: duplicate txId blocked, reset refunds 75% actual Credits & 0 Crystal without exploit', () => {
  const storage = new StorageSystem(createMemoryStorage());
  const hangarSystem = new HangarSystem(storage);
  const progressionSystem = new ProgressionSystem(storage);
  const resourceSystem = new ResourceSystem(storage);
  const upgradeSystem = new UnitUpgradeSystem({
    storage,
    resourceSystem,
    hangarSystem,
    progressionSystem,
  });

  resourceSystem.grantStarterBonus(); // 1000 Credits, 3 Crystals

  // Upgrade HP Lv 1 (250) and Lv 2 (500) = 750 spent
  const u1 = upgradeSystem.upgradeUnit('starfighter_default', 'hp', 'tx:u1');
  const u1Dup = upgradeSystem.upgradeUnit('starfighter_default', 'hp', 'tx:u1');
  assert.equal(u1.ok, true);
  assert.equal(u1Dup.ok, false);
  assert.equal(u1Dup.duplicate, true);

  const u2 = upgradeSystem.upgradeUnit('starfighter_default', 'hp', 'tx:u2');
  assert.equal(u2.ok, true);
  assert.equal(resourceSystem.getBalance().credits, 250);

  // Preview reset: 75% of 750 = 562 Credits, 0 Crystals
  const prev = upgradeSystem.getResetPreview('starfighter_default');
  assert.equal(prev.canReset, true);
  assert.equal(prev.refundCredits, 562);
  assert.equal(prev.refundCrystals, 0);

  const r1 = upgradeSystem.resetUnitUpgrades('starfighter_default', 'tx:reset1');
  assert.equal(r1.ok, true);
  assert.equal(r1.refundCredits, 562);
  assert.equal(resourceSystem.getBalance().credits, 250 + 562);

  // Second reset must fail (NO_UPGRADES) and NEVER duplicate credits
  const r2 = upgradeSystem.resetUnitUpgrades('starfighter_default', 'tx:reset2');
  assert.equal(r2.ok, false);
  assert.equal(r2.reason, 'NO_UPGRADES');
  assert.equal(resourceSystem.getBalance().credits, 250 + 562);
});
