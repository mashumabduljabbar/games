import test from 'node:test';
import assert from 'node:assert/strict';

import { BaseRenderer } from '../src/renderers/BaseRenderer.js';
import { GAME_CONFIG } from '../src/config/game.config.js';

test('v1.2.4: BaseRenderer.resize() uses uniform scaling (scaleX === scaleY) across portrait and wide landscape viewports', () => {
  const viewports = [
    [360, 800],
    [390, 844],
    [412, 915],
    [667, 375],
    [800, 360],
    [844, 390],
    [915, 412],
    [960, 432],
    [1024, 768],
    [1920, 1080],
  ];

  for (const [w, h] of viewports) {
    let lastTransform = null;
    const fakeCtx = {
      fillStyle: '',
      fillRect() {},
      setTransform(a, b, c, d, e, f) {
        lastTransform = { a, b, c, d, e, f };
      },
    };
    const fakeCanvas = {
      width: 0,
      height: 0,
      getContext: () => fakeCtx,
      getBoundingClientRect: () => ({ width: w, height: h }),
    };

    const renderer = new BaseRenderer(fakeCanvas, GAME_CONFIG);
    renderer.resize();

    assert.ok(lastTransform, `Transform must be set for ${w}x${h}`);
    assert.equal(lastTransform.a, lastTransform.d, `scaleX must equal scaleY at ${w}x${h}`);
    assert.ok(lastTransform.a > 0);
    assert.ok(lastTransform.e >= 0 && lastTransform.f >= 0);
  }
});
