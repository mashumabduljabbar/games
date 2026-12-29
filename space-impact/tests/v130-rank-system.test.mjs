import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RANKS_CATALOG, getRankForLevel } from '../src/config/progression.config.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('v1.3.0 rank system: 15 ranks cover Level 1..100 cleanly with local SVG badges', () => {
  assert.equal(RANKS_CATALOG.length, 15);
  assert.equal(getRankForLevel(1).name, 'Cadet');
  assert.equal(getRankForLevel(4).name, 'Cadet');
  assert.equal(getRankForLevel(5).name, 'Rookie Pilot');
  assert.equal(getRankForLevel(10).name, 'Junior Pilot');
  assert.equal(getRankForLevel(15).name, 'Senior Pilot');
  assert.equal(getRankForLevel(20).name, 'Lieutenant');
  assert.equal(getRankForLevel(25).name, 'Captain');
  assert.equal(getRankForLevel(30).name, 'Major');
  assert.equal(getRankForLevel(35).name, 'Commander');
  assert.equal(getRankForLevel(40).name, 'Colonel');
  assert.equal(getRankForLevel(50).name, 'Fleet Captain');
  assert.equal(getRankForLevel(60).name, 'Commodore');
  assert.equal(getRankForLevel(70).name, 'Admiral');
  assert.equal(getRankForLevel(80).name, 'Galactic Admiral');
  assert.equal(getRankForLevel(90).name, 'Supreme Commander');
  assert.equal(getRankForLevel(100).name, 'Multiverse Legend');

  for (const rank of RANKS_CATALOG) {
    const absPath = path.join(ROOT, rank.badgePath.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(absPath), `Missing SVG badge: ${rank.badgePath}`);
    const content = fs.readFileSync(absPath, 'utf8');
    assert.ok(content.includes('<svg'), `Invalid SVG content in ${rank.badgePath}`);
  }
});
