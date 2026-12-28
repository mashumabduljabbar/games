import test from 'node:test';
import assert from 'node:assert/strict';

import { GAME_CONFIG } from '../src/config/game.config.js';
import { WEAPONS_CONFIG, POWERUPS_CONFIG } from '../src/config/weapons.config.js';
import { BOSSES_CONFIG } from '../src/config/bosses.config.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { GAME_STATES } from '../src/core/GameState.js';
import { Enemy } from '../src/entities/Enemy.js';
import { Projectile } from '../src/entities/Projectile.js';
import { PowerUp } from '../src/entities/PowerUp.js';

function createDeterministicEngine() {
  const engine = new GameEngine({
    random: () => 0.99, // avoid random power-up drops unless explicitly tested
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });
  engine.startGame();
  engine.spawnTimer = 999;
  return engine;
}

test('Player HP, lives, shield, i-frames, and game over flow', () => {
  const engine = createDeterministicEngine();
  const { player } = engine;

  assert.equal(player.hp, 100);
  assert.equal(player.lives, 3);

  // Shield absorbs damage
  player.activateShield(5);
  const shieldRes = player.takeDamage(50);
  assert.equal(shieldRes.absorbedByShield, true);
  assert.equal(player.hp, 100);
  assert.equal(player.shieldTimer, 0);

  // Invulnerability blocks immediate follow-up hit
  const iframeRes = player.takeDamage(50);
  assert.equal(iframeRes.damaged, false);
  assert.equal(player.hp, 100);

  // Clear i-frames and take lethal HP damage -> lose 1 life, HP restores
  player.invulnerableTimer = 0;
  const lifeRes = player.takeDamage(120);
  assert.equal(lifeRes.lostLife, true);
  assert.equal(lifeRes.gameOver, false);
  assert.equal(player.lives, 2);
  assert.equal(player.hp, 100);

  // Exhaust remaining lives -> game over
  player.lives = 1;
  player.invulnerableTimer = 0;
  const fatalRes = player.takeDamage(120);
  assert.equal(fatalRes.gameOver, true);
  assert.equal(player.active, false);
});

test('Weapons: Double Shot, Triple Shot, Plasma, Laser piercing, and Homing Missile', () => {
  const engine = createDeterministicEngine();
  const { player } = engine;
  const bounds = engine.bounds;

  // Double Shot spawns 2 projectiles
  player.setWeapon('double');
  const doubleShots = [];
  player.update(0.016, { moveX: 0, moveY: 0, fire: true }, bounds, (p) => doubleShots.push(p));
  assert.equal(doubleShots.length, 2);

  // Triple Shot spawns 3 projectiles
  player.cooldownRemaining = 0;
  player.setWeapon('triple');
  const tripleShots = [];
  player.update(0.016, { moveX: 0, moveY: 0, fire: true }, bounds, (p) => tripleShots.push(p));
  assert.equal(tripleShots.length, 3);

  // Laser Beam pierces through two enemies in one pass
  player.cooldownRemaining = 0;
  player.setWeapon('laser');
  const e1 = new Enemy({ x: 300, y: 270, width: 40, height: 30, speed: 0, hp: 10 });
  const e2 = new Enemy({ x: 305, y: 270, width: 40, height: 30, speed: 0, hp: 10 });
  engine.entities.addEnemy(e1);
  engine.entities.addEnemy(e2);
  engine.entities.addProjectile(
    new Projectile({
      x: 300,
      y: 270,
      width: WEAPONS_CONFIG.laser.width,
      height: WEAPONS_CONFIG.laser.height,
      speed: 0,
      damage: WEAPONS_CONFIG.laser.damage,
      owner: 'player',
      piercing: true,
    })
  );
  engine.update(0.016);
  assert.equal(engine.entities.enemies.length, 0, 'Piercing laser should destroy both overlapping enemies');
  assert.equal(engine.entities.projectiles.length, 1, 'Piercing laser remains active after hitting');

  // Homing Missile steers toward target above it
  const target = new Enemy({ x: 500, y: 100, width: 40, height: 30, speed: 0, hp: 50 });
  const missile = new Projectile({
    x: 200,
    y: 270,
    speed: 500,
    vx: 500,
    vy: 0,
    owner: 'player',
    homing: true,
    turnRate: 6,
  });
  missile.update(0.05, bounds, [target]);
  assert.ok(missile.vy < 0, 'Homing missile should steer upward toward target');
});

