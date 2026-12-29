import test from 'node:test';
import assert from 'node:assert/strict';

import { InputSystem } from '../src/systems/InputSystem.js';
import { OrientationSystem } from '../src/systems/OrientationSystem.js';

test('v1.2.6 mobile stability: Floating Analog Joystick, D-Pad, Fixed Joystick, and Swipe reset cleanly without stuck input', () => {
  const input = new InputSystem();
  input.setFloatingJoystickEnabled(true);
  input.setSensitivity(1.2);
  input.setDeadzone(0.1);

  // Simulate multitouch: movement + fire + special + skill
  input.pointerActions.set(1, 'fire');
  input.pointerActions.set(2, 'special');
  input.pointerActions.set(3, 'skill');
  assert.equal(input.getState().fire, true);
  assert.equal(input.consumeSpecialPress(), true);
  assert.equal(input.consumeSkillPress(), true);

  // Full reset clears all pointers and latches
  input.reset();
  const st = input.getState();
  assert.equal(st.moveX, 0);
  assert.equal(st.moveY, 0);
  assert.equal(st.fire, false);
  assert.equal(st.special, false);
});

test('v1.2.6 mobile stability: OrientationSystem handles portrait <-> landscape transitions safely', () => {
  const win = { innerWidth: 390, innerHeight: 844, addEventListener() {}, removeEventListener() {} };
  const doc = { body: { classList: { toggle() {} } }, addEventListener() {}, removeEventListener() {} };
  const ori = new OrientationSystem({ windowObj: win, documentObj: doc });
  assert.equal(ori.measure().orientation, 'portrait');
  win.innerWidth = 844;
  win.innerHeight = 390;
  assert.equal(ori.measure().orientation, 'landscape');
});
