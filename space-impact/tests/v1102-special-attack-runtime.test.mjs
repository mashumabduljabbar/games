import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/core/GameEngine.js';
import { getModernLevel } from '../src/levels/modern/modern.levels.js';

test('v1.10.2 special attack runtime: boss triggers PREPARATION -> WARNING -> ATTACK naturally in GameEngine.update()', () => {
  const engine = new GameEngine({ loopOptions: { raf: () => 1, cancelRaf: () => {} } });
  engine.startGame({
    visualMode: 'modern',
    gameType: 'bossRush',
    difficulty: 'normal',
    bossRushVariant: 'advanced_original',
  });
  const boss = engine.spawnBoss(getModernLevel(3).boss);
  boss.entered = true;

  const seenStages = new Set();
  for (let i = 0; i < 240; i++) {
    engine.update(0.05); // 12 seconds
    if (engine.advancedBossAttackSystem.activeAttack) {
      seenStages.add(engine.advancedBossAttackSystem.activeAttack.stage);
    }
  }
  assert.ok(seenStages.has('preparation'), 'Must enter preparation stage');
  assert.ok(seenStages.has('warning'), 'Must enter warning stage');
  assert.ok(seenStages.has('attack'), 'Must enter active attack stage');
});
