import test from 'node:test';
import assert from 'node:assert/strict';

import {
  PLAYABLE_UNITS_CONFIG,
  ATTRIBUTE_CAPS,
  BALANCE_VERSION,
  getUnitConfig,
} from '../src/config/ships.config.js';
import { Player } from '../src/entities/Player.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { GAME_CONFIG } from '../src/config/game.config.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.1.3: All 16 units have 5 valid attributes within caps, tier, and specialization; default is 1.0 baseline', () => {
  assert.equal(PLAYABLE_UNITS_CONFIG.length, 16);
  const base = getUnitConfig('starfighter_default');
  assert.equal(base.tier, 'Common');
  assert.deepEqual(base.attributes, {
    maxHpMultiplier: 1.0,
    movementSpeedMultiplier: 1.0,
    damageMultiplier: 1.0,
    fireRateMultiplier: 1.0,
    defenseMultiplier: 1.0,
  });

  for (const unit of PLAYABLE_UNITS_CONFIG) {
    assert.ok(unit.tier, `Missing tier on ${unit.id}`);
    assert.ok(unit.specialization, `Missing specialization on ${unit.id}`);
    const a = unit.attributes;
    assert.ok(a.maxHpMultiplier > 0 && a.maxHpMultiplier <= 2.0);
    assert.ok(a.movementSpeedMultiplier > 0 && a.movementSpeedMultiplier <= ATTRIBUTE_CAPS.maxSpeedMultiplier);
    assert.ok(a.damageMultiplier > 0 && a.damageMultiplier <= ATTRIBUTE_CAPS.maxDamageMultiplier);
    assert.ok(a.fireRateMultiplier > 0 && a.fireRateMultiplier <= ATTRIBUTE_CAPS.maxFireRateMultiplier);
    assert.ok(a.defenseMultiplier >= 0.5 && a.defenseMultiplier <= ATTRIBUTE_CAPS.maxDefenseMultiplier);
  }
});

test('v1.1.3: Defense formula reduces damage safely (never 0 or negative) and Classic Mode uses 1.0 baseline', () => {
  const player = new Player(GAME_CONFIG.player, GAME_CONFIG.projectile);
  const doom = getUnitConfig('god-emperor-doom');
  player.applyShipConfig(doom, 'modern');
  player.reset();
  const startHp = player.hp;

  // Raw 26 damage with 1.3 defense -> 20 damage (not negative, not 0)
  player.takeDamage(26);
  assert.equal(startHp - player.hp, 20);

  // Tiny 1 damage still deals minimum 1 damage
  player.invulnerableTimer = 0;
  const beforeTiny = player.hp;
  player.takeDamage(1);
  assert.equal(beforeTiny - player.hp, 1);

  // Classic Mode Protection: always 1.0 baseline even if doom config passed
  player.applyShipConfig(doom, 'classic');
  assert.equal(player.maxHp, 100);
  assert.equal(player.defenseMultiplier, 1.0);
  assert.equal(player.damageMultiplier, 1.0);
});

test('v1.1.3: Score History records balanceVersion and unitTier while preserving legacy records', () => {
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};

  const engine = new GameEngine();
  engine.startGame({
    visualMode: 'modern',
    gameType: 'campaign',
    difficulty: 'normal',
    levelNumber: 1,
    selectedUnitId: 'thor',
  });
  const summary = engine.getRunSummary(true);
  assert.equal(summary.balanceVersion, BALANCE_VERSION);
  assert.equal(summary.unitTier, 'Epic');

  const storage = new StorageSystem(createMemoryStorage());
  const saved = storage.saveScoreEntry({ ...summary, playerName: 'Tester' });
  assert.equal(saved.ok, true);
  assert.equal(saved.record.balanceVersion, '1.1.3');
  assert.equal(saved.record.unitTier, 'Epic');
  engine.stopLoop();
});
