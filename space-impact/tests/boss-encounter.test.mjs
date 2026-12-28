import test from 'node:test';
import assert from 'node:assert/strict';

import { GameEngine } from '../src/core/GameEngine.js';
import { ENCOUNTER_STATES } from '../src/systems/LevelSystem.js';
import { Projectile } from '../src/entities/Projectile.js';
import { AudioSystem } from '../src/systems/AudioSystem.js';

function createEngine() {
  return new GameEngine({
    random: () => 0.99,
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });
}

test('Hybrid Boss Spawn: kill target before minTravelDuration does NOT spawn boss yet', () => {
  const engine = createEngine();
  engine.startGame({ visualMode: 'classic', gameType: 'campaign', difficulty: 'normal', levelNumber: 1 });
  engine.levelSystem.skipIntro();

  // Reach killTarget early (elapsedTravelTime = 10s < minTravelDuration 45s)
  engine.levelSystem.levelKills = engine.levelSystem.currentLevel.killTarget;
  engine.levelSystem.elapsedTravelTime = 10;
  engine.update(0.016);

  assert.equal(engine.levelSystem.encounterState, ENCOUNTER_STATES.TRAVEL);
  assert.equal(engine.entities.boss, null);
});

test('Hybrid Boss Spawn: kill target after minTravelDuration triggers BOSS_WARNING once and spawns boss after countdown', () => {
  const engine = createEngine();
  let warningCount = 0;
  let spawnCount = 0;
  engine.eventBus.on('boss:warning', () => { warningCount += 1; });
  engine.eventBus.on('boss:spawned', () => { spawnCount += 1; });

  engine.startGame({ visualMode: 'classic', gameType: 'campaign', difficulty: 'normal', levelNumber: 1 });
  engine.levelSystem.skipIntro();

  engine.levelSystem.levelKills = engine.levelSystem.currentLevel.killTarget;
  engine.levelSystem.elapsedTravelTime = engine.levelSystem.currentLevel.minTravelDuration;
  engine.update(0.016);

  assert.equal(engine.levelSystem.encounterState, ENCOUNTER_STATES.BOSS_WARNING);
  assert.equal(warningCount, 1);
  assert.ok(engine.levelSystem.warningTimer > 0, 'warningTimer must be initialized');
  assert.equal(engine.levelSystem.canSpawnRegularEnemies(), false);

  // Pause freezes warningTimer & travel timer
  const frozenWarning = engine.levelSystem.warningTimer;
  engine.pauseGame();
  engine.update(2.0);
  assert.equal(engine.levelSystem.warningTimer, frozenWarning, 'Pause must freeze warning countdown');

  // Resume and finish countdown
  engine.resumeGame();
  engine.update(3.1);
  engine.update(0.016);

  assert.equal(spawnCount, 1);
  assert.equal(warningCount, 1, 'Boss warning must trigger only once');
  assert.ok(engine.entities.boss);
});

test('Hybrid Boss Spawn: player with ZERO kills still encounters boss at maxTravelDuration', () => {
  const engine = createEngine();
  engine.startGame({ visualMode: 'modern', gameType: 'campaign', difficulty: 'normal', levelNumber: 1 });
  engine.levelSystem.skipIntro();

  assert.equal(engine.levelSystem.levelKills, 0);
  engine.levelSystem.elapsedTravelTime = engine.levelSystem.currentLevel.maxTravelDuration;
  engine.update(0.016);

  assert.equal(engine.levelSystem.encounterState, ENCOUNTER_STATES.BOSS_WARNING);
  assert.equal(engine.levelSystem.getTravelProgress(), 1);
});

test('Travel Progress Bar is monotonic, accurate, and never NaN even with zero killTarget', () => {
  const engine = createEngine();
  engine.startGame({ visualMode: 'classic', gameType: 'campaign', difficulty: 'normal', levelNumber: 1 });
  engine.levelSystem.skipIntro();

  const p0 = engine.levelSystem.getTravelProgress();
  assert.equal(Number.isFinite(p0), true);
  assert.equal(p0, 0);

  engine.levelSystem.elapsedTravelTime = 50; // 50/60 = 83% -> BOSS_APPROACH
  engine.update(0.016);
  const p1 = engine.levelSystem.getTravelProgress();
  assert.ok(p1 >= 0.8 && p1 < 1);
  assert.equal(engine.levelSystem.encounterState, ENCOUNTER_STATES.BOSS_APPROACH);

  // Even if killTarget were 0, must not produce NaN
  engine.levelSystem.currentLevel = { ...engine.levelSystem.currentLevel, killTarget: 0 };
  const pSafe = engine.levelSystem.getTravelProgress();
  assert.equal(Number.isFinite(pSafe), true);
});

test('Boss cannot be damaged before entering, and phase transition fires once without repeats', () => {
  const engine = createEngine();
  const phasesTriggered = [];
  engine.eventBus.on('boss:phase', ({ phaseInfo }) => phasesTriggered.push(phaseInfo.current));

  engine.startGame({ visualMode: 'modern', gameType: 'campaign', difficulty: 'normal', levelNumber: 1 });
  const boss = engine.spawnBoss(engine.levelSystem.currentLevel.boss);
  assert.equal(boss.entered, false);

  // Attempt damage before entering
  const initialHp = boss.hp;
  engine.combatSystem.handleProjectileHitBoss(
    new Projectile({ x: boss.x, y: boss.y, damage: 100, owner: 'player' }),
    boss,
    engine.state
  );
  assert.equal(boss.hp, initialHp, 'Boss must not take damage before entering arena');

  // Mark entered and deal damage across phase 2 threshold
  boss.entered = true;
  engine.combatSystem.handleProjectileHitBoss(
    new Projectile({ x: boss.x, y: boss.y, damage: boss.maxHp * 0.4, owner: 'player' }),
    boss,
    engine.state
  );
  assert.deepEqual(phasesTriggered, [2]);
  assert.equal(boss.getPhaseInfo().current, 2);
  assert.equal(boss.getPhaseInfo().total, 3);
  assert.ok(boss.getPhaseInfo().hpPercent >= 0 && boss.getPhaseInfo().hpPercent <= 100);

  // Minor damage within same phase must not re-trigger phase 2
  engine.combatSystem.handleProjectileHitBoss(
    new Projectile({ x: boss.x, y: boss.y, damage: 5, owner: 'player' }),
    boss,
    engine.state
  );
  assert.deepEqual(phasesTriggered, [2]);
});

test('AudioSystem switches to classic_boss and modern_boss BGM without duplicate timers', () => {
  class MockAudioContext {
    constructor() { this.currentTime = 0; this.state = 'running'; this.destination = {}; }
    resume() { return Promise.resolve(); }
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
      return { gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {} };
    }
  }

  const audio = new AudioSystem({ AudioContextCtor: MockAudioContext });
  assert.equal(audio.startMusic('classic'), true);
  assert.equal(audio.startMusic('classic_boss'), true);
  assert.equal(audio.currentMusicTheme, 'classic_boss');
  assert.equal(audio.startMusic('modern_boss'), true);
  assert.equal(audio.currentMusicTheme, 'modern_boss');
  assert.equal(audio.playPhaseTransition(), true);
  audio.stopMusic();
  assert.equal(audio._bgmTimer, null);
});
