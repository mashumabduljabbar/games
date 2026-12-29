import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MODERN_CHAPTER6_LEVELS } from '../src/levels/modern/chapter6.levels.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('v1.8.0 expansion bosses: 5 Chapter VI bosses with 4-5 phases and local SVG assets', () => {
  assert.equal(MODERN_CHAPTER6_LEVELS.length, 5);
  const expected = [
    { name: 'Nexus Sentinel', phases: 4 },
    { name: 'Omega Architect', phases: 4 },
    { name: 'Chronos Prime', phases: 4 },
    { name: 'Void Sovereign', phases: 5 },
    { name: 'The Eternal Origin', phases: 5 },
  ];

  MODERN_CHAPTER6_LEVELS.forEach((lv, i) => {
    assert.equal(lv.boss.name, expected[i].name);
    assert.equal(lv.boss.phases.length, expected[i].phases);
    const spriteAbs = path.join(ROOT, lv.boss.spritePath.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(spriteAbs), `Missing boss SVG: ${lv.boss.spritePath}`);
    for (const enemyId of lv.enemyTypes) {
      const ePath = path.join(ROOT, 'assets', 'expansion', 'enemies', `${enemyId}.svg`);
      assert.ok(fs.existsSync(ePath), `Missing enemy SVG: ${enemyId}.svg`);
    }
  });
});
