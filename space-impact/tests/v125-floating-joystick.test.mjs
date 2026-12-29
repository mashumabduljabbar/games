import test from 'node:test';
import assert from 'node:assert/strict';
import { InputSystem } from '../src/systems/InputSystem.js';

function createMockElement(rect = { left: 0, top: 0, width: 400, height: 300 }) {
  const listeners = new Map();
  const classes = new Set();
  return {
    style: {},
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c),
    },
    getBoundingClientRect: () => rect,
    setPointerCapture: () => {},
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatch(type, event) {
      for (const fn of listeners.get(type) || []) fn(event);
    },
  };
}

test('v1.2.5 Floating Joystick: 360-degree normalized vector, deadzone, diagonal cap, and clean release', () => {
  const input = new InputSystem();
  input.setFloatingJoystickEnabled(true);
  input.setDeadzone(0.1);
  input.setSensitivity(1.0);
  input.setJoystickMaxRadius(50);

  const zone = createMockElement();
  const base = createMockElement();
  const knob = createMockElement();
  input.bindFloatingJoystick(zone, base, knob);

  // Touch down at (120, 150)
  zone.dispatch('pointerdown', { pointerId: 1, clientX: 120, clientY: 150, preventDefault() {} });
  assert.equal(base.classList.contains('is-active'), true);
  assert.equal(base.style.left, '120px');
  assert.equal(base.style.top, '150px');

  // Inside deadzone (3px < 5px) -> zero vector
  zone.dispatch('pointermove', { pointerId: 1, clientX: 123, clientY: 150, preventDefault() {} });
  assert.deepEqual(input.getState(), { moveX: 0, moveY: 0, fire: false, special: false });

  // Diagonal pull beyond max radius -> magnitude must be <= 1.0 (normalized)
  zone.dispatch('pointermove', { pointerId: 1, clientX: 220, clientY: 250, preventDefault() {} });
  const diag = input.getState();
  const mag = Math.hypot(diag.moveX, diag.moveY);
  assert.ok(diag.moveX > 0.65 && diag.moveY > 0.65, 'Diagonal components should be positive');
  assert.ok(mag <= 1.0001, `Diagonal speed must be normalized <= 1.0, got ${mag}`);

  // Pointer cancel / release -> returns to zero cleanly
  zone.dispatch('pointercancel', { pointerId: 1, preventDefault() {} });
  assert.equal(base.classList.contains('is-active'), false);
  assert.deepEqual(input.getState(), { moveX: 0, moveY: 0, fire: false, special: false });
  input.destroy();
});

test('v1.2.5 Floating Joystick: multitouch movement + simultaneous fire/bomb/skill using separate pointerIds', () => {
  const input = new InputSystem();
  input.setFloatingJoystickEnabled(true);
  input.setJoystickMaxRadius(50);

  const zone = createMockElement();
  const base = createMockElement();
  const knob = createMockElement();
  const fireBtn = createMockElement();
  const bombBtn = createMockElement();

  input.bindFloatingJoystick(zone, base, knob);
  input.bindTouchButton(fireBtn, 'fire');
  input.bindTouchButton(bombBtn, 'special');

  // Thumb 1 moves joystick right
  zone.dispatch('pointerdown', { pointerId: 10, clientX: 100, clientY: 100, preventDefault() {} });
  zone.dispatch('pointermove', { pointerId: 10, clientX: 150, clientY: 100, preventDefault() {} });

  // Thumb 2 presses Fire, Thumb 3 presses Bomb
  fireBtn.dispatch('pointerdown', { pointerId: 20, preventDefault() {} });
  bombBtn.dispatch('pointerdown', { pointerId: 30, preventDefault() {} });

  const state = input.getState();
  assert.ok(state.moveX > 0.9);
  assert.equal(state.fire, true);
  assert.equal(state.special, true);

  // Release fire button only -> movement continues uninterrupted
  fireBtn.dispatch('pointerup', { pointerId: 20, preventDefault() {} });
  const state2 = input.getState();
  assert.ok(state2.moveX > 0.9);
  assert.equal(state2.fire, false);

  // Reset clears everything cleanly
  input.reset();
  assert.deepEqual(input.getState(), { moveX: 0, moveY: 0, fire: false, special: false });
  input.destroy();
});
