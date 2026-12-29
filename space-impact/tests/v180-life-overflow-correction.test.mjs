import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_CONFIG } from '../src/config/game.config.js';
import { Player } from '../src/entities/Player.js';

function totalCapacity(p) {
  return p.hp + (p.lives - 1) * p.maxHp;
}

test('v1.8.0 P0 Life Overflow: all 7 mandatory spec examples & Conservation of Health invariant', () => {
  // 1. 5 nyawa, HP 80/100, healing 30 -> 6 nyawa, HP 10/100
  let p = new Player(GAME_CONFIG.player);
  p.hp = 80;
  let before = totalCapacity(p);
  p.heal(30, { allowOverflow: true });
  assert.equal(p.lives, 6);
  assert.equal(p.hp, 10);
  assert.equal(totalCapacity(p), before + 30);

  // 2. 5 nyawa, HP 90/100, healing 30 -> 6 nyawa, HP 20/100
  p = new Player(GAME_CONFIG.player);
  p.hp = 90;
  before = totalCapacity(p);
  p.heal(30, { allowOverflow: true });
  assert.equal(p.lives, 6);
  assert.equal(p.hp, 20);
  assert.equal(totalCapacity(p), before + 30);

  // 3. 5 nyawa, HP 100/100, healing 30 -> 6 nyawa, HP 30/100
  p = new Player(GAME_CONFIG.player);
  p.hp = 100;
  before = totalCapacity(p);
  p.heal(30, { allowOverflow: true });
  assert.equal(p.lives, 6);
  assert.equal(p.hp, 30);
  assert.equal(totalCapacity(p), before + 30);

  // 4. 5 nyawa, HP 70/100, healing 30 -> 5 nyawa, HP 100/100
  p = new Player(GAME_CONFIG.player);
  p.hp = 70;
  p.heal(30, { allowOverflow: true });
  assert.equal(p.lives, 5);
  assert.equal(p.hp, 100);

  // 5. 5 nyawa, HP 130/150, healing 45 -> 6 nyawa, HP 25/150
  p = new Player(GAME_CONFIG.player);
  p.maxHp = 150;
  p.hp = 130;
  before = totalCapacity(p);
  p.heal(45, { allowOverflow: true });
  assert.equal(p.lives, 6);
  assert.equal(p.hp, 25);
  assert.equal(totalCapacity(p), before + 45);

  // 6. 9 nyawa, HP 90/100, healing 30 -> 10 nyawa, HP 20/100
  p = new Player(GAME_CONFIG.player);
  p.addLife(4); // 5 -> 9
  p.hp = 90;
  p.heal(30, { allowOverflow: true });
  assert.equal(p.lives, 10);
  assert.equal(p.hp, 20);

  // 7. 10 nyawa, HP 90/100, healing 30 -> 10 nyawa, HP 100/100 (capped)
  p = new Player(GAME_CONFIG.player);
  p.addLife(5); // 5 -> 10
  p.hp = 90;
  const r7 = p.heal(30, { allowOverflow: true });
  assert.equal(p.lives, 10);
  assert.equal(p.hp, 100);
  assert.equal(r7.atMaxCapacity, true);
});

test('v1.8.0 P0 Life Overflow: 1UP preserves active HP and >100% healing converts multiple lives', () => {
  const p = new Player(GAME_CONFIG.player);
  p.hp = 40;
  p.addLife(1);
  assert.equal(p.lives, 6);
  assert.equal(p.hp, 40, '1UP must NOT reset active HP to full');

  // >100% healing: 40 + 250 = 290 -> +2 lives (8), active HP 90
  p.heal(250, { allowOverflow: true });
  assert.equal(p.lives, 8);
  assert.equal(p.hp, 90);
});
