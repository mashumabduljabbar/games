import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_CONFIG } from '../src/config/game.config.js';
import { Player } from '../src/entities/Player.js';

test('v1.9.0 RC life overflow regression: Conservation of Health invariant holds across all mandatory cases', () => {
  const cases = [
    { startLives: 5, maxHp: 100, hp: 80, heal: 30, expLives: 6, expHp: 10 },
    { startLives: 5, maxHp: 100, hp: 90, heal: 30, expLives: 6, expHp: 20 },
    { startLives: 5, maxHp: 100, hp: 100, heal: 30, expLives: 6, expHp: 30 },
    { startLives: 5, maxHp: 100, hp: 70, heal: 30, expLives: 5, expHp: 100 },
    { startLives: 9, maxHp: 100, hp: 90, heal: 30, expLives: 10, expHp: 20 },
    { startLives: 10, maxHp: 100, hp: 90, heal: 30, expLives: 10, expHp: 100 },
  ];
  for (const c of cases) {
    const p = new Player({ ...GAME_CONFIG.player, startingLives: c.startLives, maxHp: c.maxHp });
    p.hp = c.hp;
    p.heal(c.heal, { allowOverflow: true });
    assert.equal(p.lives, c.expLives);
    assert.equal(p.hp, c.expHp);
  }
});
