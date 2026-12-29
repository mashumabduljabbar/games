import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { HangarSystem } from '../src/systems/HangarSystem.js';
import { ProgressionSystem } from '../src/systems/ProgressionSystem.js';
import { ResourceSystem } from '../src/systems/ResourceSystem.js';
import { UnitUpgradeSystem } from '../src/systems/UnitUpgradeSystem.js';
import { MAX_LEVEL_TOTAL_XP } from '../src/config/progression.config.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.4.0 unit upgrade: enforces Campaign unlock, player level cap, resource balance, and max level 10', () => {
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

  // Locked unit cannot be upgraded
  const lockedCheck = upgradeSystem.canUpgrade('god-emperor-doom', 'hp');
  assert.equal(lockedCheck.ok, false);
  assert.equal(lockedCheck.reason, 'UNIT_LOCKED');

  // Give plenty of resources, test Player Level 1 cap (max upgrade 3)
  resourceSystem.earn({ txId: 'test:rich', credits: 100000, crystals: 50 });
  assert.equal(upgradeSystem.upgradeUnit('starfighter_default', 'hp').ok, true); // Lv 1
  assert.equal(upgradeSystem.upgradeUnit('starfighter_default', 'hp').ok, true); // Lv 2
  assert.equal(upgradeSystem.upgradeUnit('starfighter_default', 'hp').ok, true); // Lv 3

  // Lv 4 must be blocked at Player Level 1
  const lvl4Blocked = upgradeSystem.canUpgrade('starfighter_default', 'hp');
  assert.equal(lvl4Blocked.ok, false);
  assert.equal(lvl4Blocked.reason, 'PLAYER_LEVEL_TOO_LOW');
  assert.equal(lvl4Blocked.requiredPlayerLevel, 10);

  // Raise Player Level to 100 -> can upgrade all the way to Lv 10, then blocked at MAX_LEVEL
  progressionSystem.awardXP({ rewardId: 'test:max_pilot', baseXP: MAX_LEVEL_TOTAL_XP, applyDifficultyMultiplier: false });
  for (let i = 4; i <= 10; i++) {
    const res = upgradeSystem.upgradeUnit('starfighter_default', 'hp');
    assert.equal(res.ok, true, `Expected upgrade to Lv ${i} to succeed`);
    assert.equal(res.newLevel, i);
  }

  const maxCheck = upgradeSystem.canUpgrade('starfighter_default', 'hp');
  assert.equal(maxCheck.ok, false);
  assert.equal(maxCheck.reason, 'MAX_LEVEL');
});
