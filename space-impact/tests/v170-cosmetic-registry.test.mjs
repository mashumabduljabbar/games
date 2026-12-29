import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_COSMETICS,
  SKIN_THEMES,
  ENGINE_TRAILS,
  PROJECTILE_COSMETICS,
  CHARACTER_AURAS,
  EXPLOSION_COSMETICS,
  PILOT_AVATARS,
  PROFILE_FRAMES,
  PLAYER_TITLES,
} from '../src/config/cosmetics.config.js';

test('v1.7.0 cosmetic registry: exact 77 catalog items with unique permanent IDs', () => {
  assert.equal(SKIN_THEMES.length, 10);
  assert.equal(ENGINE_TRAILS.length, 8);
  assert.equal(PROJECTILE_COSMETICS.length, 8);
  assert.equal(CHARACTER_AURAS.length, 8);
  assert.equal(EXPLOSION_COSMETICS.length, 6);
  assert.equal(PILOT_AVATARS.length, 12);
  assert.equal(PROFILE_FRAMES.length, 10);
  assert.equal(PLAYER_TITLES.length, 15);
  assert.equal(ALL_COSMETICS.length, 77);

  const ids = new Set(ALL_COSMETICS.map((c) => c.id));
  assert.equal(ids.size, 77);
});
