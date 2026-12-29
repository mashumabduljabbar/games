import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { ResourceSystem } from '../src/systems/ResourceSystem.js';
import { MissionSystem } from '../src/systems/MissionSystem.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.5.0 reward claims: prevents duplicate claims and Export/Import re-claim exploit', () => {
  const storage = new StorageSystem(createMemoryStorage());
  const resSys = new ResourceSystem(storage);
  const ms = new MissionSystem({
    storage,
    resourceSystem: resSys,
    now: () => new Date(2026, 11, 29, 10, 0, 0),
  });

  ms.recordGameplayEvent({ enemiesDestroyed: 1000 });
  const c1 = ms.claimMission('weekly', 'w_galactic_hunter');
  assert.equal(c1.ok, true);
  const c2 = ms.claimMission('weekly', 'w_galactic_hunter');
  assert.equal(c2.ok, false);
  assert.equal(c2.duplicate, true);

  // Export & Import into fresh storage -> still cannot re-claim
  const exported = storage.exportJSON();
  const s2 = new StorageSystem(createMemoryStorage());
  assert.equal(s2.importJSON(exported), true);
  const ms2 = new MissionSystem({
    storage: s2,
    resourceSystem: new ResourceSystem(s2),
    now: () => new Date(2026, 11, 29, 10, 5, 0),
  });
  const c3 = ms2.claimMission('weekly', 'w_galactic_hunter');
  assert.equal(c3.ok, false);
  assert.equal(c3.duplicate, true);
});
