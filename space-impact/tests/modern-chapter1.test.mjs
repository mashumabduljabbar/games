import test from 'node:test';
import assert from 'node:assert/strict';

import { GAME_CONFIG } from '../src/config/game.config.js';
import { MODERN_CHAPTER1_LEVELS } from '../src/levels/modern/chapter1.levels.js';
import { ModernRenderer } from '../src/renderers/ModernRenderer.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { GAME_STATES } from '../src/core/GameState.js';
import { Projectile } from '../src/entities/Projectile.js';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { AudioSystem } from '../src/systems/AudioSystem.js';

function createMockCanvas() {
  const calls = [];
  const ctx = {
    imageSmoothingEnabled: false,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    shadowColor: '',
    shadowBlur: 0,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    setTransform: () => {},
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    ellipse: () => {},
    fill: () => calls.push('fill'),
    stroke: () => calls.push('stroke'),
    fillRect: () => calls.push('fillRect'),
    strokeRect: () => calls.push('strokeRect'),
    fillText: () => calls.push('fillText'),
    roundRect: () => {},
    createLinearGradient: () => ({ addColorStop: () => {} }),
  };
  return {
    width: 960,
    height: 540,
    getBoundingClientRect: () => ({ width: 960, height: 540 }),
    getContext: () => ctx,
    _calls: calls,
  };
}

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('Modern Chapter I defines 3 distinct levels (Jotunheim, Sakaar, Counter-Earth) and 3 multi-phase bosses', () => {
  assert.equal(MODERN_CHAPTER1_LEVELS.length, 3);
  assert.deepEqual(
    MODERN_CHAPTER1_LEVELS.map((l) => l.location),
    ['Jotunheim', 'Sakaar', 'Counter-Earth']
  );

  for (const lv of MODERN_CHAPTER1_LEVELS) {
    assert.equal(lv.boss.phases.length, 3, `${lv.location} boss must have 3 phases`);
    assert.ok(lv.hazardType, `${lv.location} must define an environmental hazard`);
    assert.ok(lv.boss.bossStyle, `${lv.location} boss must define a distinct bossStyle`);
  }
});

test('ModernRenderer supports graphics quality levels, particle caps, screen shake, and renders Chapter I', () => {
  const canvas = createMockCanvas();
  const renderer = new ModernRenderer(canvas, GAME_CONFIG, { quality: 'low', screenShake: true });

  renderer.spawnExplosion(300, 200, '#f97316', 100);
  assert.ok(renderer.particles.length <= 36, 'Low quality must cap particles at 36');

  renderer.setQuality('high');
  renderer.spawnExplosion(300, 200, '#38bdf8', 50);
  assert.ok(renderer.particles.length > 36);

  renderer.setScreenShake(false);
  renderer.triggerShake(10, 0.5);
  assert.equal(renderer.shakeTimer, 0, 'Disabled screenShake must not shake');

  const engine = new GameEngine({
    renderer,
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });
  engine.startGame({ visualMode: 'modern', gameType: 'campaign', difficulty: 'normal', levelNumber: 1 });
  engine.render();
  assert.ok(canvas._calls.length > 0, 'ModernRenderer should render to canvas');
});

test('Modern Chapter I progression from Level 1 to Level 3 completes Chapter I and supports intro skip', () => {
  const engine = new GameEngine({
    random: () => 0.99,
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });

  const completed = [];
  engine.eventBus.on('level:completed', ({ levelNumber }) => completed.push(levelNumber));

  engine.startGame({ visualMode: 'modern', gameType: 'campaign', difficulty: 'normal', levelNumber: 1 });
  assert.equal(engine.levelSystem.isIntroActive(), true);
  assert.equal(engine.levelSystem.skipIntro(), true);
  assert.equal(engine.levelSystem.isIntroActive(), false);

  for (let lv = 1; lv <= 3; lv += 1) {
    engine.levelSystem.skipIntro();
    engine.levelSystem.elapsedTravelTime = engine.levelSystem.currentLevel.minTravelDuration;
    engine.levelSystem.levelKills = engine.levelSystem.currentLevel.killTarget;
    engine.update(0.016); // BOSS_WARNING
    engine.update(3.1);   // finishes countdown
    engine.update(0.016); // spawns boss

    assert.ok(engine.entities.boss, `Modern Level ${lv} boss must spawn`);
    const boss = engine.entities.boss;
    boss.entered = true;
    engine.combatSystem.handleProjectileHitBoss(
      new Projectile({ x: boss.x, y: boss.y, damage: boss.maxHp + 50, owner: 'player' }),
      boss,
      engine.state
    );
    engine.entities.cleanup();

    if (lv < 3) {
      engine.update(2.3); // clear -> WARP_JUMP
      engine.levelSystem.skipIntro(); // skip warp -> next level
    }
  }

  assert.deepEqual(completed, [1, 2, 3]);
  assert.equal(engine.state.current, GAME_STATES.PLAYING);
});

test('Modern storage progress & high scores stay isolated from Classic Mode', () => {
  const mem = createMemoryStorage();
  const storage = new StorageSystem(mem);

  storage.completeCampaignLevel('modern', 'normal', 1, 3);
  assert.equal(storage.getCampaignProgress('modern', 'normal').unlockedLevel, 2);
  assert.equal(storage.getCampaignProgress('classic', 'normal').unlockedLevel, 1);

  storage.recordRun({ visualMode: 'modern', gameType: 'campaign', difficulty: 'normal', score: 4200 });
  assert.equal(storage.getBestScore('modern', 'campaign', 'normal'), 4200);
  assert.equal(storage.getBestScore('classic', 'campaign', 'normal'), 0);

  storage.completeCampaignLevel('modern', 'normal', 15, 15);
  assert.ok(storage.data.achievements.modern_campaign_complete);
});

test('AudioSystem switches Modern themes cleanly without duplicate BGM timers', () => {
  class MockAudioContext {
    constructor() { this.currentTime = 0; this.state = 'running'; this.destination = {}; }
    resume() { return Promise.resolve(); }
    createOscillator() {
      return {
        type: 'sine',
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
  assert.equal(audio.startMusic('jotunheim'), true);
  const firstTimer = audio._bgmTimer;
  assert.equal(audio.startMusic('sakaar'), true);
  assert.notEqual(audio._bgmTimer, firstTimer, 'Switching themes must replace previous BGM timer');
  assert.equal(audio.currentMusicTheme, 'sakaar');
  audio.stopMusic();
  assert.equal(audio._bgmTimer, null);
});
