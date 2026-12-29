import test from 'node:test';
import assert from 'node:assert/strict';
import {
  XP_REWARDS,
  getEnemyXpReward,
  getBossXpReward,
  getSurvivalWaveXpReward,
  getAchievementXpReward,
  getDifficultyXpMultiplier,
} from '../src/config/progression.config.js';
import { ProgressionSystem } from '../src/systems/ProgressionSystem.js';
import { StorageSystem } from '../src/systems/StorageSystem.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.3.0 XP rewards: enemy, boss, survival wave, achievement, and difficulty multipliers', () => {
  assert.equal(getEnemyXpReward({ type: 'scout', maxHp: 10 }), 5);
  assert.equal(getEnemyXpReward({ type: 'striker', maxHp: 30 }), 10);
  assert.equal(getEnemyXpReward({ type: 'heavy', maxHp: 60 }), 20);
  assert.equal(getEnemyXpReward({ type: 'elite', isElite: true, maxHp: 100 }), 35);

  assert.equal(getBossXpReward('classic', 1), 100);
  assert.equal(getBossXpReward('modern', 1), 150);
  assert.equal(getBossXpReward('modern', 15), 400);

  assert.equal(getSurvivalWaveXpReward(1), 25);
  assert.ok(getSurvivalWaveXpReward(20) <= XP_REWARDS.survival.waveCap);
  assert.ok(getAchievementXpReward({ category: 'mastery' }) >= 50);

  assert.equal(getDifficultyXpMultiplier('easy'), 1.0);
  assert.equal(getDifficultyXpMultiplier('normal'), 1.25);
  assert.equal(getDifficultyXpMultiplier('hard'), 1.5);
});

test('v1.3.0 XP rewards: anti-duplicate rewardId and session history runId protection', () => {
  const storage = new StorageSystem(createMemoryStorage());
  const prog = new ProgressionSystem(storage);

  const first = prog.awardXP({
    rewardId: 'run_abc:boss:modern_01:1',
    baseXP: 150,
    difficulty: 'hard',
    applyDifficultyMultiplier: true,
  });
  assert.equal(first.awarded, true);
  assert.equal(first.duplicate, false);
  assert.equal(first.xpAdded, 225); // 150 * 1.5 applied once

  // Duplicate callback must NOT award XP again
  const dup = prog.awardXP({
    rewardId: 'run_abc:boss:modern_01:1',
    baseXP: 150,
    difficulty: 'hard',
    applyDifficultyMultiplier: true,
  });
  assert.equal(dup.awarded, false);
  assert.equal(dup.duplicate, true);
  assert.equal(dup.xpAdded, 0);
  assert.equal(prog.getSnapshot().totalXP, 225);

  // Session history anti-duplicate by runId
  const h1 = prog.recordSessionSummary({
    runId: 'run_abc',
    visualMode: 'modern',
    gameMode: 'campaign',
    difficulty: 'hard',
    xpEarned: 225,
    levelBefore: 1,
    levelAfter: 1,
  });
  const h2 = prog.recordSessionSummary({
    runId: 'run_abc',
    visualMode: 'modern',
    gameMode: 'campaign',
    difficulty: 'hard',
    xpEarned: 225,
    levelBefore: 1,
    levelAfter: 1,
  });
  assert.equal(h1.recorded, true);
  assert.equal(h2.recorded, false);
  assert.equal(h2.duplicate, true);
  assert.equal(prog.getSnapshot().xpHistory.length, 1);
});
