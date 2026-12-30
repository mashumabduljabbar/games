import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { UpdateSystem, compareSemver } from '../src/systems/UpdateSystem.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('v1.12.1 metadata synchronized across version.json, game.config.js, index.html, and sw.js', () => {
  const versionJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));
  const configSrc = fs.readFileSync(path.join(ROOT, 'src/config/game.config.js'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  assert.equal(versionJson.version, '1.12.2');
  assert.match(configSrc, /version:\s*'1\.12\.2'/);
  assert.match(indexHtml, /id="version-badge">v1\.12\.2</);
  assert.match(swSrc, /SW_VERSION\s*=\s*'1\.12\.2'/);
  assert.match(swSrc, /ASSET_MANIFEST_VERSION\s*=\s*'1\.12\.2'/);
});

test('v1.12.1 sw.js bypasses cache-first for version.json & sw.js and supports diagnostics/repair', () => {
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.match(swSrc, /url\.pathname\.endsWith\('\/version\.json'\)/);
  assert.match(swSrc, /GET_DIAGNOSTICS/);
  assert.match(swSrc, /REPAIR_CACHE/);
  assert.match(swSrc, /precacheBatched/);
});

test('v1.12.1 UpdateSystem awaits installing -> waiting -> SKIP_WAITING -> controllerchange before reload', async () => {
  let reloaded = false;
  let skipWaitingSent = false;
  let ctrlListener = null;

  const installingWorker = {
    state: 'installing',
    listeners: [],
    addEventListener(evt, fn) {
      if (evt === 'statechange') this.listeners.push(fn);
    },
    removeEventListener(evt, fn) {
      this.listeners = this.listeners.filter((l) => l !== fn);
    },
    postMessage(msg) {
      if (msg?.type === 'SKIP_WAITING') {
        skipWaitingSent = true;
        setTimeout(() => ctrlListener && ctrlListener(), 10);
      }
    },
  };

  const reg = {
    installing: installingWorker,
    waiting: null,
    scope: './',
    async update() {
      setTimeout(() => {
        installingWorker.state = 'installed';
        reg.waiting = installingWorker;
        installingWorker.listeners.forEach((fn) => fn());
      }, 15);
    },
  };

  const nav = {
    onLine: true,
    serviceWorker: {
      controller: {},
      addEventListener(evt, fn) {
        if (evt === 'controllerchange') ctrlListener = fn;
      },
      removeEventListener() {},
    },
  };

  const memStore = new Map();
  const storageObj = {
    getItem: (k) => memStore.get(k) ?? null,
    setItem: (k, v) => memStore.set(k, v),
  };

  const sys = new UpdateSystem({
    currentVersion: '1.12.1',
    navigatorObj: nav,
    storageObj,
    reloadFn: () => {
      reloaded = true;
    },
  });
  sys.attachRegistration(reg);
  sys.state.latestVersion = '1.12.1';

  const res = await sys.applyUpdate({ installTimeoutMs: 1000, controllerTimeoutMs: 1000 });
  assert.equal(res.ok, true);
  assert.equal(skipWaitingSent, true);
  assert.equal(reloaded, true);
});

test('v1.12.1 UpdateSystem reconciles persistent update progress after reload', () => {
  const memStore = new Map();
  memStore.set(
    'space_impact_update_meta_v1',
    JSON.stringify({ inProgress: true, pendingTargetVersion: '1.12.1' })
  );
  const storageObj = {
    getItem: (k) => memStore.get(k) ?? null,
    setItem: (k, v) => memStore.set(k, v),
  };

  // Case 1: Reloaded into v1.12.1 -> verified success
  const okSys = new UpdateSystem({ currentVersion: '1.12.1', storageObj });
  assert.equal(okSys.getState().status, 'up_to_date');
  assert.ok(okSys.getState().lastUpdatedAt);

  // Case 2: Still on v1.11.5 while pendingTargetVersion is 1.12.2 -> reports incomplete update with retry
  memStore.set(
    'space_impact_update_meta_v1',
    JSON.stringify({ inProgress: true, pendingTargetVersion: '1.12.2' })
  );
  const failSys = new UpdateSystem({ currentVersion: '1.11.5', storageObj });
  assert.equal(failSys.getState().status, 'update_available');
  assert.equal(failSys.getState().canRetry, true);
  assert.match(failSys.getState().lastError, /belum selesai/i);
});

test('v1.12.1 index.html includes Diagnostics panel, custom repair modal, and offline retry button', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(indexHtml, /id="app-diagnostics-panel"/);
  assert.match(indexHtml, /id="btn-diag-check"/);
  assert.match(indexHtml, /id="btn-diag-update"/);
  assert.match(indexHtml, /id="btn-diag-repair"/);
  assert.match(indexHtml, /id="btn-diag-copy"/);
  assert.match(indexHtml, /id="repair-cache-modal"/);
  assert.match(indexHtml, /id="btn-retry-offline"/);
  assert.equal(compareSemver('1.12.2', '1.11.5'), 1);
});
