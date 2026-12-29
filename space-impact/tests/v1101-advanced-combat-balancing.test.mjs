import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/core/GameEngine.js';
import { getModernLevel } from '../src/levels/modern/modern.levels.js';
import { ADVANCED_BOSS_RUSH_MODIFIERS } from '../src/config/boss-attacks.config.js';

test('v1.10.1 advanced combat balancing: Advanced Boss Rush applies 150% Boss HP while Standard keeps 100%', () => {
  const lv1Boss = getModernLevel(1).boss;

  const stdEngine = new GameEngine();
  stdEngine.setSessionOptions({ visualMode: 'modern', gameType: 'bossRush', difficulty: 'normal', bossRushVariant: 'standard_original' });
  const stdBoss = stdEngine.spawnBoss(lv1Boss);
  assert.equal(stdBoss.maxHp, lv1Boss.maxHp);

  const advEngine = new GameEngine();
  advEngine.setSessionOptions({ visualMode: 'modern', gameType: 'bossRush', difficulty: 'normal', bossRushVariant: 'advanced_original' });
  const advBoss = advEngine.spawnBoss(lv1Boss);
  assert.equal(advBoss.maxHp, Math.round(lv1Boss.maxHp * ADVANCED_BOSS_RUSH_MODIFIERS.hpMultiplier));
  assert.ok(advEngine.advancedBossAttackSystem);
});
