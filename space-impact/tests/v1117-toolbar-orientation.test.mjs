import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { OrientationSystem } from '../src/systems/OrientationSystem.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('v1.12.1 metadata synchronized across version.json, game.config.js, index.html, and sw.js', () => {
  const versionJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));
  const configSrc = fs.readFileSync(path.join(ROOT, 'src/config/game.config.js'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  assert.equal(versionJson.version, '1.12.3');
  assert.match(configSrc, /version:\s*'1\.12\.3'/);
  assert.match(indexHtml, /id="version-badge">v1\.12\.3</);
  assert.match(swSrc, /SW_VERSION\s*=\s*'1\.12\.3'/);
});

test('v1.12.1 toolbar positioned at top-right during gameplay and BOM stays rounded rectangle in all states', () => {
  const css = fs.readFileSync(path.join(ROOT, 'src/styles/main.css'), 'utf8');
  assert.match(css, /body\.is-playing \.app-header\s*\{[^}]*top:\s*max\(8px,\s*env\(safe-area-inset-top\)\);[^}]*bottom:\s*auto;/s);
  assert.match(css, /\.action-btn-icon\s*\{[^}]*width:\s*58%;[^}]*height:\s*58%;/s);
  assert.match(css, /\.btn-special:disabled,\s*\.btn-special\.is-disabled\s*\{[^}]*opacity:\s*0\.42;/s);
  assert.doesNotMatch(css, /\.btn-special\s*\{[^}]*border-radius:\s*50%;/s);
  assert.match(css, /body\.is-virtual-landscape \.app-shell\s*\{[^}]*rotate\(90deg\)/s);
});

test('v1.12.1 OrientationSystem attempts fullscreen before native lock and falls back cleanly to Virtual Landscape', async () => {
  let fsRequested = false;
  let lockArg = null;

  const mockDoc = {
    fullscreenElement: null,
    documentElement: {
      async requestFullscreen() {
        fsRequested = true;
        mockDoc.fullscreenElement = this;
      },
    },
    body: { classList: { toggle() {} } },
  };
  const mockWin = {
    innerWidth: 390,
    innerHeight: 844,
    screen: {
      orientation: {
        async lock(mode) {
          lockArg = mode;
        },
        unlock() {},
      },
    },
  };

  const ori = new OrientationSystem({ windowObj: mockWin, documentObj: mockDoc });
  const res = await ori.applyOrientationPreference('landscape', { allowFullscreenAttempt: true });
  assert.equal(fsRequested, true);
  assert.equal(lockArg, 'landscape');
  assert.equal(res.ok, true);
  assert.equal(res.lockMode, 'native');
  assert.equal(ori.getShortBadge(), '📱🔒 L');

  // Fallback when lock rejects (e.g. Safari iOS)
  mockWin.screen.orientation.lock = async () => {
    throw new Error('NotSupportedError');
  };
  const fb = await ori.applyOrientationPreference('landscape', { allowFullscreenAttempt: false });
  assert.equal(fb.ok, true);
  assert.equal(fb.lockMode, 'virtual');
  assert.equal(ori.state.virtualLandscape, true);
  assert.equal(ori.getLockStatusLabel(), 'Virtual Landscape');
});

test('v1.12.1 index.html includes custom orientation modal with AUTO, L, and P choices', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(indexHtml, /id="orientation-modal"/);
  assert.match(indexHtml, /data-orient-choice="auto"/);
  assert.match(indexHtml, /data-orient-choice="landscape"/);
  assert.match(indexHtml, /data-orient-choice="portrait"/);
});

test('v1.12.1 Section 14: dynamic offline readiness indicator replaces static text and opens diagnostics on click', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'src/styles/main.css'), 'utf8');
  const mainJs = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');

  assert.doesNotMatch(indexHtml, /Memeriksa dukungan offline\.\.\./);
  assert.match(indexHtml, /class="offline-indicator" id="offline-status"/);
  assert.match(css, /\.offline-indicator\[data-state="ready"\]/);
  assert.match(css, /\.offline-spinner/);
  assert.match(mainJs, /Mode Offline Tidak Didukung/);
  assert.match(mainJs, /Siap Offline/);
  assert.match(mainJs, /Offline Belum Siap/);
  assert.match(mainJs, /app-diagnostics-panel/);
});
