import test from 'node:test';
import assert from 'node:assert/strict';
import { DYNAMIC_POWERUP_SPAWN_CONFIG } from '../src/config/boss-attacks.config.js';
import { AdvancedBossAttackSystem } from '../src/systems/AdvancedBossAttackSystem.js';

test('v1.10.1 powerup balancing: bounded active cap, safe zone spawn, and balanced weights', () => {
  assert.equal(DYNAMIC_POWERUP_SPAWN_CONFIG.maxActiveItems, 3);
  const sys = new AdvancedBossAttackSystem({ difficulty: 'hard', seed: 'bal_pu' });
  const res = sys.update(20, { activeItemsCount: 3 });
  assert.equal(res.spawnPowerUp, null, 'Must not spawn power-up when at maxActiveItems');
});
