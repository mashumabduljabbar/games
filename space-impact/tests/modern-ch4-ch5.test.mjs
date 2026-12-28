import test from 'node:test';
import assert from 'node:assert/strict';

import { MODERN_LEVELS } from '../src/levels/modern/modern.levels.js';
import { CLASSIC_LEVELS } from '../src/levels/classic/classic.levels.js';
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

test('All 23 Campaign Levels & Bosses exist (8 Classic + 15 Modern) and God Emperor Doom has 5 phases', () => {
  assert.equal(CLASSIC_LEVELS.length, 8);
  assert.equal(MODERN_LEVELS.length, 15);

  // Level 10-14 bosses have 4 phases
  for (let i = 9; i <= 13; i += 1) {
    assert.equal(MODERN_LEVELS[i].boss.phases.length, 4, `${MODERN_LEVELS[i].boss.name} must have 4 phases`);
  }

  // Level 15 God Emperor Doom has 5 phases
  const lv15 = MODERN_LEVELS[14];
  assert.equal(lv15.location, 'Battleworld');
  assert.equal(lv15.boss.name, 'God Emperor Doom');
  assert.equal(lv15.boss.phases.length, 5);
  assert.equal(lv15.minTravelDuration, 225);
  assert.equal(lv15.maxTravelDuration, 300);
});

test('Defeating God Emperor Doom starts Battleworld Escape Sequence, supports retryEscape, and ends in Cinematic Ending -> Victory', () => {
  const engine = new GameEngine({
    random: () => 0.99,
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });

  engine.startGame({ visualMode: 'modern', gameType: 'campaign', difficulty: 'easy', levelNumber: 15 });
  engine.levelSystem.skipIntro();
  engine.levelSystem.elapsedTravelTime = engine.levelSystem.currentLevel.maxTravelDuration;
  engine.update(0.016); // BOSS_WARNING
  engine.update(3.1);   // BOSS_ENTERING
  engine.update(0.016); // spawn Doom

  const doom = engine.entities.boss;
  assert.equal(doom.id, 'modern_15');
  doom.entered = true;

  // Defeat Doom -> must enter ESCAPE_SEQUENCE, not immediate VICTORY
  engine.combatSystem.handleProjectileHitBoss(
    new Projectile({ x: doom.x, y: doom.y, damage: doom.maxHp + 100, owner: 'player' }),
    doom,
    engine.state
  );
  engine.entities.cleanup();

  assert.equal(engine.levelSystem.encounterState, ENCOUNTER_STATES.ESCAPE_SEQUENCE);
  assert.equal(engine.state.current, GAME_STATES.PLAYING);
  assert.ok(engine.escapeSnapshot, 'Escape snapshot must be saved');

  // Test retryEscape restores snapshot cleanly without replaying Doom
  const snapScore = engine.escapeSnapshot.score;
  engine.scoreSystem.score += 500;
  assert.equal(engine.retryEscape(), true);
  assert.equal(engine.scoreSystem.score, snapScore);
  assert.equal(engine.levelSystem.encounterState, ENCOUNTER_STATES.ESCAPE_SEQUENCE);

  // Finish Escape Sequence (25s on easy) -> enters CINEMATIC_ENDING
  engine.update(26);
  assert.equal(engine.levelSystem.encounterState, ENCOUNTER_STATES.CINEMATIC_ENDING);

  // Finish Cinematic Ending -> GAME_STATES.VICTORY
  engine.update(9);
  assert.equal(engine.state.current, GAME_STATES.VICTORY);
});

test('StorageSystem auto-unlocks Level 10 for v0.8.1 players who completed Level 09', () => {
  const mem = createMemoryStorage();
  mem.setItem(
    STORAGE_KEY,
    JSON.stringify({
      schemaVersion: 3,
      campaign: {
        modern: {
          unlockedLevel: 9,
          completedLevels: [1, 2, 3, 4, 5, 6, 7, 8, 9],
          byDifficulty: {
            normal: { unlockedLevel: 9, completedLevels: [1, 2, 3, 4, 5, 6, 7, 8, 9], currentLevel: null },
          },
        },
      },
    })
  );

  const storage = new StorageSystem(mem);
  assert.equal(storage.getCampaignProgress('modern', 'normal').unlockedLevel, 10);
});
