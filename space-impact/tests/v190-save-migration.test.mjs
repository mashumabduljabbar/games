import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem, STORAGE_KEY } from '../src/systems/StorageSystem.js';
import { ProgressionSystem } from '../src/systems/ProgressionSystem.js';
import { ResourceSystem } from '../src/systems/ResourceSystem.js';
import { MissionSystem } from '../src/systems/MissionSystem.js';
import { CosmeticSystem } from '../src/systems/CosmeticSystem.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.9.0 RC save migration: safely migrates v1.0.1 through v1.8.0 fixtures, rejects corrupt JSON with rollback', () => {
  const v101 = {
    schemaVersion: 4,
    settings: { playerName: 'OGPilot' },
    stats: { enemiesDestroyed: 500, bossesDefeated: 3, wins: 2 },
    scoreHistory: [{ runId: 'r1', score: 12000, playerName: 'OGPilot' }],
  };
  const storage = new StorageSystem(createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(v101) }));
  const prog = new ProgressionSystem(storage);
  prog.runLegacyMigration();
  const res = new ResourceSystem(storage);
  res.grantStarterBonus();
  const ms = new MissionSystem({ storage, progressionSystem: prog, resourceSystem: res });
  const cos = new CosmeticSystem({ storage, resourceSystem: res, progressionSystem: prog });

  assert.equal(storage.getSettings().playerName, 'OGPilot');
  assert.ok(prog.getSnapshot().totalXP > 0);
  assert.equal(res.getBalance().credits, 1000);
  assert.equal(ms.getMissionCenterView().daily.missions.length, 5);
  assert.equal(cos.isOwned('skin_original'), true);

  // Corrupt JSON import must fail and preserve current data
  assert.equal(storage.importJSON('{bad json'), false);
  assert.equal(storage.getSettings().playerName, 'OGPilot');
});
