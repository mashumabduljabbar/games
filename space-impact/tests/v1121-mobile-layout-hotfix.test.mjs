import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('v1.12.1 Unified mobile gameplay layout enforces no-scroll, full viewport canvas, compact toolbar, and landscape overlay controls', () => {
  const css = fs.readFileSync(path.resolve('src/styles/main.css'), 'utf8');
  assert.ok(css.includes('body.is-playing'), 'Must scope gameplay layout locks to body.is-playing');
  assert.ok(css.includes('overflow: hidden !important'), 'Must lock scroll during active gameplay');
  assert.ok(css.includes('height: 100dvh'), 'Must use dynamic viewport height');
  assert.ok(css.includes('body.is-playing .app-header .debug-bar'), 'Must hide desktop debug bar on mobile gameplay');
  assert.ok(css.includes('body.is-playing #touch-controls'), 'Must overlay touch controls inside gameplay frame in landscape');
  assert.ok(css.includes('pointer-events: none'), 'Overlay wrapper must not block canvas touches');
  assert.ok(css.includes('pointer-events: auto'), 'Interactive touch buttons must remain clickable');
});

test('v1.12.1 Version metadata is synchronized across version.json, game.config.js, index.html, and sw.js', () => {
  const vJson = JSON.parse(fs.readFileSync(path.resolve('version.json'), 'utf8'));
  const gameCfg = fs.readFileSync(path.resolve('src/config/game.config.js'), 'utf8');
  const html = fs.readFileSync(path.resolve('index.html'), 'utf8');
  const sw = fs.readFileSync(path.resolve('sw.js'), 'utf8');

  assert.equal(vJson.version, '1.12.4');
  assert.ok(gameCfg.includes("version: '1.12.4'"));
  assert.ok(html.includes('v1.12.4'));
  assert.ok(sw.includes("const SW_VERSION = '1.12.4'"));
});
