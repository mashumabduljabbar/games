import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem, STORAGE_KEY } from '../src/systems/StorageSystem.js';
import { ProgressionSystem } from '../src/systems/ProgressionSystem.js';
import { HangarSystem } from '../src/systems/HangarSystem.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.3.0 migration: legacy v1.2.6 save backfills XP once, preserves data, and round-trips Export/Import', () => {
  const legacySave = {
    schemaVersion: 4,
    settings: { playerName: 'CommanderNova', selectedUnitId: 'starfighter_default' },
    stats: {
      gamesPlayed: 12,
      wins: 5,
      losses: 7,
      enemiesDestroyed: 200,
      bossesDefeated: 4,
      totalScore: 55000,
      totalDurationSeconds: 900,
      highestSurvivalWave: 6,
      fastestBossRushSeconds: 180,
    },
    achievements: { first_blood: { unlockedAt: '2026-01-01T00:00:00Z' } },
    campaign: {
      classic: { unlockedLevel: 3, completedLevels: [1, 2] },
      modern: { unlockedLevel: 4, completedLevels: [1, 2, 3] },
    },
  };

  const mem = createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(legacySave) });
  const storage = new StorageSystem(mem);
  const prog = new ProgressionSystem(storage);

  const firstRun = prog.runLegacyMigration();
  assert.equal(firstRun.migrated, true);
  assert.ok(firstRun.backfillXP > 0);
  const xpAfterFirst = prog.getSnapshot().totalXP;

  // Running migration a second time must be a no-op
  const secondRun = prog.runLegacyMigration();
  assert.equal(secondRun.migrated, false);
  assert.equal(secondRun.alreadyApplied, true);
  assert.equal(prog.getSnapshot().totalXP, xpAfterFirst);

  // Legacy data preserved
  assert.equal(storage.getSettings().playerName, 'CommanderNova');
  assert.equal(storage.getStats().bossesDefeated, 4);

  // Export & Import JSON preserves progression
  const exported = storage.exportJSON();
  const storage2 = new StorageSystem(createMemoryStorage());
  assert.equal(storage2.importJSON(exported), true);
  const prog2 = new ProgressionSystem(storage2);
  assert.equal(prog2.getSnapshot().totalXP, xpAfterFirst);
  assert.equal(prog2.getSnapshot().migrationApplied, true);

  // Regression: Hangar unlocks remain driven by Campaign, not Player Rank
  const hangar = new HangarSystem(storage);
  assert.equal(hangar.isUnlocked('starfighter_default'), true);
  assert.equal(hangar.isUnlocked('god-emperor-doom'), false);
});
