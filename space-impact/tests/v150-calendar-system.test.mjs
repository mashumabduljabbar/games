import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getLocalDayPeriodId,
  getLocalWeekPeriodId,
  seededPick,
  detectClockRollback,
} from '../src/systems/CalendarSystem.js';

test('v1.5.0 calendar system: day/week/year boundaries, seeded determinism, and clock rollback detection', () => {
  assert.equal(getLocalDayPeriodId(new Date(2026, 11, 31, 23, 59, 0)), '2026-12-31');
  assert.equal(getLocalDayPeriodId(new Date(2027, 0, 1, 0, 1, 0)), '2027-01-01');

  // Sunday Dec 27 2026 vs Monday Dec 28 2026 must be different weeks
  const sunWeek = getLocalWeekPeriodId(new Date(2026, 11, 27, 23, 59, 0));
  const monWeek = getLocalWeekPeriodId(new Date(2026, 11, 28, 0, 0, 0));
  assert.notEqual(sunWeek, monWeek);

  const pool = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  assert.deepEqual(seededPick(pool, 4, 'daily:2026-12-29'), seededPick(pool, 4, 'daily:2026-12-29'));

  const t1 = new Date(2026, 11, 29, 12, 0, 0).getTime();
  const tBack = new Date(2026, 11, 28, 12, 0, 0).getTime();
  const tForward = new Date(2026, 11, 30, 12, 0, 0).getTime();
  assert.equal(detectClockRollback(tBack, t1), true);
  assert.equal(detectClockRollback(tForward, t1), false);
});
