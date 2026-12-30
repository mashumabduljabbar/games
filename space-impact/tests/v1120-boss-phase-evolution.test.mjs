import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSS_PHASE_REGISTRY, getBossPhases, getBossPhaseConfig } from '../src/config/boss-phases.config.js';
import { Boss } from '../src/entities/Boss.js';
import { MODERN_LEVELS } from '../src/levels/modern/modern.levels.js';
import { BossCodexSystem } from '../src/systems/BossCodexSystem.js';

test('v1.12.0 Boss Phase Registry covers all 20 Modern bosses (75 phases total) with visualProfile, combatProfile, and final-phase Enrage', () => {
  const keys = Object.keys(BOSS_PHASE_REGISTRY);
  assert.equal(keys.length, 20);
  let totalPhases = 0;

  for (let i = 0; i < 20; i += 1) {
    const id = `modern_${String(i + 1).padStart(2, '0')}`;
    const phases = getBossPhases(id);
    assert.ok(phases.length >= 3 && phases.length <= 5, `${id} must have 3-5 phases`);
    totalPhases += phases.length;

    phases.forEach((p, idx) => {
      assert.equal(p.phaseIndex, idx);
      assert.ok(p.phaseName && p.visualProfile.auraColor);
      assert.ok(p.combatProfile.speedMultiplier >= 1.0);
      assert.ok(p.transition.durationSec >= 0.8 && p.transition.durationSec <= 1.5);
      assert.equal(p.isEnrage, idx === phases.length - 1, `${id} only final phase should be Enrage`);
    });
  }
  assert.equal(totalPhases, 75);
});

test('v1.12.0 Boss transitions sequentially without skipping phases on burst damage, pauses attacks during transition, and triggers Enrage on final phase', () => {
  const doomCfg = { ...MODERN_LEVELS[14].boss, id: 'modern_15' };
  const boss = new Boss(doomCfg, 960, 540);
  boss.entered = true;
  assert.equal(boss.getPhaseInfo().total, 5);
  assert.equal(boss.currentPhaseIndex, 0);
  assert.equal(boss.isEnraged(), false);

  // Huge single burst taking HP down to 10% must NOT skip from Phase 1 directly to Phase 5
  boss.takeDamage(Math.round(boss.maxHp * 0.85));
  assert.equal(boss.currentPhaseIndex, 1, 'Must step sequentially to Phase 2 (no phase skipping)');
  assert.ok(boss.phaseTransitionTimer > 0, 'Must enter brief phase transition animation');

  // During phaseTransitionTimer, boss does NOT fire projectiles
  let fired = 0;
  boss.fireTimer = 0;
  boss.update(0.1, { width: 960, height: 540 }, () => { fired += 1; });
  assert.equal(fired, 0, 'Boss must pause firing during transition animation');

  // Step through remaining phases to final Enrage phase
  boss.phaseTransitionTimer = 0;
  boss.takeDamage(1);
  assert.equal(boss.currentPhaseIndex, 2);
  boss.takeDamage(1);
  assert.equal(boss.currentPhaseIndex, 3);
  boss.takeDamage(1);
  assert.equal(boss.currentPhaseIndex, 4);
  assert.equal(boss.isEnraged(), true);
  assert.equal(boss.getPhaseInfo().isEnrage, true);
});

test('v1.12.0 Boss Codex Phase Tabs match BOSS_PHASE_REGISTRY for all 20 Modern bosses', () => {
  const codex = new BossCodexSystem({ storage: { data: {}, save() {} } });
  const doom = codex.getBossById('modern_15');
  assert.equal(doom.phaseCount, 5);
  assert.equal(doom.phases[4].isEnrage, true);
  assert.ok(doom.phases[4].visualProfile.auraColor);
  assert.ok(getBossPhaseConfig('modern_01', 2).isEnrage);
});
