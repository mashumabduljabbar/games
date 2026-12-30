import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BossCinematicSystem,
  BOSS_CINEMATIC_THEME_MAP,
  CINEMATIC_VFX_PATHS,
  getBossCinematicProfile,
} from '../src/systems/BossCinematicSystem.js';
import { MODERN_ASSETS_MANIFEST } from '../src/config/assets.config.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('v1.14.0 all 12 cinematic PNG assets exist on disk, in assets.config.js, and in sw.js precache', () => {
  const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const entries = Object.entries(CINEMATIC_VFX_PATHS);
  assert.equal(entries.length, 12);

  for (const [key, relPath] of entries) {
    assert.equal(MODERN_ASSETS_MANIFEST.cinematics[key], relPath);
    const full = path.join(ROOT, relPath.replace(/^\.\//, ''));
    assert.equal(fs.existsSync(full), true, `Missing cinematic PNG: ${relPath}`);
    assert.ok(swSrc.includes(relPath), `sw.js must precache ${relPath}`);
  }
});

test('v1.14.0 all 20 Modern bosses have valid cinematic theme mappings', () => {
  const keys = Object.keys(BOSS_CINEMATIC_THEME_MAP);
  assert.equal(keys.length, 20);
  for (const k of keys) {
    const profile = getBossCinematicProfile(k);
    assert.ok(CINEMATIC_VFX_PATHS[profile.portal], `Invalid portal for ${k}`);
    assert.ok(CINEMATIC_VFX_PATHS[profile.phase], `Invalid phase VFX for ${k}`);
    assert.ok(CINEMATIC_VFX_PATHS[profile.defeat], `Invalid defeat VFX for ${k}`);
  }
});

test('v1.14.0 BossCinematicSystem lifecycle, pause, idempotent skip, and balanced ctx.save/restore', () => {
  const sys = new BossCinematicSystem();
  const boss = { id: 'modern_01', bossStyle: 'laufey', name: 'Laufey', x: 760, y: 270, entryX: 760, width: 160, height: 160 };

  // Entrance
  assert.equal(sys.triggerEntrance(boss), true);
  assert.equal(sys.isPlaying(), true);

  // Pause freezes timer
  const tBefore = sys.active.timer;
  sys.update(0.5, { paused: true });
  assert.equal(sys.active.timer, tBefore);

  // Render with mock AssetManager & Canvas ctx
  let saves = 0;
  let restores = 0;
  let draws = 0;
  const mockImg = { complete: true, naturalWidth: 512, naturalHeight: 512 };
  const mockAssets = { get: () => mockImg };
  const mockCtx = {
    save() { saves += 1; },
    restore() { restores += 1; },
    translate() {},
    rotate() {},
    drawImage() { draws += 1; },
  };
  sys.render(mockCtx, mockAssets);
  assert.equal(saves, restores);
  assert.ok(draws >= 1);

  // Idempotent skip
  assert.equal(sys.skip(), true);
  assert.equal(sys.skip(), false);
  assert.equal(sys.isPlaying(), false);

  // Phase & Defeat
  assert.equal(sys.triggerPhase(boss, 2), true);
  sys.render(mockCtx, mockAssets);
  assert.equal(sys.triggerDefeat(boss), true);
  sys.render(mockCtx, mockAssets);
  assert.equal(saves, restores);
});
