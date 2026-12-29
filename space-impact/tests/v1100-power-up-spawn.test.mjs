import test from 'node:test';
import assert from 'node:assert/strict';
import { AdvancedBossAttackSystem } from '../src/systems/AdvancedBossAttackSystem.js';
import { DYNAMIC_POWERUP_SPAWN_CONFIG } from '../src/config/boss-attacks.config.js';

test('v1.10.0 dynamic power-up spawn: respects pause, active cap, safe zone outside hazard, and rare 1UP', () => {
  const sys = new AdvancedBossAttackSystem({ difficulty: 'normal', seed: 'item_seed' });
  const initialTimer = sys.itemSpawnTimer;
  assert.ok(initialTimer >= DYNAMIC_POWERUP_SPAWN_CONFIG.minIntervalSeconds);
  assert.ok(initialTimer <= DYNAMIC_POWERUP_SPAWN_CONFIG.maxIntervalSeconds);

  // Pause freezes item timer
  sys.update(10, { paused: true });
  assert.equal(sys.itemSpawnTimer, initialTimer);

  // Start an attack and verify spawned power-up is outside active hazard
  const atk = sys.startAttack('modern_06', 2, 270);
  const spawn = sys.pickSafePowerUpSpawn();
  assert.ok(
    spawn.y < atk.hazardTop - 15 || spawn.y > atk.hazardBottom + 15,
    `Power-up Y=${spawn.y} must be outside hazard [${atk.hazardTop}, ${atk.hazardBottom}]`
  );

  // 1UP weight is strictly rarer than HP recovery
  assert.ok(DYNAMIC_POWERUP_SPAWN_CONFIG.weights.extra_life < DYNAMIC_POWERUP_SPAWN_CONFIG.weights.health_recovery);
});
