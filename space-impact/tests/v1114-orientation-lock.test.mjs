import test from 'node:test';
import assert from 'node:assert/strict';
import { OrientationSystem } from '../src/systems/OrientationSystem.js';
import { InputSystem } from '../src/systems/InputSystem.js';

test('v1.11.4 OrientationSystem: Native Landscape Lock & Unlock', async () => {
  let lockedTo = null;
  let unlocked = false;
  const mockWin = {
    innerWidth: 844,
    innerHeight: 390,
    screen: {
      orientation: {
        lock: async (mode) => { lockedTo = mode; },
        unlock: () => { unlocked = true; },
      },
    },
  };
  const ori = new OrientationSystem({ windowObj: mockWin, documentObj: {} });
  const res = await ori.applyOrientationPreference('landscape');
  assert.equal(res.ok, true);
  assert.equal(res.lockMode, 'native');
  assert.equal(lockedTo, 'landscape');
  assert.equal(ori.getLockStatusLabel(), 'Kunci Landscape (Native)');

  const resAuto = await ori.applyOrientationPreference('auto');
  assert.equal(resAuto.lockMode, 'none');
  assert.equal(unlocked, true);
});

test('v1.11.4 OrientationSystem: Virtual Landscape fallback saat Native Lock ditolak (iOS Safari)', async () => {
  const classes = new Set();
  const mockWin = {
    innerWidth: 390,
    innerHeight: 844,
    screen: {
      orientation: {
        lock: async () => { throw new Error('NotSupportedError'); },
      },
    },
  };
  const mockDoc = {
    body: {
      classList: {
        toggle: (cls, flag) => { if (flag) classes.add(cls); else classes.delete(cls); },
      },
    },
  };

  const ori = new OrientationSystem({ windowObj: mockWin, documentObj: mockDoc });
  const res = await ori.applyOrientationPreference('landscape');
  assert.equal(res.ok, true);
  assert.equal(res.lockMode, 'virtual');
  assert.equal(ori.state.virtualLandscape, true);
  assert.equal(ori.state.virtualRotationDegrees, 90);
  assert.equal(ori.getLockStatusLabel(), 'Virtual Landscape');
  assert.equal(classes.has('is-virtual-landscape'), true);
});

test('v1.11.4 InputSystem: transformasi koordinat sentuhan pada Virtual Landscape (90 deg)', () => {
  const input = new InputSystem();
  input.setVirtualRotationDegrees(90);

  // Screen swipe +Y (down on portrait phone) becomes visual +X (right in rotated landscape)
  const rightVec = input.computeAnalogVector(0, 50, 50);
  assert.ok(rightVec.x > 0.9 && Math.abs(rightVec.y) < 0.05);

  // Screen swipe +X (right on portrait phone) becomes visual -Y (up in rotated landscape)
  const upVec = input.computeAnalogVector(50, 0, 50);
  assert.ok(upVec.y < -0.9 && Math.abs(upVec.x) < 0.05);
});
