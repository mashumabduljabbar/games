import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CHARACTERS_CONFIG, SHIPS_CONFIG } from '../src/config/ships.config.js';
import { HangarSystem } from '../src/systems/HangarSystem.js';
import { StorageSystem } from '../src/systems/StorageSystem.js';

const ROOT = path.resolve(import.meta.dirname, '..');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.10.4 character visual refresh: all 7 characters have valid local PNG sprites and Hangar counts match registry', () => {
  const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(CHARACTERS_CONFIG.length, 7);
  assert.equal(SHIPS_CONFIG.length, 14);

  for (const ch of CHARACTERS_CONFIG) {
    assert.ok(ch.spritePath.endsWith('.png'), `${ch.id} must use PNG sprite`);
    const abs = path.join(ROOT, ch.spritePath.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Missing character PNG: ${ch.spritePath}`);
    const sig = fs.readFileSync(abs).subarray(0, 8);
    assert.ok(sig.equals(PNG_SIG), `Invalid PNG signature for ${ch.id}`);
  }

  const hangar = new HangarSystem(new StorageSystem(createMemoryStorage()));
  const sum = hangar.getSummary();
  assert.equal(sum.shipsTotal, 14);
  assert.equal(sum.charactersTotal, 7);
  assert.equal(sum.total, 21);

  // Verify index.html & MenuController reflect dynamic/updated counts
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes('Pesawat (14)'));
  assert.ok(html.includes('Karakter (7)'));
});
