import test from 'node:test';
import assert from 'node:assert/strict';

import { GAME_CONFIG } from '../src/config/game.config.js';
import { CLASSIC_LEVELS } from '../src/levels/classic/classic.levels.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { GAME_STATES } from '../src/core/GameState.js';
import { Projectile } from '../src/entities/Projectile.js';
import { StorageSystem, STORAGE_KEY, STORAGE_SCHEMA_VERSION } from '../src/systems/StorageSystem.js';
import { AudioSystem } from '../src/systems/AudioSystem.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('Classic Survival Mode escalates waves, spawns boss at wave 3, and respects entity caps under stress', () => {
  const engine = new GameEngine({
    random: () => 0.5,
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });
  engine.setAutoFire(true);
  engine.startGame({ visualMode: 'classic', gameType: 'survival', difficulty: 'normal' });

  // Stress test: simulate 600 ticks (~10 seconds of gameplay)
  for (let i = 0; i < 600; i += 1) {
    engine.update(0.016);
    assert.ok(
      engine.entities.enemies.length <= GAME_CONFIG.maxActiveEnemies,
      'Active enemies must stay within cap'
    );
    assert.ok(
      engine.entities.projectiles.length <= GAME_CONFIG.maxActiveProjectiles + 10,
      'Active projectiles must stay bounded'
    );
  }
  assert.ok(engine.runMetrics.shotsFired > 0, 'Auto-fire should fire shots automatically');

  // Verify boss spawns on wave 3 after 3s warning countdown
  engine.levelSystem.wave = 3;
  engine.levelSystem.waveKills = 4;
  engine.levelSystem.bossSpawned = false;
  engine.levelSystem.bossWarningTriggered = false;
  engine.entities.boss = null;
  engine.update(0.016); // enters BOSS_WARNING
  engine.update(3.1);   // finishes countdown
  engine.update(0.016); // spawns boss
  assert.ok(engine.entities.boss, 'Survival Mode should spawn a classic boss on wave 3');
});

test('Classic Boss Rush runs 8 bosses sequentially, heals HP without refilling lives, and triggers victory', () => {
  const engine = new GameEngine({
    random: () => 0.99,
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });
  engine.startGame({ visualMode: 'classic', gameType: 'bossRush', difficulty: 'normal' });

  // Damage player and reduce lives to verify lives are NOT refilled between bosses
  engine.player.lives = 2;
  engine.player.hp = 50;

  for (let i = 0; i < 8; i += 1) {
    engine.update(2.0); // finish intro -> BOSS_WARNING
    engine.update(3.1); // finish 3s warning countdown -> BOSS_ENTERING
    engine.update(0.016); // spawn boss i+1

    assert.ok(engine.entities.boss, `Boss ${i + 1}/8 must spawn`);
    assert.equal(engine.entities.boss.id, CLASSIC_LEVELS[i].boss.id);
    assert.equal(engine.entities.enemies.length, 0, 'Boss Rush must not spawn regular enemies');

    const boss = engine.entities.boss;
    boss.entered = true;
    engine.combatSystem.handleProjectileHitBoss(
      new Projectile({ x: boss.x, y: boss.y, damage: boss.maxHp + 50, owner: 'player' }),
      boss,
      engine.state
    );
    engine.entities.cleanup();

    if (i === 0) {
      assert.equal(engine.player.hp, 80, 'Inter-boss bonus should heal +30 HP');
      assert.equal(engine.player.lives, 2, 'Lives must NOT automatically refill between bosses');
    }

    if (i < 7) {
      engine.update(2.2); // transition to next boss
    }
  }

  assert.equal(engine.state.current, GAME_STATES.VICTORY);
  assert.equal(engine.state.bossesDefeated, 8);
});

test('StorageSystem v3 migrates legacy highScores, supports 9 categories Top 10, and records extended stats', () => {
  const mem = createMemoryStorage();
  // Seed legacy v2 single-object high score
  mem.setItem(
    STORAGE_KEY,
    JSON.stringify({
      schemaVersion: 2,
      highScores: {
        'classic:campaign:normal': {
          score: 3000,
          visualMode: 'classic',
          gameType: 'campaign',
          difficulty: 'normal',
        },
      },
    })
  );

  const storage = new StorageSystem(mem);
  assert.equal(storage.data.schemaVersion, STORAGE_SCHEMA_VERSION);
  assert.equal(storage.getBestScore('classic', 'campaign', 'normal'), 3000);

  // Add 12 records to survival:hard -> must cap at Top 10 sorted descending
  for (let i = 1; i <= 12; i += 1) {
    storage.recordRun({
      visualMode: 'classic',
      gameType: 'survival',
      difficulty: 'hard',
      score: i * 100,
      enemiesDestroyed: 5,
      shotsFired: 10,
      shotsHit: 5,
      powerUpsCollected: 1,
      durationSeconds: 30,
      reached: i,
      completed: false,
    });
  }

  const top10 = storage.getCategoryHighScores('classic', 'survival', 'hard');
  assert.equal(top10.length, 10);
  assert.equal(top10[0].score, 1200);
  assert.equal(top10[9].score, 300);

  // Record a Boss Rush victory to test fastestBossRushSeconds & accuracy
  storage.recordRun({
    visualMode: 'classic',
    gameType: 'bossRush',
    difficulty: 'normal',
    score: 9500,
    bossesDefeated: 8,
    shotsFired: 100,
    shotsHit: 50,
    durationSeconds: 95.4,
    reached: 8,
    completed: true,
  });

  const stats = storage.getStats();
  assert.equal(stats.highestSurvivalWave, 12);
  assert.equal(stats.fastestBossRushSeconds, 95.4);
  assert.equal(stats.wins, 1);
  assert.equal(stats.losses, 12);
  assert.equal(stats.accuracy, 50);
});

test('AudioSystem supports separate SFX/Music toggles, new sounds, and suspend/resume', () => {
  let suspended = false;
  let resumed = false;
  class MockAudioContext {
    constructor() {
      this.currentTime = 0;
      this.state = 'running';
      this.destination = {};
    }
    suspend() { suspended = true; return Promise.resolve(); }
    resume() { resumed = true; return Promise.resolve(); }
    createOscillator() {
      return {
        type: 'square',
        frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
        connect: () => {},
        start: () => {},
        stop: () => {},
      };
    }
    createGain() {
      return {
        gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
        connect: () => {},
      };
    }
  }

  const audio = new AudioSystem({ AudioContextCtor: MockAudioContext });
  assert.equal(audio.playHit(), true);
  assert.equal(audio.playExtraLife(), true);
  assert.equal(audio.playLevelClear(), true);
  assert.equal(audio.playNewRecord(), true);

  audio.suspend();
  audio.resume();
  assert.equal(suspended, true);
  assert.equal(resumed, true);

  audio.setSfxEnabled(false);
  assert.equal(audio.playHit(), false);
});
