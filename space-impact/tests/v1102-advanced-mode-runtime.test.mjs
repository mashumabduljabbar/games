import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/core/GameEngine.js';
import { getModernLevel } from '../src/levels/modern/modern.levels.js';

test('v1.10.2 advanced mode runtime: Advanced Boss Rush stays active across startGame, spawnBoss, pause, and resume', () => {
  const engine = new GameEngine({ loopOptions: { raf: () => 1, cancelRaf: () => {} } });
  engine.startGame({
    visualMode: 'modern',
    gameType: 'bossRush',
    difficulty: 'normal',
    bossRushVariant: 'advanced_original',
  });

  assert.equal(engine.levelSystem.advancedBossRush, true);
  assert.ok(engine.advancedBossAttackSystem);

  const boss = engine.spawnBoss(getModernLevel(1).boss);
  assert.equal(boss.maxHp, Math.round(getModernLevel(1).boss.maxHp * 1.5));

  engine.togglePause();
  engine.togglePause();
  assert.equal(engine.levelSystem.advancedBossRush, true);
});
