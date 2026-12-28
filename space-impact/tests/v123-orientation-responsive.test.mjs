import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { OrientationSystem } from '../src/systems/OrientationSystem.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { GAME_STATES } from '../src/core/GameState.js';
import { StorageSystem } from '../src/systems/StorageSystem.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('v1.2.3: OrientationSystem accurately detects portrait and landscape across all 9 target viewports', () => {
  const viewports = [
    [320, 568, 'portrait'],
    [360, 800, 'portrait'],
    [390, 844, 'portrait'],
    [412, 915, 'portrait'],
    [844, 390, 'landscape'],
    [915, 412, 'landscape'],
    [1024, 768, 'landscape'],
    [768, 1024, 'portrait'],
    [1920, 1080, 'landscape'],
  ];

  for (const [w, h, expected] of viewports) {
    const ori = new OrientationSystem({
      windowObj: { innerWidth: w, innerHeight: h, addEventListener() {}, removeEventListener() {} },
      documentObj: { body: { classList: { toggle() {} } }, addEventListener() {}, removeEventListener() {} },
    });
    const st = ori.measure();
    assert.equal(st.orientation, expected, `Expected ${w}x${h} to be ${expected}`);
    assert.equal(st.isPortrait, expected === 'portrait');
    assert.equal(st.isLandscape, expected === 'landscape');
  }
});

test('v1.2.3: Orientation transition preserves active gameplay & pause state without resetting HP, score, or Boss Rush', () => {
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};

  const engine = new GameEngine();
  engine.startGame({
    visualMode: 'modern',
    gameType: 'bossRush',
    difficulty: 'normal',
  });
  engine.player.hp = 65;
  engine.player.bombs = 2;
  engine.scoreSystem.score = 15400;
  engine.pauseGame();
  assert.equal(engine.state.is(GAME_STATES.PAUSED), true);

  let resizeCalled = false;
  const fakeWin = {
    innerWidth: 390,
    innerHeight: 844,
    addEventListener() {},
    removeEventListener() {},
  };
  const ori = new OrientationSystem({
    windowObj: fakeWin,
    documentObj: { body: { classList: { toggle() {} } }, addEventListener() {}, removeEventListener() {} },
    onChange: () => {
      resizeCalled = true;
    },
  });

  // Simulate rotating portrait -> landscape
  fakeWin.innerWidth = 844;
  fakeWin.innerHeight = 390;
  ori._notify();

  assert.equal(resizeCalled, true);
  assert.equal(ori.state.orientation, 'landscape');
  // Game state completely preserved!
  assert.equal(engine.state.is(GAME_STATES.PAUSED), true);
  assert.equal(engine.player.hp, 65);
  assert.equal(engine.player.bombs, 2);
  assert.equal(engine.scoreSystem.score, 15400);
  assert.equal(engine.bossRush.active, true);
  engine.stopLoop();
});

test('v1.2.3: manifest.webmanifest allows auto-rotation ("orientation": "any") and StorageSystem persists orientationPreference', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.orientation, 'any');

  const map = new Map();
  const mem = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
  const storage = new StorageSystem(mem);
  assert.equal(storage.getSettings().orientationPreference, 'auto');
  storage.updateSettings({ orientationPreference: 'landscape' });
  assert.equal(new StorageSystem(mem).getSettings().orientationPreference, 'landscape');
});
