import test from 'node:test';
import assert from 'node:assert/strict';

import { GAME_CONFIG } from '../src/config/game.config.js';
import { ClassicRenderer, LCD_THEMES } from '../src/renderers/ClassicRenderer.js';
import { AudioSystem } from '../src/systems/AudioSystem.js';
import { GameEngine } from '../src/core/GameEngine.js';

function createMockCanvas() {
  const calls = [];
  const ctx = {
    imageSmoothingEnabled: true,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    setTransform: () => {},
    save: () => {},
    restore: () => {},
    fillRect: (...args) => calls.push(['fillRect', ...args]),
    strokeRect: (...args) => calls.push(['strokeRect', ...args]),
    fillText: (...args) => calls.push(['fillText', ...args]),
  };
  return {
    width: 960,
    height: 540,
    getBoundingClientRect: () => ({ width: 960, height: 540 }),
    getContext: () => ctx,
    _ctx: ctx,
    _calls: calls,
  };
}

test('ClassicRenderer supports 3 LCD themes, disables smoothing, and renders explosions', () => {
  const canvas = createMockCanvas();
  const renderer = new ClassicRenderer(canvas, GAME_CONFIG, { theme: 'green' });
  assert.equal(renderer.theme.id, 'green');

  renderer.setTheme('bw');
  assert.equal(renderer.theme.id, 'bw');
  assert.equal(renderer.theme.bg, LCD_THEMES.bw.bg);

  renderer.setTheme('blue');
  assert.equal(renderer.theme.id, 'blue');

  const engine = new GameEngine({
    renderer,
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });
  engine.startGame();
  renderer.spawnExplosion(300, 200, 1);
  assert.equal(renderer.explosions.length, 1);

  engine.render();
  assert.equal(canvas._ctx.imageSmoothingEnabled, false, 'ClassicRenderer must disable image smoothing');
  assert.ok(canvas._calls.length > 0, 'ClassicRenderer should draw to canvas');

  renderer.updateBackground(0.5);
  assert.equal(renderer.explosions.length, 0, 'Expired explosions must be cleaned up');
});

test('AudioSystem uses a single AudioContext and respects mute setting', () => {
  let contextCreated = 0;
  let tonesStarted = 0;

  class MockAudioContext {
    constructor() {
      contextCreated += 1;
      this.currentTime = 0;
      this.state = 'running';
      this.destination = {};
    }
    createOscillator() {
      return {
        type: 'square',
        frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
        connect: () => {},
        start: () => { tonesStarted += 1; },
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

  const audio = new AudioSystem({ enabled: true, volume: 0.7, AudioContextCtor: MockAudioContext });
  assert.equal(audio.playShoot(), true);
  assert.equal(audio.playExplosion(), true);
  assert.equal(audio.playPowerUp(), true);
  assert.equal(contextCreated, 1, 'AudioSystem must reuse a single AudioContext');
  assert.ok(tonesStarted >= 5);

  audio.setEnabled(false);
  const before = tonesStarted;
  assert.equal(audio.playShoot(), false);
  assert.equal(tonesStarted, before, 'Muted AudioSystem must not play tones');
});
