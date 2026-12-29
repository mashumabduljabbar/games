import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DialogSystem, DIALOG_TYPES } from '../src/systems/DialogSystem.js';
import {
  AdvancedBossAttackSystem,
  ADV_POWERUP_INTERVALS,
  ADV_POWERUP_DISTRIBUTIONS,
} from '../src/systems/AdvancedBossAttackSystem.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { GAME_CONFIG } from '../src/config/game.config.js';

function walkJs(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkJs(full));
    else if (entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

test('v1.10.8 Zero native browser alert(), confirm(), or prompt() calls remain in src/', () => {
  const files = walkJs(path.resolve('src'));
  const offenders = [];
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split('\n');
    lines.forEach((line, idx) => {
      if (/\b(?:window|globalThis)\.(alert|confirm|prompt)\s*\(/.test(line)) {
        offenders.push(`${path.relative(process.cwd(), file)}:${idx + 1}: ${line.trim()}`);
      }
    });
  }
  assert.deepEqual(offenders, [], `Native browser dialogs found: ${offenders.join('; ')}`);
});

test('v1.10.8 Global DialogSystem supports all dialog types and scoreSave', async () => {
  const dialog = new DialogSystem({ documentRef: null });
  assert.equal(dialog.isOpen(), false);
  const ok = await dialog.confirm('Konfirmasi', 'Lanjutkan?');
  assert.equal(ok, true);
  const name = await dialog.prompt('Nama', 'Masukkan nama', { defaultValue: 'Nova' });
  assert.equal(name, 'Nova');
  const scoreRes = await dialog.scoreSave({
    score: 12500,
    levelLabel: 'Boss 5',
    modeLabel: 'Modern • Tantangan Boss',
    difficultyLabel: 'Normal',
    defaultName: 'PilotX',
  });
  assert.equal(scoreRes.saved, true);
  assert.equal(scoreRes.playerName, 'PilotX');
  assert.ok(DIALOG_TYPES.SUCCESS && DIALOG_TYPES.ERROR && DIALOG_TYPES.WARNING && DIALOG_TYPES.LOADING);
});

test('v1.10.8 Advanced Boss Rush restores 100% HP on boss defeat without adding extra lives; Standard Boss Rush does not', () => {
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};
  const noopRenderer = {
    logicalWidth: 960,
    logicalHeight: 540,
    resize() {},
    render() {},
    updateBackground() {},
    spawnExplosion() {},
    triggerShake() {},
    triggerMuzzleFlash() {},
  };

  // 1. Advanced Boss Rush: 100% HP recovery, lives unchanged
  const advEngine = new GameEngine({ config: GAME_CONFIG, renderer: noopRenderer, raf: () => 1, cancelRaf: () => {} });
  advEngine.startGame({
    visualMode: 'modern',
    gameType: 'bossRush',
    difficulty: 'normal',
    bossRushVariant: 'advanced_original',
  });
  advEngine.player.hp = 25;
  advEngine.player.lives = 5;
  advEngine.eventBus.emit('boss:defeated', { boss: { id: 'modern_01' } });
  assert.equal(advEngine.player.hp, advEngine.player.maxHp, 'Advanced Boss Rush must restore 100% HP');
  assert.equal(advEngine.player.lives, 5, 'Full HP recovery must NOT add extra lives');
  assert.equal(advEngine.pickupNotice?.detail, 'HP DIPULIHKAN 100%!');

  // 2. Standard Boss Rush: partial heal only, NOT 100%
  const stdEngine = new GameEngine({ config: GAME_CONFIG, renderer: noopRenderer, raf: () => 1, cancelRaf: () => {} });
  stdEngine.startGame({
    visualMode: 'modern',
    gameType: 'bossRush',
    difficulty: 'normal',
    bossRushVariant: 'standard_original',
  });
  stdEngine.player.hp = 20;
  stdEngine.player.lives = 5;
  stdEngine.eventBus.emit('boss:defeated', { boss: { id: 'modern_01' } });
  assert.ok(stdEngine.player.hp < stdEngine.player.maxHp, 'Standard Boss Rush must NOT get 100% full HP recovery');
  assert.equal(stdEngine.player.lives, 5);
});