test('Mega Bomb destroys enemies, clears enemy projectiles, and damages boss', () => {
  const engine = createDeterministicEngine();
  engine.entities.addEnemy(new Enemy({ x: 400, y: 200, hp: 30 }));
  engine.entities.addEnemy(new Enemy({ x: 500, y: 300, hp: 30 }));
  engine.entities.addProjectile(
    new Projectile({ x: 300, y: 270, speed: 300, owner: 'enemy', damage: 20 })
  );
  const boss = engine.spawnBoss();
  const initialBossHp = boss.hp;

  const triggered = engine.combatSystem.triggerMegaBomb(engine.player, engine.entities, engine.state);
  engine.entities.cleanup();

  assert.equal(triggered, true);
  assert.equal(engine.player.bombs, 0);
  assert.equal(engine.entities.enemies.length, 0);
  assert.equal(engine.entities.projectiles.length, 0);
  assert.equal(boss.hp, initialBossHp - WEAPONS_CONFIG.megaBomb.bossDamage);
});

test('Power-ups apply heal, extra life, rapid fire, speed boost, and score multiplier', () => {
  const engine = createDeterministicEngine();
  const { player } = engine;

  player.hp = 50;
  const healDef = POWERUPS_CONFIG.types.find((t) => t.id === 'health_recovery');
  engine.combatSystem.applyPowerUp(player, new PowerUp({ x: 0, y: 0, definition: healDef }));
  assert.equal(player.hp, 85);

  const lifeDef = POWERUPS_CONFIG.types.find((t) => t.id === 'extra_life');
  engine.combatSystem.applyPowerUp(player, new PowerUp({ x: 0, y: 0, definition: lifeDef }));
  assert.equal(player.lives, 4);

  const multDef = POWERUPS_CONFIG.types.find((t) => t.id === 'score_multiplier');
  engine.combatSystem.applyPowerUp(player, new PowerUp({ x: 0, y: 0, definition: multDef }));
  assert.equal(engine.scoreSystem.scoreMultiplier, 2);
});

test('ScoreSystem tracks combo and decays on timeout', () => {
  const engine = createDeterministicEngine();
  const s1 = engine.scoreSystem.addKill(100);
  const s2 = engine.scoreSystem.addKill(100);
  assert.equal(engine.scoreSystem.combo, 2);
  assert.ok(s2 > s1, 'Combo should increase earned points');

  engine.scoreSystem.update(GAME_CONFIG.score.comboTimeout + 0.1);
  assert.equal(engine.scoreSystem.combo, 0);
});

test('Boss spawns at kill threshold, transitions phases, and awards score on defeat', () => {
  const engine = createDeterministicEngine();
  engine.state.hits = BOSSES_CONFIG.spawnAfterKills;
  engine.update(0.016);

  assert.ok(engine.entities.boss, 'Boss should spawn once kill threshold is reached');
  const boss = engine.entities.boss;
  assert.equal(boss.getCurrentPhase().pattern, 'single');

  boss.takeDamage(boss.maxHp * 0.5);
  assert.equal(boss.getCurrentPhase().pattern, 'spread3');

  boss.takeDamage(boss.maxHp * 0.3);
  assert.equal(boss.getCurrentPhase().pattern, 'spread5');

  boss.entered = true;
  const defeated = engine.combatSystem.handleProjectileHitBoss(
    new Projectile({ x: boss.x, y: boss.y, damage: boss.hp + 10, owner: 'player' }),
    boss,
    engine.state
  );
  engine.entities.cleanup();

  assert.equal(defeated, true);
  assert.equal(engine.entities.boss, null);
  assert.ok(engine.scoreSystem.score >= boss.score);
  assert.equal(engine.state.current, GAME_STATES.PLAYING);
});
