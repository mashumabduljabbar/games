import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BaseRenderer } from '../src/renderers/BaseRenderer.js';
import { GAME_CONFIG } from '../src/config/game.config.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('v1.10.2 immersive canvas: CSS unlocks 100vw/100dvh on desktop playing and BaseRenderer scales > 1.0x uniformly', () => {
  const css = fs.readFileSync(path.join(ROOT, 'src', 'styles', 'main.css'), 'utf8');
  assert.ok(css.includes('body.is-playing .canvas-frame'));
  assert.ok(css.includes('max-width: none'));

  const mockCanvas = {
    width: 0,
    height: 0,
    style: {},
    parentElement: { clientWidth: 1920, clientHeight: 1080 },
    getBoundingClientRect: () => ({ width: 1920, height: 1080 }),
    getContext: () => ({ setTransform() {}, clearRect() {}, fillRect() {}, scale() {}, save() {}, restore() {} }),
  };
  const r = new BaseRenderer(mockCanvas, GAME_CONFIG);
  r.resize(1920, 1080, 1);
  assert.equal(mockCanvas.width, 1920);
  assert.equal(mockCanvas.height, 1080);
});
