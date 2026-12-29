import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { ResourceSystem } from '../src/systems/ResourceSystem.js';
import { ProgressionSystem } from '../src/systems/ProgressionSystem.js';
import { MissionSystem } from '../src/systems/MissionSystem.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.5.0 login rewards: 7-day cycle, 1 claim per day, skipped day continues without reset, wraps after day 7', () => {
  let current = new Date(2026, 11, 20, 9, 0, 0);
  const storage = new StorageSystem(createMemoryStorage());
  const resSys = new ResourceSystem(storage);
  const prog = new ProgressionSystem(storage);
  const ms = new MissionSystem({ storage, resourceSystem: resSys, progressionSystem: prog, now: () => current });

  // Day 1: 250 Credits
  const d1 = ms.claimDailyLogin();
  assert.equal(d1.ok, true);
  assert.equal(d1.reward.day, 1);
  assert.equal(resSys.getBalance().credits, 250);

  // Same day repeat blocked
  assert.equal(ms.claimDailyLogin().ok, false);

  // Skip 2 days -> still continues to Day 2 (150 XP), does NOT reset
  current = new Date(2026, 11, 23, 9, 0, 0);
  const d2 = ms.claimDailyLogin();
  assert.equal(d2.ok, true);
  assert.equal(d2.reward.day, 2);
  assert.equal(prog.getSnapshot().totalXP, 150);

  // Claim Days 3..7
  for (let i = 3; i <= 7; i++) {
    current = new Date(2026, 11, 21 + i, 9, 0, 0);
    const r = ms.claimDailyLogin();
    assert.equal(r.ok, true);
    assert.equal(r.reward.day, i);
  }
  assert.equal(resSys.getBalance().crystals, 7); // Day 4 (+2) + Day 7 (+5)

  // Next day wraps cleanly to Day 1
  current = new Date(2026, 11, 29, 9, 0, 0);
  const wrap = ms.claimDailyLogin();
  assert.equal(wrap.ok, true);
  assert.equal(wrap.reward.day, 1);
});
