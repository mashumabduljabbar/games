import test from 'node:test';
import assert from 'node:assert/strict';
import { LocalSessionAdapter, LanSessionAdapter, OnlineSessionAdapter } from '../js/multiplayer/session-adapters.js';
import { createGameState } from '../js/core/game-state.js';
import { GameEngine } from '../js/core/game-engine.js';
import { APP_CONFIG } from '../js/config.js';

test('LocalSessionAdapter menjalankan roll melalui GameEngine', () => {
  const gs = createGameState({
    config: { ...APP_CONFIG.DEFAULT_SETUP, boardSize: 36, boardType: 'fixed' },
    playersConfig: [
      { id: 'p_1', name: 'A', isBot: false },
      { id: 'p_2', name: 'B', isBot: true }
    ]
  });
  const adapter = new LocalSessionAdapter(new GameEngine(gs));
  assert.equal(adapter.isAvailable(), true);
  const res = adapter.sendRollRequest('p_1', { rollId: 'r1', power: 50, holdDurationMs: 200, method: 'interactive' });
  assert.equal(res.ok, true);
});

test('OnlineSessionAdapter (Jalur A) jujur melaporkan belum tersedia tanpa backend', () => {
  const online = new OnlineSessionAdapter();
  assert.equal(online.isAvailable(), false);
  assert.ok(online.getUnavailableReason().includes('memerlukan layanan tambahan'));

  const lan = new LanSessionAdapter();
  assert.equal(lan.mode, 'lan');
});
