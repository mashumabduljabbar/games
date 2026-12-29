import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MIN_PLAYER_LEVEL,
  MAX_PLAYER_LEVEL,
  LEVEL_CUMULATIVE_XP,
  MAX_LEVEL_TOTAL_XP,
  xpRequiredForNextLevel,
} from '../src/config/progression.config.js';
import { ProgressionSystem, calculateLevelFromXP } from '../src/systems/ProgressionSystem.js';
import { StorageSystem } from '../src/systems/StorageSystem.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.3.0 progression: XP curve rounds to nearest 50 and spans Level 1 to 100', () => {
  assert.equal(xpRequiredForNextLevel(1), Math.round((250 + 22 * 1 + 2.4 * 1) / 50) * 50);
  assert.equal(xpRequiredForNextLevel(10), Math.round((250 + 22 * 10 + 2.4 * 100) / 50) * 50);
  assert.equal(xpRequiredForNextLevel(50), Math.round((250 + 22 * 50 + 2.4 * 2500) / 50) * 50);
  assert.equal(xpRequiredForNextLevel(100), 0);

  for (let lvl = MIN_PLAYER_LEVEL; lvl < MAX_PLAYER_LEVEL; lvl++) {
    const req = xpRequiredForNextLevel(lvl);
    assert.equal(req % 50, 0, `Level ${lvl} XP must be multiple of 50`);
    assert.ok(LEVEL_CUMULATIVE_XP[lvl + 1] > LEVEL_CUMULATIVE_XP[lvl]);
  }
  assert.equal(calculateLevelFromXP(0).level, 1);
  assert.equal(calculateLevelFromXP(MAX_LEVEL_TOTAL_XP).level, 100);
  assert.equal(calculateLevelFromXP(MAX_LEVEL_TOTAL_XP).isMaxLevel, true);
});

test('v1.3.0 progression: multi-level jump and MAX LEVEL 100 cap without repeat level-up', () => {
  const storage = new StorageSystem(createMemoryStorage());
  const prog = new ProgressionSystem(storage);

  const jump = prog.awardXP({
    rewardId: 'test:jump1',
    baseXP: 3000,
    applyDifficultyMultiplier: false,
  });
  assert.equal(jump.leveledUp, true);
  assert.equal(jump.previousLevel, 1);
  assert.ok(jump.newLevel >= 5, `Expected multi-level jump >= 5, got ${jump.newLevel}`);
  assert.equal(jump.promoted, true);

  // Jump straight past MAX LEVEL 100
  const maxRes = prog.awardXP({
    rewardId: 'test:max100',
    baseXP: MAX_LEVEL_TOTAL_XP + 50000,
    applyDifficultyMultiplier: false,
  });
  assert.equal(maxRes.newLevel, 100);
  assert.equal(maxRes.isMaxLevel, true);

  // Award more XP at Level 100: lifetime XP increases, level stays 100, leveledUp is false
  const afterMax = prog.awardXP({
    rewardId: 'test:after_max',
    baseXP: 1000,
    applyDifficultyMultiplier: false,
  });
  assert.equal(afterMax.newLevel, 100);
  assert.equal(afterMax.leveledUp, false);
  assert.equal(afterMax.promoted, false);
  assert.ok(afterMax.snapshot.lifetimeXPEarned >= MAX_LEVEL_TOTAL_XP + 51000);
});
