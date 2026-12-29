import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { ProgressionSystem } from '../src/systems/ProgressionSystem.js';
import { CosmeticSystem } from '../src/systems/CosmeticSystem.js';
import { MAX_LEVEL_TOTAL_XP } from '../src/config/progression.config.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.7.0 cosmetic unlock: default items owned and level/chapter requirements unlock retroactively', () => {
  const storage = new StorageSystem(createMemoryStorage());
  const prog = new ProgressionSystem(storage);
  const cos = new CosmeticSystem({ storage, progressionSystem: prog });

  assert.equal(cos.isOwned('skin_original'), true);
  assert.equal(cos.isOwned('skin_divine'), false);

  // Reach Level 100 -> Shadow, Golden, Divine skins unlock retroactively
  prog.awardXP({ rewardId: 'test:max', baseXP: MAX_LEVEL_TOTAL_XP, applyDifficultyMultiplier: false });
  const unlocked = cos.syncRetroactiveUnlocks();
  assert.ok(unlocked.includes('skin_shadow'));
  assert.ok(unlocked.includes('skin_golden'));
  assert.ok(unlocked.includes('skin_divine'));
  assert.equal(cos.isOwned('skin_divine'), true);

  // Calling sync again returns empty (no duplicate)
  assert.equal(cos.syncRetroactiveUnlocks().length, 0);
});
