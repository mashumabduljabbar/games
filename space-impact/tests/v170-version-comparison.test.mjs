import test from 'node:test';
import assert from 'node:assert/strict';
import { compareSemver, parseSemver } from '../src/systems/UpdateSystem.js';

test('v1.7.0 version comparison: handles semantic versions properly including 1.10.0 > 1.9.0', () => {
  assert.equal(compareSemver('1.10.0', '1.9.0'), 1);
  assert.equal(compareSemver('1.9.0', '1.10.0'), -1);
  assert.equal(compareSemver('1.7.0', '1.7.0'), 0);
  assert.equal(compareSemver('v1.7.0', '1.6.9'), 1);
  assert.equal(compareSemver('2.0.0', '1.99.99'), 1);
  assert.equal(compareSemver('1.7.0-beta.1', '1.7.0'), -1);
  assert.equal(parseSemver('not-a-version'), null);
  assert.equal(compareSemver('invalid', '1.7.0'), null);
});
