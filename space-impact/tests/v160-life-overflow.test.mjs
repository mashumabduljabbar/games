import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_CONFIG } from '../src/config/game.config.js';
import { Player } from '../src/entities/Player.js';

test('v1.6.0 life overflow (updated for v1.8.0 P0 Conservation of Health): 5->10 max lives and rejects 11th life', () => {
  assert.equal(GAME_CONFIG.player.startingLives, 5);
  assert.equal(GAME_CONFIG.player.maxLives, 10);

  const player = new Player(GAME_CONFIG.player);
  player.hp = 80;
  player.heal(30, { allowOverflow: true });
  assert.equal(player.lives, 6);
  assert.equal(player.hp, 10);

  player.addLife(4); // 6 -> 10
  assert.equal(player.lives, 10);
  const extra = player.addLife(1);
  assert.equal(player.lives, 10);
  assert.equal(extra.added, 0);
  assert.equal(extra.atMax, true);
});
