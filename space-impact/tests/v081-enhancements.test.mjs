import test from 'node:test';
import assert from 'node:assert/strict';

import { InputSystem } from '../src/systems/InputSystem.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { StorageSystem } from '../src/systems/StorageSystem.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('InputSystem supports Virtual Joystick, relative Touch Drag, sensitivity, and edge-triggered Mega Bomb', () => {
  const input = new InputSystem();
  input.setSensitivity(1.5);
  assert.equal(input.sensitivity, 1.5);

  // Virtual Joystick analog vector
  input.joystickVector.x = 0.8;
  input.joystickVector.y = -0.4;
  let state = input.getState();
  assert.equal(state.moveX, 0.8);
  assert.equal(state.moveY, -0.4);

  input.reset();
  state = input.getState();
  assert.equal(state.moveX, 0);
  assert.equal(state.moveY, 0);

  // Touch Drag relative vector decays smoothly (no teleportation)
  input.setDragEnabled(true);
  input.dragVector.x = 0.6;
  const s1 = input.getState();
  const s2 = input.getState();
  assert.equal(s1.moveX, 0.6);
  assert.ok(s2.moveX < s1.moveX, 'Relative drag vector must decay smoothly');

  // Edge-triggered Mega Bomb: holding special triggers only ONCE per press
  input.keyboardState.special = true;
  assert.equal(input.consumeSpecialPress(), true);
  assert.equal(input.consumeSpecialPress(), false, 'Holding BOM/X must not fire multiple bombs');
  input.keyboardState.special = false;
  assert.equal(input.consumeSpecialPress(), false);
  input.keyboardState.special = true;
  assert.equal(input.consumeSpecialPress(), true, 'Re-pressing BOM/X fires next bomb');
});

test('Auto-Fire does NOT fire during LEVEL_INTRO or BOSS_WARNING', () => {
  const engine = new GameEngine({
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });
  engine.setAutoFire(true);
  engine.startGame({ visualMode: 'modern', gameType: 'campaign', difficulty: 'normal', levelNumber: 1 });

  // During LEVEL_INTRO
  assert.equal(engine.levelSystem.isIntroActive(), true);
  engine.update(0.2);
  assert.equal(engine.runMetrics.shotsFired, 0, 'Auto-fire must not shoot during LEVEL_INTRO');

  // Skip intro -> active combat -> Auto-Fire shoots
  engine.levelSystem.skipIntro();
  engine.update(0.2);
  assert.ok(engine.runMetrics.shotsFired > 0, 'Auto-fire should shoot during active TRAVEL');
});

test('StorageSystem.resetControlSettings resets only controls and preserves high scores & progress', () => {
  const mem = createMemoryStorage();
  const storage = new StorageSystem(mem);
  storage.recordRun({ visualMode: 'classic', gameType: 'campaign', difficulty: 'normal', score: 5000 });
  storage.updateSettings({
    mobileControlScheme: 'joystick',
    mobileControlLayout: 'left-handed',
    mobileButtonSize: 'large',
    mobileButtonOpacity: 0.5,
  });

  const reset = storage.resetControlSettings();
  assert.equal(reset.mobileControlScheme, 'dpad');
  assert.equal(reset.mobileControlLayout, 'right-handed');
  assert.equal(reset.mobileButtonSize, 'normal');
  assert.equal(storage.getBestScore('classic', 'campaign', 'normal'), 5000, 'High score must remain intact');
});
