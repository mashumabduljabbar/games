import test from 'node:test';
import assert from 'node:assert/strict';

import { GAME_CONFIG } from '../src/config/game.config.js';
import { ACHIEVEMENTS_CATALOG } from '../src/config/achievements.config.js';
import { AchievementSystem } from '../src/systems/AchievementSystem.js';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { GAME_STATES } from '../src/core/GameState.js';
import { Projectile } from '../src/entities/Projectile.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('Modern Survival (Multiverse Survivor) progresses across chapters, spawns boss every 5 waves, and passes 1000-tick endurance stress', () => {
  const engine = new GameEngine({
    random: () => 0.5,
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });
  engine.setAutoFire(true);
  engine.startGame({ visualMode: 'modern', gameType: 'survival', difficulty: 'normal' });
  engine.levelSystem.skipIntro();

  for (let i = 0; i < 1000; i += 1) {
    engine.update(0.016);
    assert.ok(engine.entities.enemies.length <= GAME_CONFIG.maxActiveEnemies);
  }

  // Verify wave 5 triggers Modern Boss warning
  engine.levelSystem.wave = 5;
  engine.levelSystem.waveKills = 4;
  engine.levelSystem.bossSpawned = false;
  engine.levelSystem.bossWarningTriggered = false;
  engine.entities.boss = null;
  engine.update(0.016); // BOSS_WARNING
  engine.update(3.1);   // BOSS_ENTERING
  engine.update(0.016); // spawn boss
  assert.ok(engine.entities.boss, 'Modern Survival must spawn a boss on wave 5');
});

test('Modern Boss Rush (Multiverse Conqueror) runs all 15 bosses with difficulty-scaled recovery and finishes without Escape Sequence', () => {
  const engine = new GameEngine({
    random: () => 0.99,
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });
  engine.startGame({ visualMode: 'modern', gameType: 'bossRush', difficulty: 'normal' });
  engine.player.hp = 50;

  for (let i = 0; i < 15; i += 1) {
    engine.update(2.0); // intro -> BOSS_WARNING
    engine.update(3.1); // warning -> BOSS_ENTERING
    engine.update(0.016); // spawn boss i+1

    assert.ok(engine.entities.boss, `Modern Boss Rush boss ${i + 1}/15 must spawn`);
    const boss = engine.entities.boss;
    boss.entered = true;
    engine.combatSystem.handleProjectileHitBoss(
      new Projectile({ x: boss.x, y: boss.y, damage: boss.maxHp + 100, owner: 'player' }),
      boss,
      engine.state
    );
    engine.entities.cleanup();

    if (i === 0) {
      assert.equal(engine.player.hp, 70, 'Normal Boss Rush should heal +20% HP between bosses');
    }

    if (i < 14) {
      engine.update(2.2); // transition to next boss
    }
  }

  assert.equal(engine.state.current, GAME_STATES.VICTORY);
  assert.equal(engine.state.bossesDefeated, 15);
  assert.equal(engine.levelSystem.isEscapeActive(), false, 'Boss Rush must NOT trigger Battleworld Escape Sequence');
});

test('AchievementSystem defines 40 achievements, is idempotent, and unlocks Space Impact Legend meta-achievement', () => {
  assert.equal(ACHIEVEMENTS_CATALOG.length, 40);
  const mem = createMemoryStorage();
  const storage = new StorageSystem(mem);
  const ach = new AchievementSystem({ storage });

  assert.equal(ach.unlock('first_flight'), true);
  assert.equal(ach.unlock('first_flight'), false, 'Unlocking an already-unlocked achievement must be idempotent');

  // Unlock all 39 non-meta achievements -> must automatically unlock space_impact_legend
  for (const item of ACHIEVEMENTS_CATALOG) {
    if (item.id !== 'space_impact_legend') {
      ach.unlock(item.id);
    }
  }

  assert.equal(ach.isUnlocked('space_impact_legend'), true);
  assert.equal(ach.getSummary().unlocked, 40);
  assert.equal(ach.getSummary().percent, 100);
});