test('v1.10.8 Pity System & Multi-Boss Power-Up Simulation across Easy, Normal, and Hard', () => {
  // Verify exact intervals & distributions
  assert.equal(ADV_POWERUP_INTERVALS.easy.min, 4);
  assert.equal(ADV_POWERUP_INTERVALS.easy.max, 6);
  assert.equal(ADV_POWERUP_INTERVALS.normal.min, 5);
  assert.equal(ADV_POWERUP_INTERVALS.normal.max, 8);
  assert.equal(ADV_POWERUP_INTERVALS.hard.min, 7);
  assert.equal(ADV_POWERUP_INTERVALS.hard.max, 10);
  assert.equal(ADV_POWERUP_DISTRIBUTIONS.easy.health_recovery, 40);
  assert.equal(ADV_POWERUP_DISTRIBUTIONS.normal.health_recovery, 35);
  assert.equal(ADV_POWERUP_DISTRIBUTIONS.hard.health_recovery, 30);

  // Test HP Pity: max 2 consecutive non-HP spawns when HP < 50%
  const pitySys = new AdvancedBossAttackSystem({ difficulty: 'hard', seed: 'pity_check' });
  pitySys.nonHpStreakLowHp = 2;
  const lowHpPlayer = { active: true, hp: 30, maxHp: 100, lives: 5, maxLives: 10, bombs: 1, shieldTimer: 0 };
  const guaranteedHp = pitySys.pickSafePowerUpSpawn(lowHpPlayer);
  assert.equal(guaranteedHp.powerUpId, 'health_recovery', 'Must guarantee HP after 2 non-HP spawns when HP < 50%');

  // Test 3-Boss 1UP Pity when lives < maxLives
  const oneUpSys = new AdvancedBossAttackSystem({ difficulty: 'hard', seed: 'oneup_check' });
  oneUpSys.onBossDefeated();
  oneUpSys.onBossDefeated();
  oneUpSys.onBossDefeated();
  assert.equal(oneUpSys.pendingGuaranteed1Up, true);
  const guaranteed1Up = oneUpSys.pickSafePowerUpSpawn({ active: true, hp: 80, maxHp: 100, lives: 4, maxLives: 10 });
  assert.equal(guaranteed1Up.powerUpId, 'extra_life', 'Must guarantee 1UP after 3 bosses without 1UP');

  // Test max 10 lives blocks extra_life drop
  const maxLifeSys = new AdvancedBossAttackSystem({ difficulty: 'easy', seed: 'max_lives' });
  for (let i = 0; i < 30; i += 1) {
    const drop = maxLifeSys.pickSafePowerUpSpawn({ active: true, hp: 100, maxHp: 100, lives: 10, maxLives: 10 });
    assert.notEqual(drop.powerUpId, 'extra_life', 'Must not spawn 1UP when player already at 10 lives');
  }

  // Multi-boss simulation (5 bosses x 45s each per difficulty)
  for (const diff of ['easy', 'normal', 'hard']) {
    const sim = new AdvancedBossAttackSystem({ difficulty: diff, seed: `sim_${diff}_v1108` });
    const player = { active: true, hp: 45, maxHp: 100, lives: 4, maxLives: 10, bombs: 1, shieldTimer: 0 };
    let totalSpawns = 0;
    let hpSpawns = 0;
    let oneUpSpawns = 0;
    for (let b = 0; b < 5; b += 1) {
      for (let t = 0; t < 45; t += 0.5) {
        const tick = sim.update(0.5, { paused: false, player, activeItemsCount: 0 });
        if (tick.spawnPowerUp) {
          totalSpawns += 1;
          if (tick.spawnPowerUp.powerUpId === 'health_recovery') hpSpawns += 1;
          if (tick.spawnPowerUp.powerUpId === 'extra_life') oneUpSpawns += 1;
          assert.ok(tick.spawnPowerUp.y >= 88 && tick.spawnPowerUp.y <= 464, 'Item must spawn inside safe arena');
        }
      }
      sim.onBossDefeated();
    }
    assert.ok(totalSpawns >= 20, `${diff} should spawn >= 20 items across 5 bosses (got ${totalSpawns})`);
    assert.ok(hpSpawns >= 8, `${diff} should spawn >= 8 HP items across 5 bosses (got ${hpSpawns})`);
    assert.ok(oneUpSpawns >= 1, `${diff} should spawn >= 1 1UP item across 5 bosses (got ${oneUpSpawns})`);
  }
});
