import test from 'node:test';
import assert from 'node:assert/strict';
import { MODERN_LEVELS, getModernLevel } from '../src/levels/modern/modern.levels.js';
import { CLASSIC_LEVELS } from '../src/levels/classic/classic.levels.js';
import { ACHIEVEMENTS_CATALOG } from '../src/config/achievements.config.js';

test('v1.8.0 expansion campaign: 8 Classic + 20 Modern levels (28 total) and 45 achievements', () => {
  assert.equal(CLASSIC_LEVELS.length, 8);
  assert.equal(MODERN_LEVELS.length, 20);
  assert.equal(ACHIEVEMENTS_CATALOG.length, 45);

  const lv16 = getModernLevel(16);
  const lv20 = getModernLevel(20);
  assert.equal(lv16.location, 'The Fractured Nexus');
  assert.equal(lv16.minTravelDuration, 210);
  assert.equal(lv16.maxTravelDuration, 280);
  assert.equal(lv20.location, 'The Origin Beyond');
  assert.equal(lv20.minTravelDuration, 250);
  assert.equal(lv20.maxTravelDuration, 350);
  assert.equal(lv20.hasExpansionEnding, true);
});
