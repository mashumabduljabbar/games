import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_CONFIG } from '../src/config/game.config.js';
import { Player } from '../src/entities/Player.js';

test('v1.6.0 reserve life: legacy partial reserve migrates non-destructively and respawns at exact %', () => {
  const player = new Player(GAME_CONFIG.player);
  // Simulate legacy save with a 30% partial reserve
  player.reserveLives.push(30);
  player.lives = 1 + player.reserveLives.length;
  player.maxHp = 150;
  player.hp = 150;

  const dmgRes = player.takeDamage(500);
  assert.equal(dmgRes.lostLife, true);
  assert.equal(dmgRes.respawnPercent, 30);
  assert.equal(player.hp, 45);
});
