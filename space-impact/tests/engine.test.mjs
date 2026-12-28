import test from 'node:test';
import assert from 'node:assert/strict';

import { GAME_CONFIG } from '../src/config/game.config.js';
import { GameLoop } from '../src/core/GameLoop.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { GAME_STATES } from '../src/core/GameState.js';
import { Player } from '../src/entities/Player.js';
import { Enemy } from '../src/entities/Enemy.js';
import { Projectile } from '../src/entities/Projectile.js';
import { InputSystem } from '../src/systems/InputSystem.js';

test('GameLoop runs and prevents double loop', () => {
  let scheduled = [];
  let updates = 0;
  let renders = 0;
  let fakeNow = 0;

  const loop = new GameLoop({
    onUpdate: () => { updates += 1; },
    onRender: () => { renders += 1; },
    raf: (cb) => {
      scheduled.push(cb);
      return scheduled.length;
    },
    cancelRaf: () => {},
    now: () => fakeNow,
  });

  assert.equal(loop.start(), true);
  assert.equal(loop.start(), false, 'Second start() must not spawn a duplicate loop');
  assert.equal(scheduled.length, 1);

  fakeNow = 16;
  scheduled[0](16);
  assert.equal(updates, 1);
  assert.equal(renders, 1);
  assert.equal(loop.stop(), true);
  assert.equal(loop.stop(), false);
});

test('Player movement respects bounds and normalizes diagonal speed', () => {
  const bounds = { width: GAME_CONFIG.logicalWidth, height: GAME_CONFIG.logicalHeight };
  const dt = 0.1;

  // Horizontal distance
  const p1 = new Player(GAME_CONFIG.player, GAME_CONFIG.projectile);
  const startX = p1.x;
  p1.update(dt, { moveX: 1, moveY: 0, fire: false }, bounds);
  const horizDist = Math.hypot(p1.x - startX, p1.y - GAME_CONFIG.player.startY);

  // Diagonal distance
  const p2 = new Player(GAME_CONFIG.player, GAME_CONFIG.projectile);
  p2.update(dt, { moveX: 1, moveY: 1, fire: false }, bounds);
  const diagDist = Math.hypot(p2.x - GAME_CONFIG.player.startX, p2.y - GAME_CONFIG.player.startY);

  assert.ok(
    Math.abs(horizDist - diagDist) < 0.001,
    `Diagonal distance (${diagDist}) should match orthogonal distance (${horizDist})`
  );

  // Bounds clamping
  const p3 = new Player(GAME_CONFIG.player, GAME_CONFIG.projectile);
  p3.update(10, { moveX: -1, moveY: -1, fire: false }, bounds);
  assert.ok(p3.x >= p3.width / 2 + p3.padding);
  assert.ok(p3.y >= p3.height / 2 + p3.padding);

  p3.update(10, { moveX: 1, moveY: 1, fire: false }, bounds);
  assert.ok(p3.x <= bounds.width - p3.width / 2 - p3.padding);
  assert.ok(p3.y <= bounds.height - p3.height / 2 - p3.padding);
});

test('Player blaster respects delta-time fire cooldown', () => {
  const bounds = { width: GAME_CONFIG.logicalWidth, height: GAME_CONFIG.logicalHeight };
  const player = new Player(GAME_CONFIG.player, GAME_CONFIG.projectile);
  const fired = [];

  player.update(0.016, { moveX: 0, moveY: 0, fire: true }, bounds, (p) => fired.push(p));
  assert.equal(fired.length, 1);

  // Still on cooldown
  player.update(0.05, { moveX: 0, moveY: 0, fire: true }, bounds, (p) => fired.push(p));
  assert.equal(fired.length, 1);

  // After cooldown elapses
  player.update(GAME_CONFIG.player.fireCooldown, { moveX: 0, moveY: 0, fire: true }, bounds, (p) => fired.push(p));
  assert.equal(fired.length, 2);
});

test('Enemy spawns, moves right-to-left, and is cleaned up off-screen', () => {
  const engine = new GameEngine({
    random: () => 0.5,
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });
  engine.startGame();

  // Trigger spawn
  engine.update(0.5);
  assert.equal(engine.entities.enemies.length, 1);
  const enemy = engine.entities.enemies[0];
  const initialX = enemy.x;

  engine.update(0.1);
  assert.ok(enemy.x < initialX, 'Enemy should move right-to-left');

  // Move enemy far past left edge and verify cleanup
  enemy.x = -200;
  engine.update(0.016);
  assert.equal(engine.entities.enemies.length, 0, 'Off-screen enemy must be cleaned up');
});

test('Collision: projectile destroys enemy and player collision triggers game over', () => {
  const engine = new GameEngine({
    random: () => 0.5,
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });
  engine.startGame();
  engine.spawnTimer = 99; // pause auto-spawn for deterministic test

  const enemy = new Enemy({ x: 300, y: 270, width: 40, height: 30, speed: 0 });
  const proj = new Projectile({ x: 300, y: 270, width: 18, height: 6, speed: 0, owner: 'player' });
  engine.entities.addEnemy(enemy);
  engine.entities.addProjectile(proj);

  engine.update(0.016);
  assert.equal(engine.state.hits, 1);
  assert.equal(engine.entities.enemies.length, 0);
  assert.equal(engine.entities.projectiles.length, 0);

  // Now collide enemy with player on last life & low HP to verify fatal collision
  engine.player.lives = 1;
  engine.player.hp = 10;
  const hazard = new Enemy({
    x: engine.player.x,
    y: engine.player.y,
    width: 40,
    height: 30,
    speed: 0,
  });
  engine.entities.addEnemy(hazard);

  engine.update(0.016);
  assert.equal(engine.state.current, GAME_STATES.GAME_OVER);
  assert.equal(engine.player.active, false);
});

test('InputSystem supports multitouch and resets cleanly', () => {
  const input = new InputSystem();

  // Simulate two simultaneous pointers (pointer 1 moving right, pointer 2 firing)
  input.pointerActions.set(1, 'right');
  input.pointerActions.set(2, 'fire');

  const state = input.getState();
  assert.equal(state.moveX, 1);
  assert.equal(state.moveY, 0);
  assert.equal(state.fire, true);

  // Reset on blur/visibility loss
  input.reset();
  const resetState = input.getState();
  assert.equal(resetState.moveX, 0);
  assert.equal(resetState.moveY, 0);
  assert.equal(resetState.fire, false);
});
