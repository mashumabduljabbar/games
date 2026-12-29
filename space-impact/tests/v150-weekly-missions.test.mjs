import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { ResourceSystem } from '../src/systems/ResourceSystem.js';
import { MissionSystem } from '../src/systems/MissionSystem.js';
import { WEEKLY_MISSIONS } from '../src/config/missions.config.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.5.0 weekly missions: 7 missions rotate on Monday and archive unclaimed completed rewards to inbox', () => {
  assert.equal(WEEKLY_MISSIONS.length, 7);
  let current = new Date(2026, 11, 29, 12, 0, 0); // Tuesday
  const storage = new StorageSystem(createMemoryStorage());
  const resSys = new ResourceSystem(storage);
  const ms = new MissionSystem({ storage, resourceSystem: resSys, now: () => current });

  const week1 = ms.getMissionCenterView().weekly.periodId;
  // Complete Galactic Hunter (1000 kills) but do NOT claim yet
  ms.recordGameplayEvent({ enemiesDestroyed: 1000 });
  assert.equal(ms.getMissionCenterView().weekly.missions[0].status, 'completed');

  // Advance to next Monday -> rotates weekly period, archives unclaimed reward to inbox
  current = new Date(2027, 0, 4, 0, 5, 0);
  const view2 = ms.getMissionCenterView();
  assert.notEqual(view2.weekly.periodId, week1);
  assert.equal(view2.weekly.missions[0].progress, 0);
  assert.ok(view2.unclaimedInbox.some((i) => i.missionId === 'w_galactic_hunter'));

  // Claim from inbox succeeds and grants credits
  const inboxItem = view2.unclaimedInbox.find((i) => i.missionId === 'w_galactic_hunter');
  const claim = ms.claimMission('inbox', inboxItem.claimKey);
  assert.equal(claim.ok, true);
  assert.equal(resSys.getBalance().credits, 1200);
});
