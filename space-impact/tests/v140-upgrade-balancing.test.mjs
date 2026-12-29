import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { HangarSystem } from '../src/systems/HangarSystem.js';
import { ProgressionSystem } from '../src/systems/ProgressionSystem.js';
import { ResourceSystem } from '../src/systems/ResourceSystem.js';
import { UnitUpgradeSystem } from '../src/systems/UnitUpgradeSystem.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { FINAL_STAT_CAPS, isUpgradeActiveForMode } from '../src/config/upgrade.config.js';
import { MAX_LEVEL_TOTAL_XP } from '../src/config/progression.config.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.4.0 balancing: upgrades apply ONLY in Modern Campaign & Survival, never in Classic or Modern Boss Rush', () => {
  assert.equal(isUpgradeActiveForMode('modern', 'campaign'), true);
  assert.equal(isUpgradeActiveForMode('modern', 'survival'), true);
  assert.equal(isUpgradeActiveForMode('modern', 'bossRush'), false);
  assert.equal(isUpgradeActiveForMode('classic', 'campaign'), false);
  assert.equal(isUpgradeActiveForMode('classic', 'survival'), false);
  assert.equal(isUpgradeActiveForMode('classic', 'bossRush'), false);

  const storage = new StorageSystem(createMemoryStorage());
  const hangarSystem = new HangarSystem(storage);
  const progressionSystem = new ProgressionSystem(storage);
  const resourceSystem = new ResourceSystem(storage);
  const upgradeSystem = new UnitUpgradeSystem({
    storage,
    resourceSystem,
    hangarSystem,
    progressionSystem,
  });

  progressionSystem.awardXP({ rewardId: 'test:lvl100', baseXP: MAX_LEVEL_TOTAL_XP, applyDifficultyMultiplier: false });
  resourceSystem.earn({ txId: 'test:funds', credits: 200000, crystals: 100 });
  for (let i = 0; i < 10; i++) {
    upgradeSystem.upgradeUnit('starfighter_default', 'hp');
    upgradeSystem.upgradeUnit('starfighter_default', 'attack');
  }

  const cmp = upgradeSystem.getUnitStatComparison('starfighter_default');
  assert.equal(cmp.base.hpMultiplier, 1.0);
  assert.equal(cmp.current.hpMultiplier, 1.3);
  assert.ok(cmp.max.hpMultiplier <= FINAL_STAT_CAPS.hpMultiplier);

  const engine = new GameEngine({ unitUpgradeSystem: upgradeSystem });

  // Modern Campaign applies HP upgrade (+30% -> 130 maxHp)
  engine.setSessionOptions({
    visualMode: 'modern',
    gameType: 'campaign',
    difficulty: 'normal',
    selectedUnitId: 'starfighter_default',
  });
  assert.equal(engine.player.maxHp, 130);

  // Modern Boss Rush strictly uses base stats (100 maxHp)
  engine.setSessionOptions({
    visualMode: 'modern',
    gameType: 'bossRush',
    difficulty: 'normal',
    selectedUnitId: 'starfighter_default',
  });
  assert.equal(engine.player.maxHp, 100);
});
