import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_CONFIG } from '../src/config/game.config.js';
import { Player } from '../src/entities/Player.js';
import { BossRushSystem } from '../src/systems/BossRushSystem.js';
import { EventBus } from '../src/core/EventBus.js';

test('v1.6.0 reserve life: respawn consumes partial reserve first and Boss Rush unit swap preserves reserve %', () => {
  const player = new Player(GAME_CONFIG.player);
  player.hp = 100;
  // Create 30% partial reserve (lives = 6)
  player.heal(30, { allowOverflow: true });
  assert.equal(player.lives, 6);
  assert.equal(player.reserveLives[player.reserveLives.length - 1], 30);

  // Simulate Boss Rush unit swap from maxHp 100 to maxHp 150
  const br = new BossRushSystem(new EventBus());
  br.startSession('modern');
  br.onBossDefeated(1); // unlock 2nd unit
  const oldMax = player.maxHp;
  player.maxHp = 150;
  player.hp = 150;
  assert.equal(oldMax, 100);
  // Reserve stays 30% -> on respawn with maxHp 150, HP must be 45 (30% of 150)
  const dmgRes = player.takeDamage(500);
  assert.equal(dmgRes.lostLife, true);
  assert.equal(dmgRes.gameOver, false);
  assert.equal(dmgRes.respawnPercent, 30);
  assert.equal(player.lives, 5);
  assert.equal(player.hp, 45);
});
