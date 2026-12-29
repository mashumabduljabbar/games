import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/core/GameEngine.js';
import { BOSS_RUSH_VARIANTS } from '../src/config/boss-attacks.config.js';
import { compareSemver } from '../src/systems/UpdateSystem.js';

test('v1.10.0 advanced boss rush: 4 Modern variants with separate score categories and semver 1.10.0 > 1.9.1', () => {
  assert.equal(compareSemver('1.10.0', '1.9.1'), 1);
  assert.equal(Object.keys(BOSS_RUSH_VARIANTS).length, 4);

  const keys = new Set(Object.values(BOSS_RUSH_VARIANTS).map((v) => v.scoreCategoryKey));
  assert.equal(keys.size, 4, 'All 4 Boss Rush variants must have distinct score categories');

  const engine = new GameEngine();
  engine.setSessionOptions({
    visualMode: 'modern',
    gameType: 'bossRush',
    difficulty: 'hard',
    bossRushVariant: 'advanced_expanded',
  });
  const sum = engine.getRunSummary(true);
  assert.equal(sum.bossRushVariant, 'advanced_expanded');
  assert.equal(sum.scoreCategoryKey, 'bossRush_advanced_expanded');
  assert.equal(engine.levelSystem.expandedBossRush, true);
  assert.equal(engine.levelSystem.advancedBossRush, true);
});
