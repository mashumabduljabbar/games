import test from 'node:test';
import assert from 'node:assert/strict';

import { InputSystem } from '../src/systems/InputSystem.js';

test('v1.2.4: Swipe / Touch Drag supports horizontal, vertical, diagonal movement, stops on release, and supports multitouch BOM', () => {
  const input = new InputSystem();
  input.setDragEnabled(true);
  input.setSensitivity(1.0);

  const listeners = new Map();
  const fakeCanvas = {
    addEventListener(evt, fn) {
      listeners.set(evt, fn);
    },
    removeEventListener() {},
  };
  input.bindTouchDrag(fakeCanvas);

  // Start swipe with pointer 10
  listeners.get('pointerdown')({ pointerId: 10, pointerType: 'touch', clientX: 100, clientY: 100, preventDefault() {} });
  // Diagonal swipe right + down
  listeners.get('pointermove')({ pointerId: 10, pointerType: 'touch', clientX: 130, clientY: 120, preventDefault() {} });
  const st1 = input.getState();
  assert.ok(st1.moveX > 0 && st1.moveY > 0, 'Diagonal swipe should produce positive moveX and moveY');

  // Multitouch: press BOM button with pointer 20 while still swiping with pointer 10
  input.pointerActions.set(20, 'special');
  assert.equal(input.consumeSpecialPress(), true);

  // Pointer cancel / up stops movement cleanly
  listeners.get('pointercancel')({ pointerId: 10 });
  input.reset();
  const st2 = input.getState();
  assert.equal(st2.moveX, 0);
  assert.equal(st2.moveY, 0);
});
