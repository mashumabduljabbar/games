import test from 'node:test';
import assert from 'node:assert/strict';
import { UpdateSystem } from '../src/systems/UpdateSystem.js';

test('v1.7.0 PWA update: detects newer version, blocks during gameplay, reloads once, and handles offline', async () => {
  let reloaded = 0;
  let saved = 0;
  let gameplayActive = true;
  let skipWaitingCalled = false;

  const us = new UpdateSystem({
    currentVersion: '1.6.0',
    navigatorObj: { onLine: true },
    fetchFn: async () => ({ ok: true, json: async () => ({ version: '1.7.0', summary: 'Skin & Update' }) }),
    reloadFn: () => { reloaded += 1; },
    isGameplayActive: () => gameplayActive,
    onSaveBeforeUpdate: () => { saved += 1; },
  });

  us.attachRegistration({
    update: async () => {},
    waiting: { postMessage: (msg) => { if (msg?.type === 'SKIP_WAITING') skipWaitingCalled = true; } },
  });

  const st = await us.checkForUpdates();
  assert.equal(st.updateAvailable, true);
  assert.equal(st.canApplyNow, true);
  assert.equal(st.latestVersion, '1.7.0');

  // Blocked while gameplay is active
  const blocked = await us.applyUpdate();
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'GAMEPLAY_ACTIVE');
  assert.equal(reloaded, 0);

  // Allowed when not in active gameplay; reloads exactly once (no reload loop)
  gameplayActive = false;
  const applied = await us.applyUpdate();
  assert.equal(applied.ok, true);
  assert.equal(saved, 1);
  assert.equal(skipWaitingCalled, true);
  assert.equal(reloaded, 1);

  const dup = await us.applyUpdate();
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'ALREADY_RELOADING');
  assert.equal(reloaded, 1);

  // Offline handling
  const offlineUs = new UpdateSystem({ currentVersion: '1.7.0', navigatorObj: { onLine: false } });
  const offState = await offlineUs.checkForUpdates();
  assert.equal(offState.status, 'offline');
  assert.equal(offState.canRetry, true);
});
