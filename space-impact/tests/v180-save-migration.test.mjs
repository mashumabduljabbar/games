import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem, STORAGE_KEY } from '../src/systems/StorageSystem.js';
import { HangarSystem } from '../src/systems/HangarSystem.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.8.0 save migration: preserves v1.7.0 save and unlocks Chapter VI units when Lv 16-20 completed', () => {
  const v170Save = {
    schemaVersion: 4,
    settings: { playerName: 'EternalPilot' },
    campaign: {
      modern: {
        unlockedLevel: 16,
        completedLevels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
      },
    },
  };
  const storage = new StorageSystem(createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(v170Save) }));
  const hangar = new HangarSystem(storage);
  hangar.syncRetroactiveUnlocks();
  assert.equal(hangar.isUnlocked('nexus-phantom'), true);
  assert.equal(hangar.isUnlocked('eternal-ascendant'), false);
});
