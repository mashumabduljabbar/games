import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASSIC_LEVELS } from '../src/levels/classic/classic.levels.js';
import { MODERN_LEVELS } from '../src/levels/modern/modern.levels.js';
import { SHIPS_CONFIG, CHARACTERS_CONFIG, PLAYABLE_UNITS_CONFIG } from '../src/config/ships.config.js';
import { ACHIEVEMENTS_CATALOG } from '../src/config/achievements.config.js';
import { RANKS_CATALOG, MAX_PLAYER_LEVEL } from '../src/config/progression.config.js';
import { UPGRADE_ATTRIBUTES } from '../src/config/upgrade.config.js';
import { ALL_COSMETICS } from '../src/config/cosmetics.config.js';
import { DAILY_MISSION_POOL, WEEKLY_MISSIONS, CAREER_MISSIONS, SPECIAL_CHALLENGES_POOL, DAILY_LOGIN_REWARDS } from '../src/config/missions.config.js';

test('v1.9.0 RC full regression: complete feature inventory matches 2.0 RC targets', () => {
  assert.equal(CLASSIC_LEVELS.length, 8);
  assert.equal(MODERN_LEVELS.length, 20);
  assert.equal(CLASSIC_LEVELS.length + MODERN_LEVELS.length, 28);
  assert.equal(SHIPS_CONFIG.length, 14);
  assert.equal(CHARACTERS_CONFIG.length, 7);
  assert.equal(PLAYABLE_UNITS_CONFIG.length, 21);
  assert.equal(ACHIEVEMENTS_CATALOG.length, 45);
  assert.equal(MAX_PLAYER_LEVEL, 100);
  assert.equal(RANKS_CATALOG.length, 15);
  assert.equal(UPGRADE_ATTRIBUTES.length, 5);
  assert.equal(ALL_COSMETICS.length, 77);
  assert.equal(DAILY_MISSION_POOL.length, 30);
  assert.equal(WEEKLY_MISSIONS.length, 7);
  assert.equal(CAREER_MISSIONS.length, 30);
  assert.equal(SPECIAL_CHALLENGES_POOL.length, 8);
  assert.equal(DAILY_LOGIN_REWARDS.length, 7);
});
