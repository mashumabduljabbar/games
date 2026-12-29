import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { HangarSystem } from '../src/systems/HangarSystem.js';
import { ProgressionSystem } from '../src/systems/ProgressionSystem.js';
import { ResourceSystem } from '../src/systems/ResourceSystem.js';
import { MissionSystem } from '../src/systems/MissionSystem.js';
import { DAILY_MISSION_POOL, DAILY_MISSION_COUNT } from '../src/config/missions.config.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.5.0 daily missions: picks 5 deterministic missions from 30-pool and excludes character skills when locked', () => {
  assert.ok(DAILY_MISSION_POOL.length >= 30);
  const fixedNow = () => new Date(2026, 11, 29, 10, 0, 0);

  const s1 = new StorageSystem(createMemoryStorage());
  const h1 = new HangarSystem(s1);
  const m1 = new MissionSystem({ storage: s1, hangarSystem: h1, now: fixedNow });
  const v1 = m1.getMissionCenterView();

  assert.equal(v1.daily.missions.length, DAILY_MISSION_COUNT);
  for (const dm of v1.daily.missions) {
    assert.ok(!dm.requiresCharacter, `Should not assign character-only mission ${dm.id} when no character unlocked`);
  }

  // Deterministic across fresh instance on same day
  const s2 = new StorageSystem(createMemoryStorage());
  const m2 = new MissionSystem({ storage: s2, hangarSystem: new HangarSystem(s2), now: fixedNow });
  assert.deepEqual(
    m2.getMissionCenterView().daily.missions.map((x) => x.id),
    v1.daily.missions.map((x) => x.id)
  );
});

test('v1.5.0 daily missions: completing all 5 grants daily completion bonus once', () => {
  const storage = new StorageSystem(createMemoryStorage());
  const prog = new ProgressionSystem(storage);
  const res = new ResourceSystem(storage);
  const ms = new MissionSystem({
    storage,
    progressionSystem: prog,
    resourceSystem: res,
    hangarSystem: new HangarSystem(storage),
    now: () => new Date(2026, 11, 29, 10, 0, 0),
  });

  // Push all metrics high enough to complete all 5 daily missions
  ms.recordGameplayEvent(
    {
      enemiesDestroyed: 500,
      elitesDestroyed: 20,
      bossesDefeated: 10,
      levelsCompleted: 10,
      bombsUsed: 20,
      powerUpsCollected: 30,
      noLifeLostClears: 5,
      defaultShipWins: 5,
      hardGamesPlayed: 5,
      hardWins: 5,
      classicGamesPlayed: 5,
      modernGamesPlayed: 5,
      bossRushPlayed: 5,
      gamesPlayed: 10,
      wins: 10,
    },
    { survivalWaveReached: 20, bestRunScore: 50000, bestCombo: 20 }
  );

  const claimRes = ms.claimAll();
  assert.equal(claimRes.claimedCount >= 5, true);
  assert.equal(ms.getMissionCenterView().daily.bonusClaimed, true);
  const creditsAfter = res.getBalance().credits;
  // Claiming again yields 0
  assert.equal(ms.claimAll().claimedCount, 0);
  assert.equal(res.getBalance().credits, creditsAfter);
});
