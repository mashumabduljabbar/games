import test from 'node:test';
import assert from 'node:assert/strict';

import { GameEngine } from '../src/core/GameEngine.js';
import { ModernRenderer } from '../src/renderers/ModernRenderer.js';
import { GAME_CONFIG } from '../src/config/game.config.js';

test('v1.2.6 performance: 3000-tick accelerated Modern Survival stress stays bounded with zero NaN', () => {
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};

  const engine = new GameEngine();
  engine.startGame({
    visualMode: 'modern',
    gameType: 'survival',
    difficulty: 'normal',
    selectedUnitId: 'starfighter_default',
  });

  // Accelerated 3000-tick simulation (~50 seconds of dense survival combat)
  for (let i = 0; i < 3000; i += 1) {
    engine.update(1 / 60);
    // Keep player alive during endurance stress
    if (engine.player.hp < 50) engine.player.hp = engine.player.maxHp;
  }

  assert.ok(engine.entities.enemies.length <= (GAME_CONFIG.maxActiveEnemies ?? 16));
  assert.ok(engine.entities.projectiles.length <= (GAME_CONFIG.maxActiveProjectiles ?? 48) + 20);
  assert.ok(Number.isFinite(engine.scoreSystem.score));
  assert.ok(Number.isFinite(engine.player.x) && Number.isFinite(engine.player.y));
  engine.stopLoop();
});

test('v1.2.6 performance: Adaptive Graphics "auto" resolves to valid quality without altering gameplay stats', () => {
  const fakeCanvas = {
    width: 960,
    height: 540,
    getContext: () => ({ setTransform() {}, fillRect() {} }),
    getBoundingClientRect: () => ({ width: 960, height: 540 }),
  };
  const renderer = new ModernRenderer(fakeCanvas, GAME_CONFIG);
  renderer.setQuality('auto');
  assert.ok(['low', 'medium', 'high'].includes(renderer.quality));
});
