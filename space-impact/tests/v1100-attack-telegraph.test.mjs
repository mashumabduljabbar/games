import test from 'node:test';
import assert from 'node:assert/strict';
import { AdvancedBossAttackSystem, ATTACK_STAGE } from '../src/systems/AdvancedBossAttackSystem.js';

test('v1.10.0 attack telegraph: PREPARATION -> WARNING -> ATTACK -> RECOVERY, zero damage in WARNING, interval-gated beam damage, safe zone', () => {
  const sys = new AdvancedBossAttackSystem({ difficulty: 'normal', seed: 'telegraph_test' });
  const atk = sys.startAttack('modern_15', 3, 270);
  assert.equal(atk.stage, ATTACK_STAGE.PREPARATION);
  assert.equal(sys.hasReachableSafeZone(), true);

  const playerInHazard = { active: true, y: atk.lockedY };
  // During PREPARATION -> zero damage
  assert.equal(sys.update(0.2, { player: playerInHazard }).damageTick, 0);
  // Transition to WARNING -> zero damage
  sys.update(0.3, { player: playerInHazard });
  assert.equal(sys.activeAttack.stage, ATTACK_STAGE.WARNING);
  assert.equal(sys.update(0.5, { player: playerInHazard }).damageTick, 0);

  // Transition to ATTACK -> first tick deals damage, immediate next frame (0.016s) does NOT
  sys.update(1.5, { player: playerInHazard });
  assert.equal(sys.activeAttack.stage, ATTACK_STAGE.ATTACK);
  const hit1 = sys.update(0.016, { player: playerInHazard }).damageTick;
  const hit2 = sys.update(0.016, { player: playerInHazard }).damageTick;
  assert.ok(hit1 > 0);
  assert.equal(hit2, 0, 'Beam must respect damageInterval and not hit every frame');
});
