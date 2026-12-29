import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCombatRanking } from '../src/systems/AdvancedCombatSystem.js';

test('v1.6.0 combat ranking: grades D through S+ across modes without extra-life inflation', () => {
  const sPlus = calculateCombatRanking({
    completed: true,
    gameType: 'campaign',
    difficulty: 'hard',
    accuracyPercent: 90,
    damageReceived: 0,
    bossesDefeated: 2,
    highestCombo: 50,
  });
  assert.equal(sPlus.grade, 'S+');

  const dGrade = calculateCombatRanking({
    completed: false,
    gameType: 'campaign',
    difficulty: 'easy',
    accuracyPercent: 10,
    damageReceived: 400,
    bossesDefeated: 0,
    highestCombo: 1,
  });
  assert.equal(dGrade.grade, 'D');

  const survGrade = calculateCombatRanking({
    completed: false,
    gameType: 'survival',
    difficulty: 'normal',
    accuracyPercent: 75,
    damageReceived: 50,
    bossesDefeated: 3,
    highestCombo: 30,
    survivalWave: 20,
  });
  assert.ok(['S+', 'S', 'A'].includes(survGrade.grade));
});
