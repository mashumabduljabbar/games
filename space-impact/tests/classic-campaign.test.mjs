import test from 'node:test';
import assert from 'node:assert/strict';

import { CLASSIC_LEVELS } from '../src/levels/classic/classic.levels.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { GAME_STATES } from '../src/core/GameState.js';
import { Projectile } from '../src/entities/Projectile.js';
import { StorageSystem } from '../src/systems/StorageSystem.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('Classic Campaign has 8 distinct levels and 8 unique bosses with escalating difficulty', () => {
  assert.equal(CLASSIC_LEVELS.length, 8);
  assert.equal(CLASSIC_LEVELS[0].name, 'Level 01');
  assert.equal(CLASSIC_LEVELS[7].name, 'Level Final');

  const bossIds = new Set(CLASSIC_LEVELS.map((l) => l.boss.id));
  const bossSprites = new Set(CLASSIC_LEVELS.map((l) => l.boss.spriteId));
  const bgTypes = new Set(CLASSIC_LEVELS.map((l) => l.bgType));

  assert.equal(bossIds.size, 8, 'All 8 classic bosses must have unique IDs');
  assert.equal(bossSprites.size, 8, 'All 8 classic bosses must have unique sprites');
  assert.equal(bgTypes.size, 8, 'All 8 classic levels must have distinct retro backgrounds');

  for (let i = 1; i < CLASSIC_LEVELS.length; i += 1) {
    assert.ok(
      CLASSIC_LEVELS[i].boss.maxHp > CLASSIC_LEVELS[i - 1].boss.maxHp,
      `Boss ${i + 1} HP should exceed Boss ${i} HP`
    );
    assert.ok(
      CLASSIC_LEVELS[i].killTarget > CLASSIC_LEVELS[i - 1].killTarget,
      `Level ${i + 1} killTarget should exceed Level ${i}`
    );
  }
});

test('Classic Campaign full progression from Level 1 to Level Final triggers Classic Ending', () => {
  const engine = new GameEngine({
    random: () => 0.99,
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });

  const completedLevels = [];
  let victoryFired = false;
  engine.eventBus.on('level:completed', ({ levelNumber }) => completedLevels.push(levelNumber));
  engine.eventBus.on('campaign:victory', () => { victoryFired = true; });

  engine.startGame({
    visualMode: 'classic',
    gameType: 'campaign',
    difficulty: 'normal',
    levelNumber: 1,
  });

  for (let lv = 1; lv <= 8; lv += 1) {
    assert.equal(engine.levelSystem.currentLevelNumber, lv);
    assert.equal(engine.levelSystem.isIntroActive(), true);

    // Finish level intro
    engine.update(2.1);
    assert.equal(engine.levelSystem.isIntroActive(), false);

    // Reach minTravelDuration + killTarget to trigger BOSS_WARNING, then finish 3s countdown
    engine.levelSystem.elapsedTravelTime = engine.levelSystem.currentLevel.minTravelDuration;
    engine.levelSystem.levelKills = engine.levelSystem.currentLevel.killTarget;
    engine.update(0.016); // enters BOSS_WARNING
    engine.update(3.1);   // finishes countdown -> BOSS_ENTERING
    engine.update(0.016); // spawns boss

    assert.ok(engine.entities.boss, `Boss for level ${lv} must spawn`);
    assert.equal(engine.entities.boss.id, CLASSIC_LEVELS[lv - 1].boss.id);

    // Defeat boss after it enters arena
    const boss = engine.entities.boss;
    boss.entered = true;
    engine.combatSystem.handleProjectileHitBoss(
      new Projectile({ x: boss.x, y: boss.y, damage: boss.maxHp + 50, owner: 'player' }),
      boss,
      engine.state
    );
    engine.entities.cleanup();

    if (lv < 8) {
      assert.equal(engine.levelSystem.isClearActive(), true);
      engine.update(2.3); // Transition to next level
    }
  }

  assert.deepEqual(completedLevels, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(victoryFired, true);
  assert.equal(engine.state.current, GAME_STATES.VICTORY);
});

test('StorageSystem tracks per-difficulty level unlocking, replay, and preserves progress on game over', () => {
  const mem = createMemoryStorage();
  const storage = new StorageSystem(mem);

  // Level 1 unlocked by default
  assert.equal(storage.getCampaignProgress('classic', 'normal').unlockedLevel, 1);

  // Complete Level 1 on Normal -> unlocks Level 2 on Normal, Easy remains at Level 1
  storage.completeCampaignLevel('classic', 'normal', 1, 8);
  assert.equal(storage.getCampaignProgress('classic', 'normal').unlockedLevel, 2);
  assert.equal(storage.getCampaignProgress('classic', 'easy').unlockedLevel, 1);

  // Record a Game Over run -> unlocked levels remain intact
  storage.recordRun({
    visualMode: 'classic',
    gameType: 'campaign',
    difficulty: 'normal',
    score: 2400,
    enemiesDestroyed: 12,
    bossesDefeated: 1,
  });
  assert.equal(storage.getCampaignProgress('classic', 'normal').unlockedLevel, 2);
  assert.equal(storage.getHighScores()[0].score, 2400);

  // Complete Level 8 -> unlocks classic_campaign_complete achievement
  storage.completeCampaignLevel('classic', 'normal', 8, 8);
  assert.ok(storage.data.achievements.classic_campaign_complete);
});
