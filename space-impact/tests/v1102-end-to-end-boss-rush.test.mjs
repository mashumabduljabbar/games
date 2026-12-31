import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/core/GameEngine.js';
import { getModernLevel } from '../src/levels/modern/modern.levels.js';

test('v1.10.2 end-to-end boss rush: Standard has no Advanced Attack System while Advanced runs full pipeline', () => {
  const std = new GameEngine({ loopOptions: { raf: () => 1, cancelRaf: () => {} } });
  std.startGame({ visualMode: 'modern', gameType: 'bossRush', difficulty: 'normal', bossRushVariant: 'standard_original' });
  assert.ok(std.advancedBossAttackSystem);
  assert.equal(std.levelSystem.advancedBossRush, false);
  assert.ok(std._advAttackIdleTimer >= 8.0);
  const sb = std.spawnBoss(getModernLevel(1).boss);
  assert.equal(sb.maxHp, getModernLevel(1).boss.maxHp);

  const adv = new GameEngine({ loopOptions: { raf: () => 1, cancelRaf: () => {} } });
  adv.startGame({ visualMode: 'modern', gameType: 'bossRush', difficulty: 'hard', bossRushVariant: 'advanced_expanded' });
  assert.ok(adv.advancedBossAttackSystem);
  assert.equal(adv.levelSystem.expandedBossRush, true);
  assert.equal(adv.getRunSummary(false).scoreCategoryKey, 'bossRush_advanced_expanded');
});
