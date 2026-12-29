import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { ResourceSystem } from '../src/systems/ResourceSystem.js';
import { MissionSystem } from '../src/systems/MissionSystem.js';
import { CAREER_MISSIONS } from '../src/config/missions.config.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.5.0 career missions: 30 permanent missions reflect historical stats and never expire', () => {
  assert.equal(CAREER_MISSIONS.length, 30);
  const storage = new StorageSystem(createMemoryStorage());
  // Simulate historical stats from previous versions
  storage.data.stats.enemiesDestroyed = 3000;
  storage.data.stats.highestSurvivalWave = 12;
  storage.save();

  const resSys = new ResourceSystem(storage);
  const ms = new MissionSystem({ storage, resourceSystem: resSys });
  const career = ms.getMissionCenterView().career.missions;

  const killsMission = career.find((m) => m.id === 'c_combat_kills');
  const surv10 = career.find((m) => m.id === 'c_surv_10');
  assert.equal(killsMission.status, 'completed');
  assert.equal(surv10.status, 'completed');

  const c1 = ms.claimMission('career', 'c_combat_kills');
  assert.equal(c1.ok, true);
  const c2 = ms.claimMission('career', 'c_combat_kills');
  assert.equal(c2.ok, false);
  assert.equal(c2.duplicate, true);
});
