import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createGameState } from '../js/core/game-state.js';
import { GameEngine } from '../js/core/game-engine.js';
import { APP_CONFIG } from '../js/config.js';
import { ICONS } from '../js/utils/icons.js';
import { audioManager } from '../js/services/audio-manager.js';

test('Snake Protection: 3x ular berturut-turut membuka Perisai Anti Ular & prioritas di atas Power Up', () => {
  const state = createGameState({
    config: { ...APP_CONFIG.DEFAULT_SETUP, boardSize: 100, boardType: 'fixed', snakeProtectionEnabled: true },
    playersConfig: [
      { id: 'p_1', name: 'A', isBot: false },
      { id: 'p_2', name: 'B', isBot: false }
    ]
  });
  const engine = new GameEngine(state);
  const p1 = state.players[0];

  // Snake 17 -> 7 on fixed 100 board
  for (let hit = 1; hit <= 3; hit++) {
    p1.position = 15;
    state.currentPlayerIndex = 0;
    const r = engine.executeRoll('p_1', 2);
    assert.equal(r.snake.from, 17);
    assert.equal(p1.position, 7);
    if (hit < 3) {
      assert.equal(p1.consecutiveSnakeHits, hit);
      assert.equal(p1.snakeProtectionAvailable, false);
    } else {
      assert.equal(r.snakeProtectionEarnedNow, true);
      assert.equal(p1.snakeProtectionAvailable, true);
      assert.equal(p1.consecutiveSnakeHits, 0);
    }
  }

  // Safe turn does NOT remove earned shield
  state.currentPlayerIndex = 0;
  engine.executeRoll('p_1', 1);
  assert.equal(p1.snakeProtectionAvailable, true);

  // Give player powerup shield too; snake_pity_protection must be consumed FIRST
  p1.hasShield = true;
  p1.position = 15;
  state.currentPlayerIndex = 0;
  const protectedRoll = engine.executeRoll('p_1', 2);
  assert.equal(protectedRoll.shieldBlocked, true);
  assert.equal(protectedRoll.shieldSource, 'snake_pity_protection');
  assert.equal(p1.position, 17); // stayed on snake head!
  assert.equal(p1.snakeProtectionAvailable, false);
  assert.equal(p1.hasShield, true); // powerup shield preserved!
});

test('Snake Protection: kotak aman sebelum 3x mereset streak ke 0', () => {
  const state = createGameState({
    config: { ...APP_CONFIG.DEFAULT_SETUP, boardSize: 100, boardType: 'fixed', snakeProtectionEnabled: true },
    playersConfig: [{ id: 'p_1', name: 'A' }, { id: 'p_2', name: 'B' }]
  });
  const engine = new GameEngine(state);
  const p1 = state.players[0];

  p1.position = 15;
  engine.executeRoll('p_1', 2); // hit snake 1
  assert.equal(p1.consecutiveSnakeHits, 1);

  state.currentPlayerIndex = 0;
  engine.executeRoll('p_1', 1); // safe cell 8
  assert.equal(p1.consecutiveSnakeHits, 0);
});

test('Total pencapaian v2.1.0 minimal 66 unik, ikon SVG & diagnostik audio tersedia', () => {
  const achs = JSON.parse(fs.readFileSync(new URL('../data/achievements.json', import.meta.url), 'utf8'));
  assert.ok(achs.length >= 66);
  assert.equal(new Set(achs.map(a => a.id)).size, achs.length);
  assert.ok(ICONS.shield.includes('<svg'));
  assert.ok(ICONS.history.includes('<svg'));
  const diag = audioManager.getDiagnostics();
  assert.equal(typeof diag.contextState, 'string');
});
