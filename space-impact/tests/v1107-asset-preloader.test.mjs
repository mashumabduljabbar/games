import test from 'node:test';
import assert from 'node:assert/strict';
import { AssetManager } from '../src/systems/AssetManager.js';
import { AssetPreloader, ASSET_PRELOAD_STATES, ASSET_READINESS_STORAGE_KEY } from '../src/systems/AssetPreloader.js';
import { ModernRenderer } from '../src/renderers/ModernRenderer.js';
import { GAME_CONFIG } from '../src/config/game.config.js';
import { getBossAttacks } from '../src/config/boss-attacks.config.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

function createMockImageCtor({ failPaths = new Set() } = {}) {
  let requests = 0;
  class MockImage {
    constructor() {
      this.complete = false;
      this.naturalWidth = 0;
      this.naturalHeight = 0;
      this.onload = null;
      this.onerror = null;
    }
    set src(val) {
      this._src = val;
      requests += 1;
      setTimeout(() => {
        if (failPaths.has(val)) {
          this.complete = true;
          this.naturalWidth = 0;
          this.naturalHeight = 0;
          if (this.onerror) this.onerror(new Error('load failed'));
        } else {
          this.complete = true;
          this.naturalWidth = 256;
          this.naturalHeight = 256;
          if (this.onload) this.onload();
        }
      }, 1);
    }
    get src() {
      return this._src;
    }
    decode() {
      return Promise.resolve();
    }
  }
  return { MockImage, getRequests: () => requests };
}

test('v1.10.7 AssetManager.get() is pure synchronous, never returns Promise, and never triggers per-frame requests', () => {
  const { MockImage, getRequests } = createMockImageCtor();
  const am = new AssetManager({ ImageCtor: MockImage });
  const res1 = am.get('./assets/modern/bosses/laufey/sprite.png');
  const res2 = am.get('./assets/modern/bosses/laufey/sprite.png');
  assert.equal(res1, null);
  assert.equal(res2, null);
  assert.equal(getRequests(), 0, 'AssetManager.get() must NOT trigger network requests');
});

test('v1.10.7 AssetPreloader lifecycle: first load -> quick hydration -> incremental update -> error & retry', async () => {
  const entries = [
    { path: './assets/modern/bosses/laufey/sprite.png', category: 'Boss' },
    { path: './assets/modern/vfx/cosmic_beam.png', category: 'Efek Serangan Boss' },
    { path: './assets/modern/vfx/ice_crystal.png', category: 'Efek Serangan Boss' },
  ];
  const storage = createMemoryStorage();
  const failPaths = new Set(['./assets/modern/vfx/ice_crystal.png']);
  const { MockImage } = createMockImageCtor({ failPaths });
  const am = new AssetManager({ ImageCtor: MockImage });

  // 1. Failure blocks READY state
  const preloader = new AssetPreloader({
    assetManager: am,
    appVersion: '1.10.7',
    manifestEntries: entries,
    storage,
    cachesApi: null,
  });
  const errSnap = await preloader.start({ concurrency: 2, retries: 0 });
  assert.equal(errSnap.state, ASSET_PRELOAD_STATES.ERROR);
  assert.equal(preloader.isReady(), false);
  assert.equal(errSnap.failed.length, 1);

  // 2. Retry succeeds once asset recovers
  failPaths.clear();
  const okSnap = await preloader.retry({ concurrency: 2, retries: 0 });
  assert.equal(okSnap.state, ASSET_PRELOAD_STATES.READY);
  assert.equal(preloader.isReady(), true);
  assert.equal(okSnap.percent, 100);
  const meta = JSON.parse(storage.getItem(ASSET_READINESS_STORAGE_KEY));
  assert.equal(meta.appVersion, '1.10.7');
  assert.equal(meta.status, ASSET_PRELOAD_STATES.READY);

  // 3. Repeated launch with same version & manifest uses quick hydration mode
  const preloader2 = new AssetPreloader({
    assetManager: am,
    appVersion: '1.10.7',
    manifestEntries: entries,
    storage,
    cachesApi: null,
  });
  const quickSnap = await preloader2.start();
  assert.equal(quickSnap.mode, 'quick');
  assert.equal(quickSnap.ready, true);

  // 4. Version bump uses incremental mode
  const preloader3 = new AssetPreloader({
    assetManager: am,
    appVersion: '1.10.8',
    manifestEntries: entries,
    storage,
    cachesApi: null,
  });
  const incSnap = await preloader3.start();
  assert.equal(incSnap.mode, 'incremental');
  assert.equal(incSnap.ready, true);
});

test('v1.10.7 ModernRenderer renders Boss sprite & Active VFX together with balanced save/restore (zero state leak)', () => {
  let saves = 0;
  let restores = 0;
  let drawImageCalls = 0;
  const mockImg = { complete: true, naturalWidth: 256, naturalHeight: 256 };
  const mockAssetManager = { get: () => mockImg };
  const mockCtx = {
    save() { saves += 1; },
    restore() { restores += 1; },
    beginPath() {},
    rect() {},
    clip() {},
    fillRect() {},
    strokeRect() {},
    setLineDash() {},
    arc() {},
    ellipse() {},
    fill() {},
    stroke() {},
    fillText() {},
    translate() {},
    rotate() {},
    scale() {},
    drawImage() { drawImageCalls += 1; },
  };
  const mockCanvas = { width: 960, height: 540, style: {}, getContext: () => mockCtx };
  const renderer = new ModernRenderer(mockCanvas, GAME_CONFIG, { assetManager: mockAssetManager });
  renderer.updateBackground(0.016);

  const boss = { active: true, x: 780, y: 270, width: 120, height: 140, bossStyle: 'jotunheim_boss', currentPhaseIndex: 2 };
  const glacial = getBossAttacks('modern_01').find((a) => a.attackId === 'modern_01_glacial_beam');

  renderer._drawModernBoss(mockCtx, boss);
  const bossDraws = drawImageCalls;
  assert.ok(bossDraws >= 1, 'Boss sprite must be drawn via drawImage');

  renderer._drawAdvancedBossAttack(
    mockCtx,
    { spec: glacial, stage: 'attack', timer: 1.0, lockedY: 270, hazardTop: 220, hazardBottom: 320 },
    boss
  );
  assert.ok(drawImageCalls > bossDraws, 'Active VFX must also draw via drawImage');
  assert.equal(saves, restores, 'ctx.save() and ctx.restore() must be 100% balanced');
});
