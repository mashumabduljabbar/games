import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PLAYABLE_UNITS_CONFIG } from '../src/config/ships.config.js';
import { RANKS_CATALOG } from '../src/config/progression.config.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('v1.9.0 RC asset validation: all 21 unit sprites, 15 rank badges, and 8 mission icons exist locally', () => {
  for (const u of PLAYABLE_UNITS_CONFIG) {
    const p = path.join(ROOT, u.spritePath.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(p), `Missing unit asset: ${u.spritePath}`);
  }
  for (const r of RANKS_CATALOG) {
    const p = path.join(ROOT, r.badgePath.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(p), `Missing rank badge: ${r.badgePath}`);
  }
  for (const icon of ['daily', 'weekly', 'career', 'challenge', 'login', 'credits', 'crystal', 'completed']) {
    assert.ok(fs.existsSync(path.join(ROOT, 'assets', 'missions', `${icon}.svg`)));
  }
});
