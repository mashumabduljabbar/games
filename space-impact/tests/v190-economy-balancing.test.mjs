import test from 'node:test';
import assert from 'node:assert/strict';
import { FINAL_STAT_CAPS, getUpgradeCost } from '../src/config/upgrade.config.js';
import { MAX_LEVEL_TOTAL_XP, xpRequiredForNextLevel } from '../src/config/progression.config.js';

test('v1.9.0 RC economy balancing: bounded stat caps, positive monotonic upgrade costs, and valid XP curve', () => {
  assert.ok(FINAL_STAT_CAPS.hpMultiplier <= 2.0);
  assert.ok(FINAL_STAT_CAPS.damageMultiplier <= 1.85);
  let prev = 0;
  for (let lvl = 1; lvl <= 10; lvl++) {
    const c = getUpgradeCost(lvl);
    assert.ok(c.credits > prev);
    prev = c.credits;
  }
  assert.ok(MAX_LEVEL_TOTAL_XP > 500000);
  assert.equal(xpRequiredForNextLevel(100), 0);
});
