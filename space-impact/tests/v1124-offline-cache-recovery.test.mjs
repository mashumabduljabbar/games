import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { UpdateSystem } from '../src/systems/UpdateSystem.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('v1.12.4 sw.js PRECACHE_ASSETS has zero missing files, zero duplicates, and includes all JS/CSS & Shield VFX', () => {
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const m = swSrc.match(/const PRECACHE_ASSETS\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(m, 'PRECACHE_ASSETS array must exist');
  const entries = [...m[1].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]);
  assert.ok(entries.length >= 330, `Expected >= 330 precache assets, got ${entries.length}`);

  const seen = new Set();
  for (const entry of entries) {
    assert.equal(seen.has(entry), false, `Duplicate precache entry: ${entry}`);
    seen.add(entry);
    if (entry === './') continue;
    const full = path.join(ROOT, entry.replace(/^\.\//, ''));
    assert.equal(fs.existsSync(full), true, `Missing precache file on disk: ${entry}`);
  }

  // Verify previously missing core JS modules and Shield VFX are now included
  assert.ok(seen.has('./src/systems/BossRushSystem.js'));
  assert.ok(seen.has('./src/systems/HangarSystem.js'));
  assert.ok(seen.has('./src/systems/ShieldVfxSystem.js'));
  assert.ok(seen.has('./assets/modern/vfx/shields/shield_energy_surface.png'));
  assert.ok(seen.has('./assets/modern/vfx/shields/shield_hex_pattern.png'));
});

test('v1.12.4 sw.js implements retry with backoff, RECOVER_MISSING_ASSETS, and non-destructive REPAIR_CACHE', () => {
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.match(swSrc, /async function fetchWithRetry\(/);
  assert.match(swSrc, /Math\.pow\(2,\s*attempt\)/);
  assert.match(swSrc, /type === 'RECOVER_MISSING_ASSETS'/);
  assert.match(swSrc, /CACHE_RECOVERY_PROGRESS/);
  assert.match(swSrc, /k\.startsWith\(CACHE_PREFIX\)\s*&&\s*k\s*!==\s*CACHE_NAME/);
});

test('v1.12.4 UpdateSystem.recoverMissingAssets and formatDiagnosticsReport work and preserve player data', async () => {
  const store = new Map([['space_impact_save_v1', '{"score":99999}']]);
  const storageObj = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
  };

  let receivedType = null;
  const mockWorker = {
    state: 'activated',
    postMessage: (payload, ports) => {
      receivedType = payload.type;
      const data = payload.type === 'GET_DIAGNOSTICS'
        ? {
            swVersion: '1.12.4',
            assetManifestVersion: '1.12.4',
            cacheName: 'space-impact-cache-v1.12.4',
            scope: './',
            totalAssets: 336,
            cachedCount: 334,
            missingCount: 2,
            percent: 99,
            failedAssets: [
              { path: './assets/modern/vfx/shields/shield_ice.png', reason: 'TIMEOUT' },
              { path: './assets/modern/vfx/shields/shield_fire.png', reason: 'NETWORK_ERROR' },
            ],
            lastVerifiedAt: '2026-12-30T08:00:00.000Z',
          }
        : {
            swVersion: '1.12.4',
            assetManifestVersion: '1.12.4',
            cacheName: 'space-impact-cache-v1.12.4',
            totalAssets: 336,
            cachedCount: 336,
            missingCount: 0,
            percent: 100,
            failedAssets: [],
          };
      ports[0].postMessage({ ok: true, data });
    },
  };

  const sys = new UpdateSystem({
    currentVersion: '1.12.4',
    storageObj,
    navigatorObj: {
      onLine: true,
      serviceWorker: { controller: mockWorker },
      storage: { estimate: async () => ({ usage: 12 * 1024 * 1024, quota: 500 * 1024 * 1024 }) },
    },
  });
  sys.attachRegistration({ active: mockWorker, scope: './' });

  const diag = await sys.getDiagnostics();
  assert.equal(diag.missingAssetsCount, 2);
  assert.equal(diag.failedAssets.length, 2);
  assert.equal(diag.storageEstimate.usageMB, 12);

  const report = sys.formatDiagnosticsReport(diag);
  assert.match(report, /shield_ice\.png \(TIMEOUT\)/);
  assert.match(report, /12 MB \/ 500 MB/);

  const rec = await sys.recoverMissingAssets();
  assert.equal(receivedType, 'RECOVER_MISSING_ASSETS');
  assert.equal(rec.ok, true);
  assert.equal(rec.data.missingCount, 0);

  // Player save data must remain untouched
  assert.equal(store.get('space_impact_save_v1'), '{"score":99999}');
});

test('v1.12.4 UpdateSystem.recoverMissingAssets pauses cleanly when offline', async () => {
  const sys = new UpdateSystem({
    currentVersion: '1.12.4',
    navigatorObj: { onLine: false, serviceWorker: {} },
  });
  const res = await sys.recoverMissingAssets();
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'OFFLINE');
});

test('v1.12.4 main.js never falsely marks Siap Offline just because registration.active is truthy', () => {
  const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');
  assert.doesNotMatch(mainSrc, /else if \(registration\?\.active\)\s*\{\s*setOfflineFooter\(\{\s*state:\s*'ready'/);
  assert.match(mainSrc, /Unduhan Tertunda/);
  assert.match(mainSrc, /Penyimpanan Tidak Mencukupi/);
  assert.match(mainSrc, /updateSystem\.recoverMissingAssets\(\)/);
});
