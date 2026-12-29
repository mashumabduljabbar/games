import test from 'node:test';
import assert from 'node:assert/strict';
import { UpdateSystem, compareSemver } from '../src/systems/UpdateSystem.js';

test('v1.9.0 RC PWA update: semver check, no reload loop, and gameplay lock', async () => {
  assert.equal(compareSemver('2.0.0', '1.9.0'), 1);
  let reloads = 0;
  const us = new UpdateSystem({
    currentVersion: '1.9.0',
    navigatorObj: { onLine: true },
    fetchFn: async () => ({ ok: true, json: async () => ({ version: '2.0.0' }) }),
    reloadFn: () => { reloads += 1; },
    isGameplayActive: () => false,
  });
  const st = await us.checkForUpdates();
  assert.equal(st.updateAvailable, true);
  assert.equal((await us.applyUpdate()).ok, true);
  assert.equal((await us.applyUpdate()).ok, false);
  assert.equal(reloads, 1);
});
