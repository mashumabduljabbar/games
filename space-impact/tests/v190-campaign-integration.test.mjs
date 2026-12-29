import test from 'node:test';
import assert from 'node:assert/strict';
import { LevelSystem } from '../src/systems/LevelSystem.js';
import { EventBus } from '../src/core/EventBus.js';

test('v1.9.0 RC campaign & boss rush integration: 8 Classic, 15 Original Boss Rush, 20 Expanded Boss Rush without freeze', () => {
  const ls = new LevelSystem({ eventBus: new EventBus() });

  // Classic Boss Rush: 8 bosses
  ls.startBossRush('classic');
  for (let i = 1; i <= 8; i++) {
    const res = ls.onBossDefeated();
    assert.equal(res.campaignComplete, i === 8);
    if (!res.campaignComplete) ls.update(2.1);
  }

  // Modern Original Boss Rush: 15 bosses
  ls.expandedBossRush = false;
  ls.startBossRush('modern');
  for (let i = 1; i <= 15; i++) {
    const res = ls.onBossDefeated();
    assert.equal(res.campaignComplete, i === 15);
    if (!res.campaignComplete) ls.update(2.1);
  }

  // Modern Expanded Boss Rush: 20 bosses
  ls.expandedBossRush = true;
  ls.startBossRush('modern');
  for (let i = 1; i <= 20; i++) {
    const res = ls.onBossDefeated();
    assert.equal(res.campaignComplete, i === 20);
    if (!res.campaignComplete) ls.update(2.1);
  }

  // Modern Level 15 still triggers Battleworld Escape Sequence
  ls.startCampaignLevel('modern', 15);
  const lv15Res = ls.onBossDefeated();
  assert.equal(lv15Res.startEscape, true);
});
