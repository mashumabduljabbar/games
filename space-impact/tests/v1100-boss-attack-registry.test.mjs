import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSS_ATTACK_REGISTRY, getBossAttacks } from '../src/config/boss-attacks.config.js';

test('v1.10.0 boss attack registry: all 20 Modern bosses have at least 3 unique themed attacks', () => {
  assert.equal(Object.keys(BOSS_ATTACK_REGISTRY).length, 20);
  const allIds = new Set();
  for (let i = 1; i <= 20; i++) {
    const id = `modern_${String(i).padStart(2, '0')}`;
    const attacks = getBossAttacks(id);
    assert.ok(attacks.length >= 3, `${id} must have >= 3 unique attacks`);
    for (const a of attacks) {
      assert.equal(a.bossId, id);
      assert.ok(!allIds.has(a.attackId), `Duplicate attackId: ${a.attackId}`);
      allIds.add(a.attackId);
    }
  }
  assert.ok(allIds.size >= 60);
});
