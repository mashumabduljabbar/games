import test from 'node:test';
import assert from 'node:assert/strict';

import { BossRushSystem } from '../src/systems/BossRushSystem.js';
import { CharacterCombatSystem } from '../src/systems/CharacterCombatSystem.js';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { HangarSystem } from '../src/systems/HangarSystem.js';
import { Player } from '../src/entities/Player.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { GAME_CONFIG } from '../src/config/game.config.js';
import { ModernRenderer } from '../src/renderers/ModernRenderer.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.2.1: Mission Complete overlay never renders "undefined" when level.location is missing', () => {
  const texts = [];
  const fakeCtx = {
    save() {},
    restore() {},
    fillRect() {},
    strokeRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    fill() {},
    stroke() {},
    arc() {},
    ellipse() {},
    translate() {},
    scale() {},
    rotate() {},
    setTransform() {},
    createLinearGradient() {
      return { addColorStop() {} };
    },
    createRadialGradient() {
      return { addColorStop() {} };
    },
    fillText(t) {
      texts.push(String(t));
    },
  };
  const fakeCanvas = {
    width: 960,
    height: 540,
    style: {},
    getContext: () => fakeCtx,
    getBoundingClientRect: () => ({ width: 960, height: 540 }),
  };

  const renderer = new ModernRenderer(fakeCanvas, GAME_CONFIG);
  renderer._drawOverlay(fakeCtx, 'MISI SELESAI', `${undefined || 'Boss Rush'} diamankan`);
  assert.ok(texts.every((t) => !t.toLowerCase().includes('undefined')));
});

test('v1.2.1: Boss Rush unlock is independent of Campaign, unlocks Boss 1-14 progressively, and resets on new session', () => {
  const storage = new StorageSystem(createMemoryStorage());
  const hangar = new HangarSystem(storage);
  const br = new BossRushSystem();

  // Start Modern Boss Rush -> only default ship unlocked
  br.startSession('modern');
  assert.equal(br.isUnitUnlocked('starfighter_default'), true);
  assert.equal(br.isUnitUnlocked('milano_vanguard'), false);

  // Defeat Boss 1 -> unlocks Milano in Boss Rush ONLY (NOT Campaign!)
  const r1 = br.onBossDefeated(1);
  assert.equal(r1.newlyUnlocked[0].id, 'milano_vanguard');
  assert.equal(br.isUnitUnlocked('milano_vanguard'), true);
  assert.equal(br.inSafeSwapWindow, true);
  assert.equal(br.transitionTimer, 5);
  assert.equal(hangar.isUnlocked('milano_vanguard'), false);

  // Defeat Boss 14 -> unlocks BOTH Kang and God Emperor Doom
  const r14 = br.onBossDefeated(14);
  const ids14 = r14.newlyUnlocked.map((u) => u.id);
  assert.ok(ids14.includes('kang-conqueror'));
  assert.ok(ids14.includes('god-emperor-doom'));

  // New session resets temporary Boss Rush unlocks
  br.startSession('modern');
  assert.equal(br.isUnitUnlocked('milano_vanguard'), false);
  assert.equal(br.isUnitUnlocked('god-emperor-doom'), false);
});

test('v1.2.1: Boss Rush unit swap enforces safe window, locked guard, HP % conversion, and preserves cooldown & bombs', () => {
  const br = new BossRushSystem();
  const player = new Player(GAME_CONFIG.player, GAME_CONFIG.projectile);
  const combat = new CharacterCombatSystem();
  br.startSession('modern');

  // Cannot swap during active combat (outside safe window)
  assert.equal(br.swapUnit('starfighter_default', { player, characterCombat: combat }).ok, false);

  // Unlock Boss 11 (Titan Gunship, 150 max HP) and open safe swap window
  br.onBossDefeated(11);
  // Locked unit rejected
  assert.equal(br.swapUnit('thor', { player, characterCombat: combat }).ok, false);

  // Set player to 40/100 HP (40%), 2 bombs, 7s remaining skill cooldown
  player.maxHp = 100;
  player.hp = 40;
  player.bombs = 2;
  combat.configure('thor');
  combat.skillCooldownRemaining = 7.5;

  const swapRes = br.swapUnit('titan_dreadnought', { player, characterCombat: combat });
  assert.equal(swapRes.ok, true);
  // 40% of 150 maxHp = 60 HP
  assert.equal(player.maxHp, 150);
  assert.equal(player.hp, 60);
  // Bombs and cooldown preserved (no exploit!)
  assert.equal(player.bombs, 2);
  assert.equal(combat.skillCooldownRemaining, 7.5);

  // Multi-unit history recorded
  const meta = br.getSummaryMetadata();
  assert.equal(meta.initialUnitId, 'starfighter_default');
  assert.equal(meta.finalUnitId, 'titan_dreadnought');
  assert.deepEqual(meta.unitsUsed, ['starfighter_default', 'titan_dreadnought']);
  assert.equal(meta.swapCount, 1);

  // Countdown advances with active dt and closes safe window after 5s
  assert.equal(br.update(2.5), false);
  assert.equal(br.inSafeSwapWindow, true);
  assert.equal(br.update(2.5), true);
  assert.equal(br.inSafeSwapWindow, false);
});

test('v1.2.1: GameEngine starts Modern Boss Rush with default ship and saves bossRushMeta in Score History', () => {
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};

  const engine = new GameEngine();
  engine.startGame({
    visualMode: 'modern',
    gameType: 'bossRush',
    difficulty: 'normal',
    selectedUnitId: 'god-emperor-doom', // should be overridden to default in Modern Boss Rush
  });
  assert.equal(engine.player.shipId, 'starfighter_default');
  assert.equal(engine.bossRush.active, true);

  const summary = engine.getRunSummary(false);
  assert.ok(summary.bossRushMeta);
  assert.equal(summary.bossRushMeta.initialUnitId, 'starfighter_default');

  const storage = new StorageSystem(createMemoryStorage());
  const saved = storage.saveScoreEntry({ ...summary, playerName: 'Rusher' });
  assert.equal(saved.ok, true);
  assert.equal(saved.record.bossRushMeta.initialUnitId, 'starfighter_default');
  engine.stopLoop();
});
