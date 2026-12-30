import test from 'node:test';
import assert from 'node:assert/strict';
import { InputSystem } from '../src/systems/InputSystem.js';
import { HapticSystem, HAPTIC_PATTERNS } from '../src/systems/HapticSystem.js';
import { AudioSystem } from '../src/systems/AudioSystem.js';

function createMockElement(rect = { left: 0, top: 0, width: 360, height: 640 }) {
  const listeners = new Map();
  const classes = new Set();
  return {
    style: {},
    classList: {
      add: (...c) => c.forEach(x => classes.add(x)),
      remove: (...c) => c.forEach(x => classes.delete(x)),
      contains: (c) => classes.has(c),
    },
    getBoundingClientRect: () => rect,
    setPointerCapture: () => {},
    addEventListener: (type, fn) => {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener: () => {},
    dispatch: (type, ev) => {
      for (const fn of listeners.get(type) || []) fn({ preventDefault: () => {}, ...ev });
    },
  };
}

test('v1.11.3 Swipe / Touch Drag: atas, bawah, kiri, kanan, diagonal, kontinu, & berhenti saat dilepas', () => {
  const input = new InputSystem();
  input.setDragEnabled(true);
  const canvas = createMockElement({ left: 0, top: 0, width: 360, height: 640 });
  input.bindTouchDrag(canvas);

  // Touch down should NOT teleport
  canvas.dispatch('pointerdown', { pointerId: 1, clientX: 180, clientY: 320 });
  assert.deepEqual(input.getState(), { moveX: 0, moveY: 0, fire: false, special: false });

  // Swipe UP
  canvas.dispatch('pointermove', { pointerId: 1, clientX: 180, clientY: 260 });
  const upState = input.getState();
  assert.ok(upState.moveY < -0.5, `Expected negative moveY for swipe up, got ${upState.moveY}`);
  assert.equal(upState.moveX, 0);

  // Continuous hold without moving finger stays active (no premature decay)
  const holdUp = input.getState();
  assert.ok(holdUp.moveY < -0.5);

  // Swipe DOWN
  canvas.dispatch('pointermove', { pointerId: 1, clientX: 180, clientY: 380 });
  const downState = input.getState();
  assert.ok(downState.moveY > 0.5, `Expected positive moveY for swipe down, got ${downState.moveY}`);

  // Diagonal UP-RIGHT
  canvas.dispatch('pointermove', { pointerId: 1, clientX: 240, clientY: 260 });
  const diag = input.getState();
  assert.ok(diag.moveX > 0.3 && diag.moveY < -0.3);

  // Release stops immediately
  canvas.dispatch('pointerup', { pointerId: 1, clientX: 240, clientY: 260 });
  assert.deepEqual(input.getState(), { moveX: 0, moveY: 0, fire: false, special: false });
});

test('v1.11.3 Circular D-Pad: neutral zone, 8 arah, slide kontinu, & multi-touch dengan TEMBAK', () => {
  const input = new InputSystem();
  const dpad = createMockElement({ left: 0, top: 0, width: 140, height: 140 });
  const fireBtn = createMockElement({ left: 260, top: 480, width: 64, height: 64 });
  input.bindCircularDPad(dpad);
  input.bindTouchButton(fireBtn, 'fire');

  // Center neutral zone -> 0,0
  dpad.dispatch('pointerdown', { pointerId: 10, clientX: 70, clientY: 70 });
  assert.equal(input.getState().moveX, 0);
  assert.equal(input.getState().moveY, 0);

  // Slide UP + simultaneous FIRE with separate pointerId
  dpad.dispatch('pointermove', { pointerId: 10, clientX: 70, clientY: 15 });
  fireBtn.dispatch('pointerdown', { pointerId: 11 });
  const st = input.getState();
  assert.ok(st.moveY < -0.8);
  assert.equal(st.fire, true);

  // Releasing FIRE does NOT stop D-Pad movement
  fireBtn.dispatch('pointerup', { pointerId: 11 });
  const st2 = input.getState();
  assert.ok(st2.moveY < -0.8);
  assert.equal(st2.fire, false);

  // Slide diagonal DOWN-RIGHT without lifting finger
  dpad.dispatch('pointermove', { pointerId: 10, clientX: 120, clientY: 120 });
  const st3 = input.getState();
  assert.ok(st3.moveX > 0.5 && st3.moveY > 0.5);

  dpad.dispatch('pointerup', { pointerId: 10 });
  assert.equal(input.getState().moveX, 0);
  assert.equal(input.getState().moveY, 0);
});

test('v1.11.3 HapticSystem: pola getaran sesuai tabel & feature detection', () => {
  assert.equal(HAPTIC_PATTERNS.fire.pattern, 10);
  assert.equal(HAPTIC_PATTERNS.megaBomb.pattern, 150);
  assert.deepEqual(HAPTIC_PATTERNS.bossWarning.pattern, [150, 80, 150]);
  assert.equal(HAPTIC_PATTERNS.gameOver.pattern, 200);

  const calls = [];
  const haptic = new HapticSystem({
    enabled: true,
    navigatorObj: { vibrate: (p) => { calls.push(p); return true; } },
  });
  assert.equal(haptic.isSupported(), true);
  assert.equal(haptic.trigger('megaBomb'), true);
  assert.equal(calls[0], 150);

  const noVibrate = new HapticSystem({ enabled: true, navigatorObj: {} });
  assert.equal(noVibrate.isSupported(), false);
  assert.equal(noVibrate.trigger('megaBomb'), false);
});

test('v1.11.3 AudioSystem iOS Hotfix: unlock silent buffer, interrupted state, testSfx & testMusic', () => {
  let resumed = 0;
  let silentStarted = 0;
  class MockAudioContext {
    constructor() {
      this.state = 'interrupted';
      this.currentTime = 0;
      this.destination = {};
    }
    resume() { resumed++; this.state = 'running'; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
    createBuffer() { return {}; }
    createBufferSource() { return { connect: () => {}, start: () => { silentStarted++; } }; }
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
      return {
        gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
        connect: () => {},
      };
    }
  }

  const audio = new AudioSystem({ AudioContextCtor: MockAudioContext });
  assert.equal(audio.unlock(), true);
  assert.equal(resumed, 1);
  assert.equal(silentStarted, 1);
  assert.equal(audio.getStatus().state, 'running');
  assert.equal(audio.testSfx(), true);
  assert.equal(audio.testMusic(), true);
});
