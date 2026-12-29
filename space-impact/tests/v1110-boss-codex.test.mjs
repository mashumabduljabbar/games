import test from 'node:test';
import assert from 'node:assert/strict';
import { BossCodexSystem, THREAT_TIERS } from '../src/systems/BossCodexSystem.js';

function createMockStorage() {
  return { data: {}, save() {} };
}

test('v1.11.0 BossCodexSystem exposes all 28 unique bosses (8 Classic + 15 Original + 5 Expanded) with filters & search', () => {
  const storage = createMockStorage();
  const codex = new BossCodexSystem({ storage });
  const all = codex.getAllBosses();
  assert.equal(all.length, 28);
  assert.equal(codex.filterBosses({ filter: 'classic' }).length, 8);
  assert.equal(codex.filterBosses({ filter: 'modern' }).length, 20);
  assert.equal(codex.filterBosses({ filter: 'original' }).length, 15);
  assert.equal(codex.filterBosses({ filter: 'expanded' }).length, 5);
  assert.equal(codex.filterBosses({ filter: 'defeated' }).length, 0);
  assert.equal(codex.filterBosses({ filter: 'undefeated' }).length, 28);

  const searchHela = codex.filterBosses({ query: 'hela' });
  assert.equal(searchHela.length, 1);
  assert.equal(searchHela[0].location, 'Asgard');

  const searchOmniversal = codex.filterBosses({ threatTier: THREAT_TIERS.OMNIVERSAL });
  assert.equal(searchOmniversal.length, 5);
});

test('v1.11.0 BossCodexSystem detail uses gameplay spritePath & VFX, detects missing assets, and never mutates progress on browse', () => {
  const storage = createMockStorage();
  const loadedPaths = new Set([
    './assets/modern/bosses/laufey/sprite.png',
    './assets/modern/bosses/laufey/portrait.png',
    './assets/modern/vfx/ice_crystal.png',
    './assets/modern/vfx/energy_spear.png',
    './assets/modern/vfx/cosmic_beam.png',
  ]);
  const mockAm = {
    getAssetStatus: (p) => (loadedPaths.has(p) ? 'loaded' : 'unloaded'),
  };
  const codex = new BossCodexSystem({ storage, assetManager: mockAm });

  const laufey = codex.getBossById('modern_01');
  assert.equal(laufey.spritePath, './assets/modern/bosses/laufey/sprite.png');
  assert.equal(laufey.attacks.length, 3);
  assert.ok(laufey.hpByDifficulty.easy < laufey.hpByDifficulty.normal);
  assert.ok(laufey.hpByDifficulty.normal < laufey.hpByDifficulty.hard);

  // Asset verification detects loaded Laufey vs unloaded Galactus
  assert.equal(codex.verifyBossAssets(laufey).ok, true);
  const galactus = codex.getBossById('modern_09');
  assert.equal(codex.verifyBossAssets(galactus).ok, false);
  const report = codex.verifyAllAssets();
  assert.equal(report.total, 28);
  assert.ok(report.issueCount > 0, 'Must honestly report unloaded assets');

  // Browsing never modifies progress
  assert.equal(codex.getBossProgress('modern_01').defeated, false);

  // Recording victory updates progress & filter
  codex.recordVictory('modern_01', { difficulty: 'hard', mode: 'advanced_boss_rush', durationSec: 42 });
  assert.equal(codex.filterBosses({ filter: 'defeated' }).length, 1);
  assert.equal(codex.getBossProgress('modern_01').wins, 1);
  assert.equal(codex.getBossProgress('modern_01').highestDifficulty, 'hard');
});
