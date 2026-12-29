import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PLAYABLE_UNITS_CONFIG, getUnitConfig } from '../src/config/ships.config.js';
import { getCharacterCombatConfig } from '../src/config/character-combat.config.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('v1.8.0 expansion units: 21 playable units, 5 new Chapter VI units with assets and 2 combat profiles', () => {
  assert.equal(PLAYABLE_UNITS_CONFIG.length, 21);

  const newIds = [
    'nexus-phantom',
    'omega-dreadnought',
    'eternity-interceptor',
    'void-guardian',
    'eternal-ascendant',
  ];
  for (const id of newIds) {
    const u = getUnitConfig(id);
    assert.equal(u.id, id);
    const p = path.join(ROOT, u.spritePath.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(p), `Missing unit SVG: ${u.spritePath}`);
  }

  assert.equal(getCharacterCombatConfig('void-guardian').specialSkill.name, 'Gravity Pulse');
  assert.equal(getCharacterCombatConfig('void-guardian').ultimate.name, 'Void Collapse');
  assert.equal(getCharacterCombatConfig('eternal-ascendant').specialSkill.name, 'Radiant Surge');
  assert.equal(getCharacterCombatConfig('eternal-ascendant').ultimate.name, 'Eternal Flare');
});
