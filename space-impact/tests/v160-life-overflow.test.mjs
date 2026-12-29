import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_CONFIG } from '../src/config/game.config.js';
import { Player } from '../src/entities/Player.js';

test('v1.6.0 life overflow: default 5 lives, max 10 lives, rejects 11th life, and converts overflow HP accurately', () => {
  assert.equal(GAME_CONFIG.player.startingLives, 5);
  assert.equal(GAME_CONFIG.player.maxLives, 10);

  const player = new Player(GAME_CONFIG.player);
  assert.equal(player.lives, 5);
  assert.equal(player.reserveLives.length, 4);

  // Example 1: Active HP 80/100 + 30 HP -> 100/100 active + 10% new reserve (6 lives)
  player.hp = 80;
  const r1 = player.heal(30, { allowOverflow: true });
  assert.equal(player.hp, 100);
  assert.equal(r1.healedActive, 20);
  assert.equal(r1.overflowHP, 10);
  assert.equal(player.lives, 6);
  assert.equal(player.reserveLives[player.reserveLives.length - 1], 10);

  // Example 2: 1% overflow merges into existing 10% partial reserve -> 11%
  const r2 = player.heal(1, { allowOverflow: true });
  assert.equal(r2.reservePercentAdded, 1);
  assert.equal(player.lives, 6);
  assert.equal(player.reserveLives[player.reserveLives.length - 1], 11);

  // Example 3: >100% overflow (150 HP) fills 11% -> 100% (+89%) and creates a new 61% reserve (7 lives)
  const r3 = player.heal(150, { allowOverflow: true });
  assert.equal(player.lives, 7);
  assert.equal(player.reserveLives[player.reserveLives.length - 2], 100);
  assert.equal(player.reserveLives[player.reserveLives.length - 1], 61);

  // 1UP adds up to max 10 lives, then fills partial reserve, never creates 11th life
  player.addLife(3); // 7 -> 10 lives (still has one 61% partial)
  assert.equal(player.lives, 10);
  const fillPartial = player.addLife(1);
  assert.equal(player.lives, 10);
  assert.equal(fillPartial.added, 0);
  assert.equal(fillPartial.filledPartial, true);
  assert.equal(fillPartial.atMax, true);

  // At 10 full lives, another 1UP or overflow heal does NOT create 11th life
  const extra = player.addLife(1);
  assert.equal(player.lives, 10);
  assert.equal(extra.added, 0);
  assert.equal(extra.atMax, true);
});
