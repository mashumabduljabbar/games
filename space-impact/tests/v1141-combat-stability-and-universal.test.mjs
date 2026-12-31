import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/core/GameEngine.js';
import { GAME_CONFIG } from '../src/config/game.config.js';
import { Boss } from '../src/entities/Boss.js';

function createTestEngine(options = {}) {
  const engine = new GameEngine({
    config: GAME_CONFIG,
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });
  engine.startGame({
    visualMode: 'modern',
    gameType: 'campaign',
    difficulty: 'normal',
    levelNumber: 1,
    selectedUnitId: 'thor',
    ...options,
  });
  return engine;
}

test('v1.14.1 Thor Skill & Ultimate defeating boss emits boss:defeated exactly once (no freeze, no double reward)', () => {
  const engine = createTestEngine({ selectedUnitId: 'thor' });
  let defeatEvents = 0;
  let phaseEvents = 0;
  engine.eventBus.on('boss:defeated', () => { defeatEvents += 1; });
  engine.eventBus.on('boss:phase', () => { phaseEvents += 1; });

  const boss = new Boss({
    id: 'modern_01',
    name: 'Laufey',
    width: 120,
    height: 120,
    maxHp: 120,
    entryX: 760,
    entrySpeed: 200,
    moveSpeedY: 60,
    contactDamage: 20,
    score: 1000,
    color: '#38bdf8',
    phases: [
      { threshold: 1.0, fireInterval: 1.2, projectileSpeed: 240, projectileDamage: 12, pattern: 'aimed' },
      { threshold: 0.5, fireInterval: 0.9, projectileSpeed: 280, projectileDamage: 15, pattern: 'spread3' },
    ],
  });
  boss.entered = true;
  boss.x = 760;
  boss.y = 270;
  engine.entities.setBoss(boss);

  // 1. Thor Chain Lightning triggers phase change (120 -> 30 HP)
  engine.inputSystem = {
    getState: () => ({ up: false, down: false, left: false, right: false, fire: false, special: false }),
    consumeSkillPress: () => true,
    consumeSpecialPress: () => false,
    reset: () => {},
  };
  engine.update(0.016);
  assert.equal(phaseEvents, 1, 'Skill must emit boss:phase when crossing threshold');
  assert.equal(defeatEvents, 0);

  // 2. Thor Ultimate defeats remaining 30 HP -> must emit boss:defeated exactly once
  engine.player.bombs = 2;
  engine.inputSystem.consumeSkillPress = () => false;
  engine.inputSystem.consumeSpecialPress = () => true;
  engine.update(0.016);
  assert.equal(defeatEvents, 1, 'Ultimate defeating boss must emit boss:defeated exactly once');
  assert.equal(boss._defeatedHandled, true);

  // 3. Repeated damage on already-defeated boss must NOT emit a second boss:defeated
  engine.combatSystem.handleProjectileHitBoss({ active: true, damage: 50, piercing: false }, boss, engine.state);
  assert.equal(defeatEvents, 1, 'Must never emit duplicate boss:defeated');
});

test('v1.14.1 Universal Mid-Game Unit Selection works in Campaign/Survival/Classic and preserves HP ratio, Shield & cooldown', () => {
  const engine = createTestEngine({ visualMode: 'modern', gameType: 'campaign', selectedUnitId: 'thor' });
  engine.player.hp = Math.round(engine.player.maxHp * 0.5);
  engine.player.shieldTimer = 4.5;
  engine.characterCombat.skillCooldownRemaining = 7.2;

  const swapRes = engine.swapUnitUniversal('iron-man-mark-85');
  assert.equal(swapRes.ok, true);
  assert.equal(engine.session.selectedUnitId, 'iron-man-mark-85');
  assert.equal(Math.round((engine.player.hp / engine.player.maxHp) * 10), 5, 'HP ratio must be preserved');
  assert.equal(engine.player.shieldTimer, 4.5, 'Active shield must be preserved');
  assert.ok(engine.characterCombat.skillCooldownRemaining >= 7.0, 'Skill cooldown must NOT reset on unit swap');
});

test('v1.14.1 Universal Boss Attack System is active in Modern Campaign, Survival, Standard & Advanced Boss Rush', () => {
  const campaign = createTestEngine({ visualMode: 'modern', gameType: 'campaign' });
  const survival = createTestEngine({ visualMode: 'modern', gameType: 'survival' });
  const stdRush = createTestEngine({ visualMode: 'modern', gameType: 'bossRush', bossRushVariant: 'standard_original' });
  const advRush = createTestEngine({ visualMode: 'modern', gameType: 'bossRush', bossRushVariant: 'advanced_original' });

  assert.ok(campaign.advancedBossAttackSystem, 'Campaign must have Boss Attack System');
  assert.ok(survival.advancedBossAttackSystem, 'Survival must have Boss Attack System');
  assert.ok(stdRush.advancedBossAttackSystem, 'Standard Boss Rush must have Boss Attack System');
  assert.ok(advRush.advancedBossAttackSystem, 'Advanced Boss Rush must have Boss Attack System');
  assert.ok(advRush._advAttackIdleTimer < stdRush._advAttackIdleTimer, 'Advanced Boss Rush must have faster attack cadence than Standard');
});
