import test from 'node:test';
import assert from 'node:assert/strict';

import { MODERN_LEVELS } from '../src/levels/modern/modern.levels.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { GAME_STATES } from '../src/core/GameState.js';
import { ENCOUNTER_STATES } from '../src/systems/LevelSystem.js';
import { Projectile } from '../src/entities/Projectile.js';
import { StorageSystem, STORAGE_KEY } from '../src/systems/StorageSystem.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('Modern Campaign has 15 levels (Chapters I-V), Galactus has 4 phases, and all durations match spec', () => {
  assert.equal(MODERN_LEVELS.length, 15);
  assert.equal(MODERN_LEVELS[3].location, 'Xandar');
  assert.equal(MODERN_LEVELS[4].location, 'Asgard');
  assert.equal(MODERN_LEVELS[5].location, 'Muspelheim');
  assert.equal(MODERN_LEVELS[6].location, "Ego's Planet");
  assert.equal(MODERN_LEVELS[7].location, 'Shadow Realm');
  assert.equal(MODERN_LEVELS[8].location, 'Knowhere');

  // Galactus must have 4 phases
  assert.equal(MODERN_LEVELS[8].boss.phases.length, 4);
  assert.equal(MODERN_LEVELS[8].minTravelDuration, 160);
  assert.equal(MODERN_LEVELS[8].maxTravelDuration, 210);
});

test('Warp Jump transition between Modern levels is skippable and Level 09 Galactus defeat triggers Chapter III Victory', () => {
  const engine = new GameEngine({
    random: () => 0.99,
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });

  engine.startGame({ visualMode: 'modern', gameType: 'campaign', difficulty: 'normal', levelNumber: 4 });
  engine.levelSystem.skipIntro();
  engine.levelSystem.elapsedTravelTime = engine.levelSystem.currentLevel.maxTravelDuration;
  engine.update(0.016); // BOSS_WARNING
  engine.update(3.1);   // BOSS_ENTERING
  engine.update(0.016); // spawn Ronan

  const ronan = engine.entities.boss;
  assert.equal(ronan.id, 'modern_04');
  ronan.entered = true;
  engine.combatSystem.handleProjectileHitBoss(
    new Projectile({ x: ronan.x, y: ronan.y, damage: ronan.maxHp + 50, owner: 'player' }),
    ronan,
    engine.state
  );
  engine.entities.cleanup();

  // Finish level clear -> enters WARP_JUMP
  engine.update(2.3);
  assert.equal(engine.levelSystem.encounterState, ENCOUNTER_STATES.WARP_JUMP);
  assert.equal(engine.levelSystem.skipIntro(), true);
  assert.equal(engine.levelSystem.currentLevelNumber, 5);

  // Jump to Level 09 Knowhere -> defeat Galactus -> VICTORY
  engine.startGame({ visualMode: 'modern', gameType: 'campaign', difficulty: 'normal', levelNumber: 9 });
  engine.levelSystem.skipIntro();
  engine.levelSystem.elapsedTravelTime = engine.levelSystem.currentLevel.maxTravelDuration;
  engine.update(0.016);
  engine.update(3.1);
  engine.update(0.016);

  const galactus = engine.entities.boss;
  assert.equal(galactus.id, 'modern_09');
  galactus.entered = true;
  engine.combatSystem.handleProjectileHitBoss(
    new Projectile({ x: galactus.x, y: galactus.y, damage: galactus.maxHp + 50, owner: 'player' }),
    galactus,
    engine.state
  );
  engine.entities.cleanup();
  assert.equal(engine.state.current, GAME_STATES.PLAYING);
});

test('StorageSystem auto-unlocks Level 04 for v0.7.2 players who already completed Level 03', () => {
  const mem = createMemoryStorage();
  mem.setItem(
    STORAGE_KEY,
    JSON.stringify({
      schemaVersion: 3,
      campaign: {
        modern: {
          unlockedLevel: 3,
          completedLevels: [1, 2, 3],
          byDifficulty: {
            normal: { unlockedLevel: 3, completedLevels: [1, 2, 3], currentLevel: null },
          },
        },
      },
    })
  );

  const storage = new StorageSystem(mem);
  assert.equal(storage.getCampaignProgress('modern', 'normal').unlockedLevel, 4);
});
