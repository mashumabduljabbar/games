import test from 'node:test';
import assert from 'node:assert/strict';
import { AdvancedCombatSystem } from '../src/systems/AdvancedCombatSystem.js';
import { getComboMultiplier, COMBO_CONFIG } from '../src/config/combat.config.js';

test('v1.6.0 combo system: tier multipliers, 5s window, pause freeze, and reset on timeout/life loss', () => {
  assert.equal(getComboMultiplier(0), 1.0);
  assert.equal(getComboMultiplier(5), 1.1);
  assert.equal(getComboMultiplier(10), 1.25);
  assert.equal(getComboMultiplier(20), 1.5);
  assert.equal(getComboMultiplier(30), 1.75);
  assert.equal(getComboMultiplier(50), 2.0);

  const ac = new AdvancedCombatSystem({ enabled: true });
  for (let i = 0; i < 10; i++) ac.registerKill();
  assert.equal(ac.combo, 10);
  assert.equal(ac.getScoreMultiplier(1), 1.25);
  // Cap respected when combined with X2 power-up
  assert.ok(ac.getScoreMultiplier(2) <= COMBO_CONFIG.maxScoreMultiplierCap);

  // Pause freezes combo timer
  ac.update(10, true);
  assert.equal(ac.combo, 10);

  // Timeout resets combo
  ac.update(5.1, false);
  assert.equal(ac.combo, 0);

  // Losing a life resets combo
  ac.registerKill();
  ac.recordDamageReceived(100, true);
  assert.equal(ac.combo, 0);
});
