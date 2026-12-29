import test from 'node:test';
import assert from 'node:assert/strict';
import { ADVANCED_BOSS_RUSH_MODIFIERS, TELEGRAPH_BY_DIFFICULTY } from '../src/config/boss-attacks.config.js';
import { GAME_CONFIG } from '../src/config/game.config.js';
import { Player } from '../src/entities/Player.js';

test('v1.10.0 boss balancing: Advanced modifiers, telegraph bounds, and Life Overflow regression', () => {
  assert.equal(ADVANCED_BOSS_RUSH_MODIFIERS.hpMultiplier, 1.5);
  assert.equal(ADVANCED_BOSS_RUSH_MODIFIERS.damageMultiplier, 1.1);
  assert.equal(ADVANCED_BOSS_RUSH_MODIFIERS.frequencyMultiplier, 1.15);

  assert.ok(TELEGRAPH_BY_DIFFICULTY.easy.min >= 1.8);
  assert.ok(TELEGRAPH_BY_DIFFICULTY.normal.min >= 1.2);
  assert.ok(TELEGRAPH_BY_DIFFICULTY.hard.min >= 0.9);

  // Mandatory Life Overflow regression check: 5 nyawa, HP 90/100 + 30 -> 6 nyawa, HP 20/100
  const p = new Player(GAME_CONFIG.player);
  p.hp = 90;
  p.heal(30, { allowOverflow: true });
  assert.equal(p.lives, 6);
  assert.equal(p.hp, 20);
});
