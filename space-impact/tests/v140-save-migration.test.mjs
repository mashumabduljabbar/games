import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem, STORAGE_KEY } from '../src/systems/StorageSystem.js';
import { ProgressionSystem } from '../src/systems/ProgressionSystem.js';
import { ResourceSystem } from '../src/systems/ResourceSystem.js';
import { HangarSystem } from '../src/systems/HangarSystem.js';
import { UnitUpgradeSystem } from '../src/systems/UnitUpgradeSystem.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.4.0 migration: v1.3.0 save preserves XP/Rank/Campaign, grants Starter Grant once, and round-trips Export/Import', () => {
  const v130Save = {
    schemaVersion: 4,
    settings: { playerName: 'StarLord', selectedUnitId: 'starfighter_default' },
    progression: {
      progressionVersion: 1,
      totalXP: 4500,
      lifetimeXPEarned: 4500,
      playerLevel: 10,
      rankId: 'junior-pilot',
      unlockedRankBadges: ['cadet', 'rookie-pilot', 'junior-pilot'],
      processedRewardIds: ['migration:legacy_v130'],
      xpHistory: [],
      migrationApplied: true,
    },
    campaign: {
      modern: { unlockedLevel: 5, completedLevels: [1, 2, 3, 4] },
    },
  };

  const storage = new StorageSystem(createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(v130Save) }));
  const prog = new ProgressionSystem(storage);
  const resSys = new ResourceSystem(storage);
  const hangar = new HangarSystem(storage);
  const upg = new UnitUpgradeSystem({ storage, resourceSystem: resSys, hangarSystem: hangar, progressionSystem: prog });

  // Starter grant applies once
  const g1 = resSys.grantStarterBonus();
  assert.equal(g1.granted, true);
  assert.equal(resSys.getBalance().credits, 1000);
  assert.equal(resSys.getBalance().crystals, 3);

  // Progression preserved
  assert.equal(prog.getSnapshot().totalXP, 4500);
  assert.equal(prog.getSnapshot().level, 10);

  // Perform 1 upgrade and test Export/Import round-trip
  assert.equal(upg.upgradeUnit('starfighter_default', 'attack').ok, true);
  const exported = storage.exportJSON();

  const storage2 = new StorageSystem(createMemoryStorage());
  assert.equal(storage2.importJSON(exported), true);
  const resSys2 = new ResourceSystem(storage2);
  const upg2 = new UnitUpgradeSystem({
    storage: storage2,
    resourceSystem: resSys2,
    hangarSystem: new HangarSystem(storage2),
    progressionSystem: new ProgressionSystem(storage2),
  });

  assert.equal(resSys2.getBalance().credits, 750);
  assert.equal(upg2.getUnitUpgrades('starfighter_default').attack, 1);
  // Starter grant does NOT re-trigger after import
  assert.equal(resSys2.grantStarterBonus().granted, false);
});
