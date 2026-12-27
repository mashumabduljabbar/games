import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameState } from '../js/core/game-state.js';
import { GameEngine } from '../js/core/game-engine.js';
import { importAllData, MAX_BACKUP_BYTES } from '../js/storage/backup.js';
import { APP_CONFIG } from '../js/config.js';

test('Endurance: 25 permainan penuh 6 pemain pada papan 144 kotak tanpa deadlock', () => {
  const t0 = performance.now();
  let totalRolls = 0;

  for (let g = 0; g < 25; g++) {
    const state = createGameState({
      config: { ...APP_CONFIG.DEFAULT_SETUP, boardSize: 144, boardType: g % 2 === 0 ? 'fixed' : 'random', powerUpMode: true, determineAllRanks: true },
      playersConfig: Array.from({ length: 6 }, (_, i) => ({
        id: `p_${i + 1}`,
        name: `Pemain ${i + 1}`,
        isBot: i > 0,
        characterId: 'harimau',
        color: APP_CONFIG.PLAYER_COLORS[i]
      }))
    });
    const engine = new GameEngine(state);
    let safety = 0;
    while (engine.sm.current !== 'GAME_OVER' && safety < 5000) {
      const curr = engine.getCurrentPlayer();
      const res = engine.executeRoll(curr.id);
      assert.equal(res.ok, true);
      totalRolls++;
      safety++;
    }
    assert.equal(engine.sm.current, 'GAME_OVER', `Game ${g} tidak selesai dalam 5000 giliran`);
    assert.equal(state.rankings.length, 6);
  }

  const elapsedMs = performance.now() - t0;
  console.log(`Endurance 25x 6P 144-cell: ${totalRolls} rolls in ${elapsedMs.toFixed(1)} ms`);
  assert.ok(elapsedMs < 15000);
});

test('Backup import menolak file melebihi batas aman 2 MB', async () => {
  const oversized = { app: 'ular-tangga-nusantara', schemaVersion: 1, payload: { blob: 'a'.repeat(MAX_BACKUP_BYTES + 100) } };
  const res = await importAllData(oversized);
  assert.equal(res.valid, false);
});
