import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MODERN_ASSETS_MANIFEST } from '../src/config/assets.config.js';
import { ModernRenderer, ENVIRONMENT_THEME_MAP } from '../src/renderers/ModernRenderer.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { GAME_STATES } from '../src/core/GameState.js';
import { GAME_CONFIG } from '../src/config/game.config.js';

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test('v1.10.9 All 24 cosmic environment PNG assets exist locally, are valid PNGs, and are precached in sw.js', () => {
  const entries = Object.entries(MODERN_ASSETS_MANIFEST.environments || {});
  assert.equal(entries.length, 24, 'Must register all 24 cosmic environment PNGs');
  const sw = fs.readFileSync(path.resolve('sw.js'), 'utf8');
  for (const [id, relPath] of entries) {
    const abs = path.resolve(relPath.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Missing environment PNG for ${id}: ${abs}`);
    const header = fs.readFileSync(abs).subarray(0, 8);
    assert.ok(header.equals(PNG_SIG), `Invalid PNG signature for ${id}`);
    assert.ok(sw.includes(relPath), `sw.js must precache ${relPath}`);
  }
  assert.equal(Object.keys(ENVIRONMENT_THEME_MAP).length, 20, 'All 20 Modern themes must map to environment assets');
});

test('v1.10.9 ModernRenderer renders PNG cosmic world & nebula without decorative flat ellipses/circles', () => {
  let drawImageCalls = 0;
  let ellipseOrArcCalls = 0;
  const mockImg = { complete: true, naturalWidth: 512, naturalHeight: 512 };
  const mockCtx = {
    createLinearGradient: () => ({ addColorStop() {} }),
    save() {},
    restore() {},
    fillRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    fill() {},
    ellipse() { ellipseOrArcCalls += 1; },
    arc() { ellipseOrArcCalls += 1; },
    drawImage() { drawImageCalls += 1; },
  };
  const mockCanvas = { width: 960, height: 540, style: {}, getContext: () => mockCtx };
  const renderer = new ModernRenderer(mockCanvas, GAME_CONFIG, {
    quality: 'high',
    assetManager: { get: () => mockImg },
  });
  renderer._drawParallaxBackground(
    mockCtx,
    { spaceTop: '#050b18', spaceBottom: '#0f1c36', structure: '#1e293b', particle: '#cbd5e1' },
    'jotunheim'
  );
  assert.ok(drawImageCalls >= 3, 'Must draw nebula and cosmic world PNGs via drawImage');
  assert.equal(ellipseOrArcCalls, 0, 'Must NOT draw flat geometric ellipses/circles for planets or nebulae');
});

test('v1.10.9 Pause -> Swap to Thor -> Resume never freezes and continues updating cleanly', () => {
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};
  const noopRenderer = {
    logicalWidth: 960,
    logicalHeight: 540,
    resize() {},
    render() {},
    updateBackground() {},
    spawnExplosion() {},
    triggerShake() {},
    triggerMuzzleFlash() {},
  };
  const engine = new GameEngine({ config: GAME_CONFIG, renderer: noopRenderer });
  engine.startGame({
    visualMode: 'modern',
    gameType: 'bossRush',
    difficulty: 'normal',
    bossRushVariant: 'advanced_original',
  });
  // Unlock Thor (4 bosses defeated -> Boss 5 Hela)
  for (let i = 0; i < 4; i += 1) engine.bossRush.onBossDefeated(i + 1);

  engine.pauseGame();
  assert.equal(engine.state.current, GAME_STATES.PAUSED);

  const swapRes = engine.swapBossRushUnit('thor');
  assert.equal(swapRes.ok, true);
  assert.equal(engine.player.shipConfig.id, 'thor');
  assert.equal(engine.player.active, true);

  engine.resumeGame();
  assert.equal(engine.state.current, GAME_STATES.PLAYING);
  assert.equal(engine.loop.running, true);

  // Advance several frames without freeze or error
  for (let f = 0; f < 10; f += 1) {
    engine.update(0.016);
  }
  assert.equal(engine.state.current, GAME_STATES.PLAYING);
});
