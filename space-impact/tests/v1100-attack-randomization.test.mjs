import test from 'node:test';
import assert from 'node:assert/strict';
import { AdvancedBossAttackSystem } from '../src/systems/AdvancedBossAttackSystem.js';

test('v1.10.0 attack randomization: seeded reproducibility and no immediate repeat when alternatives exist', () => {
  const s1 = new AdvancedBossAttackSystem({ difficulty: 'normal', seed: 'seed_alpha' });
  const s2 = new AdvancedBossAttackSystem({ difficulty: 'normal', seed: 'seed_alpha' });

  const a1 = s1.selectNextAttack('modern_20', 3);
  const a2 = s2.selectNextAttack('modern_20', 3);
  assert.equal(a1.attackId, a2.attackId);

  s1.lastAttackId = a1.attackId;
  const next = s1.selectNextAttack('modern_20', 3);
  assert.notEqual(next.attackId, a1.attackId, 'Should avoid immediate repeat when alternatives exist');
});
