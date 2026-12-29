import test from 'node:test';
import assert from 'node:assert/strict';
import { AdvancedCombatSystem } from '../src/systems/AdvancedCombatSystem.js';

test('v1.6.0 critical hit: deterministic RNG, damage/chance caps, and boss phase protection', () => {
  // Always crit RNG (0.01 < 0.05)
  const acCrit = new AdvancedCombatSystem({ random: () => 0.01, enabled: true });
  const r1 = acCrit.rollCriticalHit(100);
  assert.equal(r1.isCritical, true);
  assert.equal(r1.damage, 150);

  // Caps at 200% damage even with huge bonus
  const rCap = acCrit.rollCriticalHit(100, { bonusChance: 0.9, bonusMultiplier: 5.0 });
  assert.equal(rCap.multiplier, 2.0);
  assert.equal(rCap.damage, 200);

  // Boss phase protection prevents skipping a full boss phase
  const rBoss = acCrit.rollCriticalHit(500, { isBoss: true, targetMaxHp: 1000 });
  assert.ok(rBoss.damage <= 340, `Boss crit ${rBoss.damage} must respect phase cap`);

  // Never crit RNG (0.99 > 0.25)
  const acNoCrit = new AdvancedCombatSystem({ random: () => 0.99, enabled: true });
  assert.equal(acNoCrit.rollCriticalHit(100).isCritical, false);
});
