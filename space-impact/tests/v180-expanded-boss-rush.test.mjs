import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSS_RUSH_UNLOCK_MAP, EXPANDED_BOSS_RUSH_UNLOCK_MAP } from '../src/config/boss-rush.config.js';

test('v1.8.0 expanded boss rush: preserves 15-boss Original map and adds 20-boss Expanded map', () => {
  assert.ok(BOSS_RUSH_UNLOCK_MAP[14].includes('god-emperor-doom'));
  assert.equal(BOSS_RUSH_UNLOCK_MAP[16], undefined);

  assert.deepEqual(EXPANDED_BOSS_RUSH_UNLOCK_MAP[15], ['nexus-phantom']);
  assert.deepEqual(EXPANDED_BOSS_RUSH_UNLOCK_MAP[16], ['omega-dreadnought']);
  assert.deepEqual(EXPANDED_BOSS_RUSH_UNLOCK_MAP[17], ['eternity-interceptor']);
  assert.deepEqual(EXPANDED_BOSS_RUSH_UNLOCK_MAP[18], ['void-guardian']);
  assert.deepEqual(EXPANDED_BOSS_RUSH_UNLOCK_MAP[19], ['eternal-ascendant']);
});
