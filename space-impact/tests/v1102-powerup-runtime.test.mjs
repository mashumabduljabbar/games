import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/core/GameEngine.js';
import { getModernLevel } from '../src/levels/modern/modern.levels.js';

test('v1.10.2 powerup runtime: real PowerUp entity spawns naturally during Advanced Boss Rush without regular enemies', () => {
  const engine = new GameEngine({ loopOptions: { raf: () => 1, cancelRaf: () => {} } });
  engine.startGame({
    visualMode: 'modern',
    gameType: 'bossRush',
    difficulty: 'normal',
    bossRushVariant: 'advanced_original',
  });
  const boss = engine.spawnBoss(getModernLevel(1).boss);
  boss.entered = true;

  let spawned = false;
  for (let i = 0; i < 260; i++) {
    engine.update(0.05); // 13 seconds of gameplay
    if (engine.entities.powerUps.length > 0) {
      spawned = true;
      break;
    }
  }
  assert.equal(spawned, true, 'At least 1 real PowerUp entity must spawn naturally during Advanced Boss Rush');
});
