import test from 'node:test';
import assert from 'node:assert/strict';
import { InputSystem } from '../src/systems/InputSystem.js';
import { OrientationSystem } from '../src/systems/OrientationSystem.js';

test('v1.9.0 RC mobile controls: InputSystem analog vector & reset and OrientationSystem portrait detection', () => {
  const input = new InputSystem();
  const vec = input.computeAnalogVector(40, -30, 50);
  assert.ok(Math.hypot(vec.x, vec.y) <= 1.001);
  input.reset();
  const s = input.getState();
  assert.equal(s.fire, false);
  assert.equal(s.special, false);

  const orient = new OrientationSystem({ windowObj: { innerWidth: 390, innerHeight: 844, addEventListener() {}, removeEventListener() {} } });
  assert.equal(orient.measure().orientation, 'portrait');
});
