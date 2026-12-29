import test from 'node:test';
import assert from 'node:assert/strict';

import { CLASSIC_LEVELS } from '../src/levels/classic/classic.levels.js';
import { MODERN_LEVELS } from '../src/levels/modern/modern.levels.js';
import { PLAYABLE_UNITS_CONFIG } from '../src/config/ships.config.js';
import { CHARACTER_COMBAT_CONFIG } from '../src/config/character-combat.config.js';
import { ACHIEVEMENTS_CATALOG } from '../src/config/achievements.config.js';
import { LevelSystem, ENCOUNTER_STATES } from '../src/systems/LevelSystem.js';

test('v1.2.6 gameplay regression: Full catalog integrity (8 Classic, 15 Modern, 16 units, 40 achievements, 5 skills/ultimates)', () => {
  assert.equal(CLASSIC_LEVELS.length, 8);
  assert.equal(MODERN_LEVELS.length, 15);
  assert.equal(PLAYABLE_UNITS_CONFIG.length, 16);
  assert.equal(ACHIEVEMENTS_CATALOG.length, 40);
  assert.equal(Object.keys(CHARACTER_COMBAT_CONFIG).length, 5);
});

test('v1.2.6 gameplay regression: Classic Boss Rush (8 bosses) and Modern Boss Rush (15 bosses) complete without freeze', () => {
  for (const [mode, total] of [
    ['classic', 8],
    ['modern', 15],
  ]) {
    const ls = new LevelSystem();
    ls.startBossRush(mode);
    for (let i = 1; i <= total; i += 1) {
      assert.equal(ls.currentLevelNumber, i);
      ls.encounterState = ENCOUNTER_STATES.BOSS_FIGHT;
      ls.bossSpawned = true;
      const res = ls.onBossDefeated();
      if (i < total) {
        assert.equal(res.campaignComplete, false);
        assert.equal(ls.update(2.5).transitionedToNext, true);
      } else {
        assert.equal(res.campaignComplete, true);
      }
    }
  }
});
