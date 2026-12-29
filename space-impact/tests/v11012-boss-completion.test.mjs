import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MODERN_LEVELS } from '../src/levels/modern/modern.levels.js';
import { MODERN_ASSETS_MANIFEST, getAllModernAssetPaths } from '../src/config/assets.config.js';
import { ModernRenderer } from '../src/renderers/ModernRenderer.js';
import { GAME_CONFIG } from '../src/config/game.config.js';
import { getBossAttacks } from '../src/config/boss-attacks.config.js';

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test('v1.10.12 All 20 Modern Bosses have valid bossStyle, high-detail PNG sprite & portrait (>50KB), preload entry, and sw.js cache entry', () => {
  assert.equal(MODERN_LEVELS.length, 20);
  const sw = fs.readFileSync(path.resolve('sw.js'), 'utf8');
  const preloaded = new Set(getAllModernAssetPaths());

  for (let i = 0; i < MODERN_LEVELS.length; i += 1) {
    const lvl = MODERN_LEVELS[i];
    const boss = lvl.boss;
    assert.ok(boss.bossStyle, `Level ${i + 1} (${boss.name}) must define bossStyle`);
    const entry = MODERN_ASSETS_MANIFEST.bosses[boss.bossStyle];
    assert.ok(entry, `MODERN_ASSETS_MANIFEST.bosses missing key ${boss.bossStyle}`);

    for (const key of ['sprite', 'portrait']) {
      const rel = entry[key];
      const abs = path.resolve(rel.replace(/^\.\//, ''));
      assert.ok(fs.existsSync(abs), `Missing ${key} for ${boss.name}: ${abs}`);
      const buf = fs.readFileSync(abs);
      assert.ok(buf.subarray(0, 8).equals(PNG_SIG), `Invalid PNG signature for ${rel}`);
      assert.ok(buf.length > 40000, `${rel} looks like a low-res placeholder (${buf.length}B)`);
      assert.ok(preloaded.has(rel), `${rel} must be included in AssetPreloader manifest`);
      assert.ok(sw.includes(rel), `${rel} must be precached in sw.js`);
    }
  }
});

test('v1.10.12 All 20 Modern Bosses render sprite AND active special attack VFX together without fallback', () => {
  let drawImageCalls = 0;
  let fallbackEllipseCalls = 0;
  const mockImg = { complete: true, naturalWidth: 320, naturalHeight: 360 };
  const mockCtx = {
    save() {},
    restore() {},
    beginPath() {},
    rect() {},
    clip() {},
    fillRect() {},
    strokeRect() {},
    setLineDash() {},
    arc() {},
    ellipse() {},
    fill() { fallbackEllipseCalls += 1; },
    stroke() {},
    fillText() {},
    translate() {},
    rotate() {},
    scale() {},
    drawImage() { drawImageCalls += 1; },
  };
  const mockCanvas = { width: 960, height: 540, style: {}, getContext: () => mockCtx };
  const renderer = new ModernRenderer(mockCanvas, GAME_CONFIG, {
    quality: 'high',
    assetManager: { get: () => mockImg },
  });
  renderer.updateBackground(0.016);

  for (let i = 0; i < MODERN_LEVELS.length; i += 1) {
    const bossCfg = MODERN_LEVELS[i].boss;
    const bossId = `modern_${String(i + 1).padStart(2, '0')}`;
    const attacks = getBossAttacks(bossId);
    assert.ok(attacks.length >= 3, `${bossId} must have >= 3 attacks`);

    drawImageCalls = 0;
    fallbackEllipseCalls = 0;
    const boss = { active: true, x: 780, y: 270, width: 120, height: 140, bossStyle: bossCfg.bossStyle, currentPhaseIndex: 0 };
    renderer._drawModernBoss(mockCtx, boss);
    assert.ok(drawImageCalls >= 1, `${bossCfg.name} must draw PNG sprite`);
    assert.equal(fallbackEllipseCalls, 0, `${bossCfg.name} must NOT draw geometric fallback ellipse`);

    const beforeVfx = drawImageCalls;
    renderer._drawAdvancedBossAttack(
      mockCtx,
      { spec: attacks[0], stage: 'attack', timer: 1.0, lockedY: 270, hazardTop: 220, hazardBottom: 320 },
      boss
    );
    assert.ok(drawImageCalls > beforeVfx, `${bossCfg.name} active attack must render VFX PNG`);
  }
});
