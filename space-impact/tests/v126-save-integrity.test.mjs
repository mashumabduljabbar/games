import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { StorageSystem } from '../src/systems/StorageSystem.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.2.6 save integrity: Fresh install, export/import round-trip, corrupted JSON recovery, and SW namespace isolation', () => {
  const mem = createMemoryStorage();
  const s1 = new StorageSystem(mem);
  s1.updateSettings({ playerName: 'Pilot126', graphicsQuality: 'auto' });
  s1.saveScoreEntry({
    runId: 'run_v126_01',
    playerName: 'Pilot126',
    score: 42000,
    visualMode: 'modern',
    gameType: 'campaign',
    difficulty: 'normal',
    reached: 5,
    completed: true,
  });

  const exported = s1.exportJSON();
  const s2 = new StorageSystem(createMemoryStorage());
  assert.equal(s2.importJSON(exported), true);
  assert.equal(s2.getSettings().playerName, 'Pilot126');
  assert.equal(s2.getScoreHistory().total, 1);

  // Corrupted JSON import is rejected and does NOT wipe existing data
  assert.equal(s2.importJSON('{bad json!!!'), false);
  assert.equal(s2.getSettings().playerName, 'Pilot126');
  assert.equal(s2.getScoreHistory().total, 1);

  // Service worker uses isolated space-impact cache prefix
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.ok(sw.includes("CACHE_PREFIX = 'space-impact-cache-'"));
});
