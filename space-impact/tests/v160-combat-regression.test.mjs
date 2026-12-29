import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/core/GameEngine.js';
import { COMBAT_VERSION } from '../src/config/combat.config.js';

test('v1.6.0 combat regression: GameEngine exposes combatVersion, combatRanking, lifeSnapshot, and preserves Classic mode', () => {
  const engine = new GameEngine();
  engine.setSessionOptions({ visualMode: 'classic', gameType: 'campaign', difficulty: 'normal' });
  assert.equal(engine.advancedCombat.enabled, false);

  engine.setSessionOptions({ visualMode: 'modern', gameType: 'campaign', difficulty: 'normal' });
  assert.equal(engine.advancedCombat.enabled, true);

  const summary = engine.getRunSummary(true);
  assert.equal(summary.combatVersion, COMBAT_VERSION);
  assert.ok(summary.combatRanking && summary.combatRanking.grade);
  assert.ok(summary.lifeSnapshot && summary.lifeSnapshot.maxLives === 10);
  assert.ok(summary.advancedCombatStats);
});
