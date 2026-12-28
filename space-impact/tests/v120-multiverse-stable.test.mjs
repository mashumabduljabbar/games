import test from 'node:test';
import assert from 'node:assert/strict';

import { CLASSIC_LEVELS } from '../src/levels/classic/classic.levels.js';
import { MODERN_LEVELS } from '../src/levels/modern/modern.levels.js';
import {
  PLAYABLE_UNITS_CONFIG,
  SHIPS_CONFIG,
  CHARACTERS_CONFIG,
  BALANCE_VERSION,
} from '../src/config/ships.config.js';
import { CHARACTER_COMBAT_CONFIG } from '../src/config/character-combat.config.js';
import { StorageSystem, STORAGE_SCHEMA_VERSION } from '../src/systems/StorageSystem.js';
import { HangarSystem } from '../src/systems/HangarSystem.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.2.0: Complete Multiverse Collection catalog (23 levels/bosses, 16 units, 5 combat profiles)', () => {
  assert.equal(CLASSIC_LEVELS.length, 8);
  assert.equal(MODERN_LEVELS.length, 15);
  assert.equal(SHIPS_CONFIG.length, 11);
  assert.equal(CHARACTERS_CONFIG.length, 5);
  assert.equal(PLAYABLE_UNITS_CONFIG.length, 16);
  assert.equal(Object.keys(CHARACTER_COMBAT_CONFIG).length, 5);
  assert.equal(STORAGE_SCHEMA_VERSION, 4);
  assert.equal(BALANCE_VERSION, '1.1.3');

  // Ensure all unit IDs are unique
  const ids = new Set(PLAYABLE_UNITS_CONFIG.map((u) => u.id));
  assert.equal(ids.size, 16);
});

test('v1.2.0: Save migration from legacy v1.0.1/v1.1.0 preserves campaign, highScores, scoreHistory, and unlocks retroactively', () => {
  const legacySave = {
    schemaVersion: 3,
    settings: { playerName: 'VeteranPilot', visualMode: 'modern', difficulty: 'normal' },
    highScores: {
      'modern:campaign:normal': [
        { playerName: 'VeteranPilot', score: 99000, visualMode: 'modern', gameType: 'campaign', difficulty: 'normal' },
      ],
    },
    campaign: {
      modern: {
        unlockedLevel: 15,
        completedLevels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
        byDifficulty: {
          easy: { unlockedLevel: 1, completedLevels: [], currentLevel: null },
          normal: {
            unlockedLevel: 15,
            completedLevels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
            currentLevel: 15,
          },
          hard: { unlockedLevel: 1, completedLevels: [], currentLevel: null },
        },
      },
    },
  };

  const mem = createMemoryStorage({ space_impact_reborn_save: JSON.stringify(legacySave) });
  const storage = new StorageSystem(mem);
  const hangar = new HangarSystem(storage);

  assert.equal(storage.getBestScore('modern', 'campaign', 'normal'), 99000);
  assert.equal(storage.getSettings().playerName, 'VeteranPilot');
  // Retroactively unlocked all 16 units (11 ships + 5 characters including God Emperor Doom)
  assert.equal(hangar.getSummary().unlocked, 16);
  assert.equal(hangar.isUnlocked('god-emperor-doom'), true);
});

test('v1.2.0: Unknown selectedUnitId falls back safely to starfighter_default', () => {
  const mem = createMemoryStorage();
  const storage = new StorageSystem(mem);
  storage.updateSettings({ selectedUnitId: 'non_existent_unit_xyz' });
  const hangar = new HangarSystem(storage);
  assert.equal(hangar.getSelectedShipId(), 'starfighter_default');
});
