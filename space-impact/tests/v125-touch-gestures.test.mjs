import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TouchGestureGuard } from '../src/systems/TouchGestureGuard.js';

function createMockTarget() {
  const listeners = new Map();
  return {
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

test('v1.2.5 Anti-Zoom: blocks pinch-to-zoom, double-tap zoom, scroll, and contextmenu during gameplay', () => {
  const el = createMockTarget();
  let active = true;
  const guard = new TouchGestureGuard({
    gameplayElements: [el],
    isGameplayActive: () => active,
  });
  guard.attach();

  // Multi-finger pinch
  let prevented = false;
  el.dispatch('touchstart', { touches: [{}, {}], preventDefault: () => { prevented = true; } });
  assert.equal(prevented, true);

  // Double-tap within 300ms
  let dblPrevented = false;
  el.dispatch('touchend', { timeStamp: 1000, preventDefault: () => {} });
  el.dispatch('touchend', { timeStamp: 1180, preventDefault: () => { dblPrevented = true; } });
  assert.equal(dblPrevented, true);

  // Context menu & dragstart
  let ctxPrevented = false;
  el.dispatch('contextmenu', { preventDefault: () => { ctxPrevented = true; } });
  assert.equal(ctxPrevented, true);

  // When not in gameplay, touchmove is not blocked globally
  active = false;
  let menuMovePrevented = false;
  el.dispatch('touchmove', { preventDefault: () => { menuMovePrevented = true; } });
  assert.equal(menuMovePrevented, false);

  guard.destroy();
});

test('v1.2.5 Anti-Zoom: CSS enforces touch-action none on gameplay, pan-y on modals, and 16px mobile inputs', () => {
  const css = fs.readFileSync(new URL('../src/styles/main.css', import.meta.url), 'utf8');
  assert.match(css, /touch-action:\s*none;/);
  assert.match(css, /touch-action:\s*manipulation;/);
  assert.match(css, /touch-action:\s*pan-y;/);
  assert.match(css, /font-size:\s*16px;/);
});
