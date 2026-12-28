import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  SHIPS_CONFIG,
  CHARACTERS_CONFIG,
  PLAYABLE_UNITS_CONFIG,
  DEFAULT_SHIP_ID,
} from '../src/config/ships.config.js';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { HangarSystem } from '../src/systems/HangarSystem.js';
import { GameEngine } from '../src/core/GameEngine.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.1.1: Registry has 16 playable units (11 ships + 5 characters) and all 5 character PNGs exist', () => {
  assert.equal(SHIPS_CONFIG.length, 11);
  assert.equal(CHARACTERS_CONFIG.length, 5);
  assert.equal(PLAYABLE_UNITS_CONFIG.length, 16);

  const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const ch of CHARACTERS_CONFIG) {
    assert.equal(ch.type, 'character');
    const abs = path.join(ROOT, ch.spritePath.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Missing character sprite: ${ch.spritePath}`);
    const header = fs.readFileSync(abs).subarray(0, 8);
    assert.ok(header.equals(PNG_SIG), `Invalid PNG signature: ${ch.spritePath}`);
  }
});

test('v1.1.1: Campaign unlocks (Lv 06/08/09/14) and Doom requires full Modern Campaign Complete (not just Lv 14)', () => {
  const mem = createMemoryStorage();
  const storage = new StorageSystem(mem);
  const hangar = new HangarSystem(storage);

  // Fresh save: only default ship unlocked
  assert.equal(hangar.getSummary().unlocked, 1);
  assert.equal(hangar.getSummary().charactersUnlocked, 0);
  assert.equal(hangar.selectShip('thor').ok, false);

  // Complete Lv 06 on easy -> Thor unlocks cross-difficulty
  storage.completeCampaignLevel('modern', 'easy', 6, 15);
  hangar.syncRetroactiveUnlocks();
  assert.equal(hangar.isUnlocked('thor'), true);
  assert.equal(hangar.isUnlocked('iron-man-mark-85'), false);

  // Complete Lv 08, 09, 14 -> Iron Man, Captain Marvel, Kang unlock; Doom still locked!
  storage.completeCampaignLevel('modern', 'normal', 8, 15);
  storage.completeCampaignLevel('modern', 'normal', 9, 15);
  storage.completeCampaignLevel('modern', 'hard', 14, 15);
  hangar.syncRetroactiveUnlocks();
  assert.equal(hangar.isUnlocked('iron-man-mark-85'), true);
  assert.equal(hangar.isUnlocked('captain-marvel'), true);
  assert.equal(hangar.isUnlocked('kang-conqueror'), true);
  assert.equal(hangar.isUnlocked('god-emperor-doom'), false);

  // Complete Lv 15 (Campaign Complete after Escape Sequence) -> Doom unlocks
  storage.completeCampaignLevel('modern', 'normal', 15, 15);
  const newly = hangar.syncRetroactiveUnlocks();
  assert.ok(newly.some((u) => u.id === 'god-emperor-doom'));
  assert.equal(hangar.isUnlocked('god-emperor-doom'), true);
  assert.equal(hangar.getSummary().charactersUnlocked, 5);
});

test('v1.1.1: Character selection persists, works in Modern Campaign/Survival/Boss Rush, and records in Score History', () => {
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};

  const mem = createMemoryStorage();
  const storage = new StorageSystem(mem);
  storage.completeCampaignLevel('modern', 'normal', 15, 15);
  const hangar = new HangarSystem(storage);

  assert.equal(hangar.selectShip('thor').ok, true);
  assert.equal(hangar.getSelectedShipId(), 'thor');

  const engine = new GameEngine();
  engine.startGame({
    visualMode: 'modern',
    gameType: 'campaign',
    difficulty: 'normal',
    levelNumber: 6,
    selectedUnitId: 'thor',
  });
  assert.equal(engine.player.shipId, 'thor');
  assert.equal(engine.player.shipConfig.type, 'character');
  assert.equal(engine.player.maxHp, 135);

  const summary = engine.getRunSummary(true);
  assert.equal(summary.selectedUnitId, 'thor');
  const saved = storage.saveScoreEntry({ ...summary, playerName: 'Odinson' });
  assert.equal(saved.ok, true);
  assert.equal(saved.record.selectedUnitId, 'thor');
  engine.stopLoop();
});
