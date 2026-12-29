import test from 'node:test';
import assert from 'node:assert/strict';
import { AdvancedCombatSystem } from '../src/systems/AdvancedCombatSystem.js';

test('v1.6.0 near miss: triggers once per projectile within margin without collision or invulnerability', () => {
  const ac = new AdvancedCombatSystem({ enabled: true });
  const player = { active: true, x: 100, y: 100, invulnerableTimer: 0 };
  const proj = { active: true, x: 132, y: 100 }; // Outside hitbox (20+5=25), inside margin (25+26=51)

  const m1 = ac.checkNearMiss(player, proj);
  assert.equal(m1.triggered, true);
  assert.equal(m1.scoreBonus, 25);
  assert.equal(player.invulnerableTimer, 0);

  // Same projectile cannot trigger twice even after cooldown
  ac.update(1.0, false);
  const m2 = ac.checkNearMiss(player, proj);
  assert.equal(m2.triggered, false);

  // Direct collision does NOT trigger near miss
  const hitProj = { active: true, x: 105, y: 100 };
  assert.equal(ac.checkNearMiss(player, hitProj).triggered, false);
});
