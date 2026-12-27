import test from 'node:test';
import assert from 'node:assert/strict';
import { Dice } from '../js/core/dice.js';
import { calculateMovementPath } from '../js/core/game-rules.js';
import { createGameState } from '../js/core/game-state.js';
import { GameEngine } from '../js/core/game-engine.js';
import { APP_CONFIG } from '../js/config.js';

test('Dadu hanya menghasilkan angka 1 sampai 6', () => {
  for (let i = 0; i < 300; i++) {
    const d = Dice.rollSingle();
    assert.ok(d >= 1 && d <= 6);
  }
});

test('Aturan bounce back, exact, dan direct bekerja sesuai spesifikasi', () => {
  const bounce = calculateMovementPath(98, 5, 100, 'bounce');
  assert.equal(bounce.finalPos, 97);
  assert.equal(bounce.bounced, true);

  const exact = calculateMovementPath(98, 5, 100, 'exact');
  assert.equal(exact.finalPos, 98);
  assert.equal(exact.blocked, true);

  const direct = calculateMovementPath(98, 5, 100, 'direct');
  assert.equal(direct.finalPos, 100);
});

test('GameEngine: tangga, ular, angka 6 extra turn, dan game over', () => {
  const state = createGameState({
    config: { ...APP_CONFIG.DEFAULT_SETUP, boardSize: 100, boardType: 'fixed', extraTurnOnSix: true },
    playersConfig: [
      { id: 'p_1', name: 'A', isBot: false, characterId: 'harimau', color: '#EF4444' },
      { id: 'p_2', name: 'B', isBot: true, characterId: 'panda', color: '#2563EB' }
    ]
  });
  const engine = new GameEngine(state);

  // Move to 4 -> ladder to 14
  const r1 = engine.executeRoll('p_1', 4);
  assert.equal(r1.ok, true);
  assert.equal(r1.ladder.to, 14);
  assert.equal(state.players[0].position, 14);

  // p_2 rolls 6 -> gets extra turn
  const r2 = engine.executeRoll('p_2', 6);
  assert.equal(r2.extraTurn, true);
  assert.equal(engine.getCurrentPlayer().id, 'p_2');

  // Out-of-turn roll rejected
  const bad = engine.executeRoll('p_1', 3);
  assert.equal(bad.ok, false);

  // Force win
  state.players[1].position = 96;
  const winRoll = engine.executeRoll('p_2', 4);
  assert.equal(winRoll.gameOver, true);
  assert.deepEqual(state.rankings, ['p_2', 'p_1']);
});

test('Power Up: Perisai Ular melindungi dari ular', () => {
  const state = createGameState({
    config: { ...APP_CONFIG.DEFAULT_SETUP, boardSize: 100, boardType: 'fixed', powerUpMode: true },
    playersConfig: [
      { id: 'p_1', name: 'A', isBot: false },
      { id: 'p_2', name: 'B', isBot: false }
    ]
  });
  state.players[0].position = 15;
  state.players[0].powerUps.push('perisai');
  const engine = new GameEngine(state);

  const pu = engine.usePowerUp('p_1', 'perisai');
  assert.equal(pu.ok, true);
  assert.equal(state.players[0].hasShield, true);

  // Land on snake head 17 -> blocked by shield
  const roll = engine.executeRoll('p_1', 2);
  assert.equal(roll.shieldBlocked, true);
  assert.equal(state.players[0].position, 17);
  assert.equal(state.players[0].hasShield, false);
});
