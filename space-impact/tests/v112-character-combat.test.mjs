import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { CHARACTER_COMBAT_CONFIG } from '../src/config/character-combat.config.js';
import { CharacterCombatSystem } from '../src/systems/CharacterCombatSystem.js';
import { EntityManager } from '../src/core/EntityManager.js';
import { Enemy } from '../src/entities/Enemy.js';
import { Boss } from '../src/entities/Boss.js';
import { Player } from '../src/entities/Player.js';
import { GAME_CONFIG } from '../src/config/game.config.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function makePlayer() {
  const p = new Player(GAME_CONFIG.player, GAME_CONFIG.projectile);
  p.bombs = 1;
  return p;
}

test('v1.1.2: Combat registry has 5 character profiles and all 15 SVG ability icons exist locally', () => {
  const keys = Object.keys(CHARACTER_COMBAT_CONFIG);
  assert.equal(keys.length, 5);
  for (const cfg of Object.values(CHARACTER_COMBAT_CONFIG)) {
    for (const rel of [cfg.specialSkill.iconPath, cfg.ultimate.iconPath, cfg.shieldProfile.iconPath]) {
      const abs = path.join(ROOT, rel.replace(/^\.\//, ''));
      assert.ok(fs.existsSync(abs), `Missing ability icon: ${rel}`);
    }
  }
});

test('v1.1.2: Thor Chain Lightning respects max 4 targets, no duplicate hits, and rejects without consuming CD when no target', () => {
  const combat = new CharacterCombatSystem();
  combat.configure('thor');
  const player = makePlayer();
  const entities = new EntityManager();

  // No targets -> rejected without starting cooldown
  const emptyRes = combat.activateSpecialSkill({ player, entities });
  assert.equal(emptyRes.activated, false);
  assert.equal(combat.skillCooldownRemaining, 0);

  // Add 6 enemies -> Chain Lightning hits at most 4 unique enemies
  let hitCount = 0;
  for (let i = 0; i < 6; i += 1) {
    const e = new Enemy({
      x: 300 + i * 50,
      y: 250,
      width: 32,
      height: 32,
      speed: 80,
      hp: 100,
      score: 100,
    });
    const origTake = e.takeDamage.bind(e);
    e.takeDamage = (d) => {
      hitCount += 1;
      return origTake(d);
    };
    entities.addEnemy(e);
  }

  const res = combat.activateSpecialSkill({ player, entities });
  assert.equal(res.activated, true);
  assert.equal(hitCount, 4);
  assert.equal(combat.skillCooldownRemaining, 12);
  // Cannot activate while on cooldown
  assert.equal(combat.activateSpecialSkill({ player, entities }).activated, false);
});

test('v1.1.2: Iron Man Micro Missile Barrage spawns max 6 homing missiles', () => {
  const combat = new CharacterCombatSystem();
  combat.configure('iron-man-mark-85');
  const player = makePlayer();
  const entities = new EntityManager();

  const res = combat.activateSpecialSkill({ player, entities });
  assert.equal(res.activated, true);
  assert.equal(entities.projectiles.length, 6);
  assert.ok(entities.projectiles.every((p) => p.homing === true));
});

test('v1.1.2: Captain Marvel Binary Charge boosts stats and expires cleanly', () => {
  const combat = new CharacterCombatSystem();
  combat.configure('captain-marvel');
  const player = makePlayer();

  assert.equal(combat.getPlayerBuffMultipliers().damageBonus, 0);
  combat.activateSpecialSkill({ player, entities: new EntityManager() });
  assert.equal(combat.getPlayerBuffMultipliers().damageBonus, 0.2);
  assert.equal(combat.getPlayerBuffMultipliers().speedBonus, 0.15);

  // Advance active gameplay time past 6s duration
  combat.update(6.5, { player, entities: new EntityManager() });
  assert.equal(combat.getPlayerBuffMultipliers().damageBonus, 0);
  assert.equal(combat.getPlayerBuffMultipliers().speedBonus, 0);
});

test('v1.1.2: Kang Time Distortion applies 0.6 enemy scale without altering global dt and cleans up', () => {
  const combat = new CharacterCombatSystem();
  combat.configure('kang-conqueror');
  const player = makePlayer();

  assert.equal(combat.getEnemyTimeScale(), 1.0);
  combat.activateSpecialSkill({ player, entities: new EntityManager() });
  assert.equal(combat.getEnemyTimeScale(), 0.6);

  combat.update(5.2, { player, entities: new EntityManager() });
  assert.equal(combat.getEnemyTimeScale(), 1.0);
});

test('v1.1.2: Doom Reality Manipulation does NOT pull boss and Ultimate costs 1 Mega Bomb with duplicate lock', () => {
  const combat = new CharacterCombatSystem();
  combat.configure('god-emperor-doom');
  const player = makePlayer();
  const entities = new EntityManager();
  const boss = new Boss({
    id: 'test_boss',
    name: 'Test Boss',
    width: 100,
    height: 100,
    maxHp: 1000,
    entryX: 700,
    entrySpeed: 100,
    moveSpeedY: 0,
    contactDamage: 20,
    score: 1000,
    phases: [{ threshold: 1.0, fireInterval: 2, pattern: 'single', projectileSpeed: 200, projectileDamage: 10 }],
  });
  boss.entering = false;
  boss.x = 700;
  boss.y = 260;
  entities.setBoss(boss);

  combat.activateSpecialSkill({ player, entities });
  combat.update(0.5, { player, entities });
  // Boss position untouched by Reality Manipulation
  assert.equal(boss.x, 700);
  assert.equal(boss.y, 260);

  // Ultimate uses 1 Mega Bomb
  const ult1 = combat.activateUltimate({ player, entities });
  assert.equal(ult1.activated, true);
  assert.equal(player.bombs, 0);

  // Zero ammo rejects activation
  const ult2 = combat.activateUltimate({ player, entities });
  assert.equal(ult2.activated, false);
});
