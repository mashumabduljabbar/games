import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { SHIPS_CONFIG, DEFAULT_SHIP_ID } from '../src/config/ships.config.js';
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

test('v1.1.0: SHIPS_CONFIG defines 11 playable ships and all 11 PNG sprites exist locally', () => {
  assert.equal(SHIPS_CONFIG.length, 11);
  const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const ship of SHIPS_CONFIG) {
    const abs = path.join(ROOT, ship.spritePath.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Missing ship sprite: ${ship.spritePath}`);
    const header = fs.readFileSync(abs).subarray(0, 8);
    assert.ok(header.equals(PNG_SIG), `Invalid PNG signature: ${ship.spritePath}`);
  }
});

test('v1.1.0: HangarSystem supports default ship, locked guard, Campaign Unlock, and Retroactive Unlock', () => {
  const mem = createMemoryStorage();
  const storage = new StorageSystem(mem);
  const hangar = new HangarSystem(storage);

  assert.equal(hangar.getSelectedShipId(), DEFAULT_SHIP_ID);
  assert.equal(hangar.getSummary().unlocked, 1);

  // Locked ship cannot be selected
  const lockedRes = hangar.selectShip('milano_vanguard');
  assert.equal(lockedRes.ok, false);

  // Retroactive unlock when player already completed Modern Lv 05
  storage.completeCampaignLevel('modern', 'normal', 5, 15);
  const newly = hangar.syncRetroactiveUnlocks();
  assert.ok(newly.some((s) => s.id === 'milano_vanguard'));
  assert.ok(newly.some((s) => s.id === 'asgard_valkyrie'));

  // Now unlocked ship can be selected and persists in settings
  const selRes = hangar.selectShip('asgard_valkyrie');
  assert.equal(selRes.ok, true);
  assert.equal(hangar.getSelectedShipId(), 'asgard_valkyrie');
});

test('v1.1.0: GameEngine applies selected ship stats and records selectedUnitId in Score History', () => {
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};

  const engine = new GameEngine();
  engine.startGame({
    visualMode: 'modern',
    gameType: 'campaign',
    difficulty: 'normal',
    levelNumber: 1,
    selectedUnitId: 'multiverse_aegis',
  });

  // Multiverse Aegis has +45 maxHpBonus and +1 startingBombsBonus
  assert.equal(engine.player.shipId, 'multiverse_aegis');
  assert.equal(engine.player.maxHp, 145);
  assert.equal(engine.player.bombs, 2);

  const summary = engine.getRunSummary(false);
  assert.equal(summary.selectedUnitId, 'multiverse_aegis');

  const storage = new StorageSystem(createMemoryStorage());
  const saved = storage.saveScoreEntry({ ...summary, playerName: 'Commander' });
  assert.equal(saved.ok, true);
  assert.equal(saved.record.selectedUnitId, 'multiverse_aegis');
  engine.stopLoop();
});
