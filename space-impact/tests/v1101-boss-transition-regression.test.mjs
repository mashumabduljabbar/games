import test from 'node:test';
import assert from 'node:assert/strict';
import { LevelSystem } from '../src/systems/LevelSystem.js';
import { EventBus } from '../src/core/EventBus.js';

test('v1.10.1 boss transition regression: Advanced Original (15) and Advanced Expanded (20) complete without freeze', () => {
  const ls = new LevelSystem({ eventBus: new EventBus() });
  ls.advancedBossRush = true;
  ls.expandedBossRush = false;
  ls.startBossRush('modern');
  for (let i = 1; i <= 15; i++) {
    const r = ls.onBossDefeated();
    assert.equal(r.campaignComplete, i === 15);
    if (!r.campaignComplete) ls.update(2.1);
  }

  ls.expandedBossRush = true;
  ls.startBossRush('modern');
  for (let i = 1; i <= 20; i++) {
    const r = ls.onBossDefeated();
    assert.equal(r.campaignComplete, i === 20);
    if (!r.campaignComplete) ls.update(2.1);
  }
});
