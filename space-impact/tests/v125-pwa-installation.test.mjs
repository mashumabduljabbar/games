import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PwaInstallSystem, detectPwaEnvironment } from '../src/systems/PwaInstallSystem.js';

function createMockTarget() {
  const listeners = new Map();
  return {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatch(type, event = {}) {
      for (const fn of listeners.get(type) || []) fn(event);
    },
  };
}

function createMockElement() {
  const target = createMockTarget();
  const classes = new Set(['is-hidden']);
  const attrs = new Map();
  return {
    ...target,
    style: { display: '' },
    hidden: false,
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c),
    },
    setAttribute: (k, v) => attrs.set(k, v),
    getAttribute: (k) => attrs.get(k),
  };
}

test('v1.2.5 PWA: Android/Desktop native beforeinstallprompt handles accepted and dismissed accurately', async () => {
  const win = { ...createMockTarget(), matchMedia: () => ({ matches: false }) };
  const nav = { userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/125.0' };
  const btn = createMockElement();

  const pwa = new PwaInstallSystem({ win, nav, installButton: btn });
  pwa.init();
  assert.equal(pwa.canShowInstallButton(), false);

  let prompted = false;
  win.dispatch('beforeinstallprompt', {
    preventDefault() {},
    prompt() { prompted = true; },
    userChoice: Promise.resolve({ outcome: 'dismissed' }),
  });

  assert.equal(pwa.canShowInstallButton(), true);
  const dismissedRes = await pwa.triggerInstall();
  assert.equal(prompted, true);
  assert.equal(dismissedRes.status, 'dismissed');
  assert.equal(pwa.installed, false);

  win.dispatch('beforeinstallprompt', {
    preventDefault() {},
    prompt() {},
    userChoice: Promise.resolve({ outcome: 'accepted' }),
  });
  const acceptedRes = await pwa.triggerInstall();
  assert.equal(acceptedRes.status, 'accepted');
  assert.equal(pwa.installed, true);
  assert.equal(btn.hidden, true);
  pwa.destroy();
});

test('v1.2.5 PWA: iOS Safari shows interactive visual guide modal and never fakes native install', async () => {
  const win = { ...createMockTarget(), matchMedia: () => ({ matches: false }) };
  const nav = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Version/17.4 Mobile/15E148 Safari/604.1' };
  const btn = createMockElement();
  const modal = createMockElement();

  const env = detectPwaEnvironment(win, nav);
  assert.equal(env.isIos, true);
  assert.equal(env.platform, 'iphone');
  assert.equal(env.isStandalone, false);

  const pwa = new PwaInstallSystem({ win, nav, installButton: btn, iosModal: modal });
  pwa.init();
  assert.equal(pwa.canShowInstallButton(), true);

  const res = await pwa.triggerInstall();
  assert.equal(res.status, 'ios_guide_shown');
  assert.equal(modal.classList.contains('is-hidden'), false);
  assert.equal(pwa.installed, false);
  pwa.destroy();
});

test('v1.2.5 PWA: Standalone detection hides install button and manifest/icons are valid for GitHub Pages', () => {
  const win = { ...createMockTarget(), matchMedia: (q) => ({ matches: q.includes('standalone') }) };
  const nav = { userAgent: 'Mozilla/5.0 (iPhone)', standalone: true };
  const btn = createMockElement();

  const pwa = new PwaInstallSystem({ win, nav, installButton: btn });
  pwa.init();
  assert.equal(pwa.canShowInstallButton(), false);
  assert.equal(btn.hidden, true);
  pwa.destroy();

  const manifest = JSON.parse(fs.readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 6);
});
