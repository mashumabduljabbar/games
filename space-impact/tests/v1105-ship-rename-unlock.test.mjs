import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { SHIPS_CONFIG, getUnitConfig } from '../src/config/ships.config.js';
import { BOSS_RUSH_UNLOCK_MAP } from '../src/config/boss-rush.config.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('v1.10.5 ship asset completion: all 14 ships have valid local PNG sprites', () => {
  const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(SHIPS_CONFIG.length, 14);
  for (const ship of SHIPS_CONFIG) {
    assert.ok(ship.spritePath.endsWith('.png'), `${ship.id} must use PNG sprite`);
    const abs = path.join(ROOT, ship.spritePath.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Missing ship PNG: ${ship.spritePath}`);
    const sig = fs.readFileSync(abs).subarray(0, 8);
    assert.ok(sig.equals(PNG_SIG), `Invalid PNG signature for ${ship.id}`);
  }
});

test('v1.10.5 character rename & earlier unlock (Lv 05-11) preserving internal IDs', () => {
  assert.equal(getUnitConfig('iron-man-mark-85').name, 'Iron Man Mark 46');
  assert.equal(getUnitConfig('void-guardian').name, 'Sentry');
  assert.equal(getUnitConfig('eternal-ascendant').name, 'Stan Lee');

  // Earlier Campaign unlock schedule (unlocked after completing N-1 so playable at Lv N)
  assert.equal(getUnitConfig('thor').unlockCondition.level, 4); // playable Lv 05 before Hela
  assert.equal(getUnitConfig('iron-man-mark-85').unlockCondition.level, 5); // playable Lv 06 after Hela
  assert.equal(getUnitConfig('captain-marvel').unlockCondition.level, 6); // playable Lv 07
  assert.equal(getUnitConfig('kang-conqueror').unlockCondition.level, 7); // playable Lv 08
  assert.equal(getUnitConfig('god-emperor-doom').unlockCondition.level, 8); // playable Lv 09
  assert.equal(getUnitConfig('void-guardian').unlockCondition.level, 9); // playable Lv 10
  assert.equal(getUnitConfig('eternal-ascendant').unlockCondition.level, 10); // playable Lv 11

  // Boss Rush Independent Unlock aligns with Boss 4-10
  assert.ok(BOSS_RUSH_UNLOCK_MAP[4].includes('thor'));
  assert.ok(BOSS_RUSH_UNLOCK_MAP[5].includes('iron-man-mark-85'));
  assert.ok(BOSS_RUSH_UNLOCK_MAP[6].includes('captain-marvel'));
  assert.ok(BOSS_RUSH_UNLOCK_MAP[7].includes('kang-conqueror'));
  assert.ok(BOSS_RUSH_UNLOCK_MAP[8].includes('god-emperor-doom'));
  assert.ok(BOSS_RUSH_UNLOCK_MAP[9].includes('void-guardian'));
  assert.ok(BOSS_RUSH_UNLOCK_MAP[10].includes('eternal-ascendant'));
});
