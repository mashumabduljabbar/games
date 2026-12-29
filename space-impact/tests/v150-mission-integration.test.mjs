import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { StorageSystem, STORAGE_KEY } from '../src/systems/StorageSystem.js';
import { ProgressionSystem } from '../src/systems/ProgressionSystem.js';
import { ResourceSystem } from '../src/systems/ResourceSystem.js';
import { MissionSystem } from '../src/systems/MissionSystem.js';

const ROOT = path.resolve(import.meta.dirname, '..');

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.5.0 integration: migrates v1.4.0 save non-destructively and verifies local mission SVG icons', () => {
  const v140Save = {
    schemaVersion: 4,
    settings: { playerName: 'NovaPrime' },
    progression: { totalXP: 2000, playerLevel: 6, rankId: 'rookie-pilot', migrationApplied: true },
    resources: { currentCredits: 1500, currentCrystals: 4, starterGrantApplied: true },
  };
  const storage = new StorageSystem(createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(v140Save) }));
  const prog = new ProgressionSystem(storage);
  const resSys = new ResourceSystem(storage);
  const ms = new MissionSystem({ storage, progressionSystem: prog, resourceSystem: resSys });

  assert.equal(prog.getSnapshot().totalXP, 2000);
  assert.equal(resSys.getBalance().credits, 1500);
  assert.equal(ms.getMissionCenterView().daily.missions.length, 5);
  assert.equal(ms.getMissionCenterView().challenges.missions.length, 3);

  const requiredIcons = ['daily', 'weekly', 'career', 'challenge', 'login', 'credits', 'crystal', 'completed'];
  for (const name of requiredIcons) {
    const p = path.join(ROOT, 'assets', 'missions', `${name}.svg`);
    assert.ok(fs.existsSync(p), `Missing mission SVG icon: ${name}.svg`);
  }
});
