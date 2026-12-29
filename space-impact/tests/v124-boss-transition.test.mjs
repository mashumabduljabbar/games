import test from 'node:test';
import assert from 'node:assert/strict';

import { LevelSystem, ENCOUNTER_STATES } from '../src/systems/LevelSystem.js';

test('v1.2.4: Full 15-boss Modern Boss Rush sequence transitions cleanly with valid Modern levels and never hangs', () => {
  const ls = new LevelSystem();
  ls.startBossRush('modern');

  for (let bossNum = 1; bossNum <= 15; bossNum += 1) {
    assert.equal(ls.currentLevelNumber, bossNum);
    assert.ok(ls.currentLevel.location, `Boss #${bossNum} must have a valid Modern location`);
    assert.ok(ls.getActiveBossConfig().name, `Boss #${bossNum} must have a valid boss name`);

    // Simulate entering boss fight
    ls.encounterState = ENCOUNTER_STATES.BOSS_FIGHT;
    ls.bossSpawned = true;

    const defeatRes = ls.onBossDefeated();
    // Duplicate onBossDefeated call is safely ignored
    const dupRes = ls.onBossDefeated();
    assert.equal(dupRes.nextLevel, null);

    if (bossNum < 15) {
      assert.equal(defeatRes.campaignComplete, false);
      assert.equal(defeatRes.nextLevel, bossNum + 1);
      // Advance transition timer
      const upd = ls.update(2.5);
      assert.equal(upd.transitionedToNext, true);
      assert.equal(ls.encounterState, ENCOUNTER_STATES.LEVEL_INTRO);
    } else {
      assert.equal(defeatRes.campaignComplete, true);
      assert.equal(ls.campaignComplete, true);
    }
  }
});
