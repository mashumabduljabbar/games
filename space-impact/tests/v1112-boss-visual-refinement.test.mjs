import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MODERN_ASSETS_MANIFEST } from '../src/config/assets.config.js';

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test('v1.11.2 Refined 4 boss slots (Thanos, Ultron, Kang, Doom) have 768x768 RGBA sprites, 368x368 RGBA portraits, and sw.js cache', () => {
  const sw = fs.readFileSync(path.resolve('sw.js'), 'utf8');
  const keys = ['thanos_boss', 'ultron_boss', 'kang_boss', 'doom_boss'];

  for (const key of keys) {
    const entry = MODERN_ASSETS_MANIFEST.bosses[key];
    assert.ok(entry, `Missing manifest entry for ${key}`);

    for (const [kind, expectedSize] of [['sprite', 768], ['portrait', 368]]) {
      const rel = entry[kind];
      const abs = path.resolve(rel.replace(/^\.\//, ''));
      assert.ok(fs.existsSync(abs), `Missing ${rel}`);
      const buf = fs.readFileSync(abs);
      assert.ok(buf.subarray(0, 8).equals(PNG_SIG), `Invalid PNG signature: ${rel}`);
      const w = buf.readUInt32BE(16);
      const h = buf.readUInt32BE(20);
      const colorType = buf[25];
      assert.equal(w, expectedSize, `${rel} width must be ${expectedSize}`);
      assert.equal(h, expectedSize, `${rel} height must be ${expectedSize}`);
      assert.ok(colorType === 4 || colorType === 6, `${rel} must have RGBA alpha channel`);
      assert.ok(sw.includes(rel), `sw.js must precache ${rel}`);
    }
  }
});
