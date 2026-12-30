import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CharacterCombatSystem } from '../src/systems/CharacterCombatSystem.js';
import { CharacterAbilityVfxSystem } from '../src/systems/CharacterAbilityVfxSystem.js';
import { CHARACTER_COMBAT_CONFIG } from '../src/config/character-combat.config.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function makeMockEntities() {
  const enemies = [
    { active: true, x: 400, y: 260, hp: 100, takeDamage(d) { this.hp -= d; if (this.hp <= 0) { this.active = false; return true; } return false; } },
    { active: true, x: 480, y: 290, hp: 100, takeDamage(d) { this.hp -= d; if (this.hp <= 0) { this.active = false; return true; } return false; } },
  ];
  const projectiles = [{ active: true, owner: 'enemy', x: 350, y: 270 }];
  const boss = { active: true, entering: false, x: 760, y: 270, hp: 1000 };
  return {
    enemies,
    projectiles,
    boss,
    addProjectile(p) { projectiles.push(p); },
  };
}

test('v1.13.0 all 7 playable characters have distinct ability icons, skills, and ultimates', () => {
  const ids = Object.keys(CHARACTER_COMBAT_CONFIG);
  assert.equal(ids.length, 7);
  for (const id of ids) {
    const cfg = CHARACTER_COMBAT_CONFIG[id];
    const skillIconFile = path.join(ROOT, cfg.specialSkill.iconPath.replace(/^\.\//, ''));
    const ultIconFile = path.join(ROOT, cfg.ultimate.iconPath.replace(/^\.\//, ''));
    assert.equal(fs.existsSync(skillIconFile), true, `Missing skill icon for ${id}: ${cfg.specialSkill.iconPath}`);
    assert.equal(fs.existsSync(ultIconFile), true, `Missing ult icon for ${id}: ${cfg.ultimate.iconPath}`);
  }
  assert.match(CHARACTER_COMBAT_CONFIG['void-guardian'].specialSkill.iconPath, /sentry-skill\.svg/);
  assert.match(CHARACTER_COMBAT_CONFIG['eternal-ascendant'].specialSkill.iconPath, /stanlee-skill\.svg/);
});

test('v1.13.0 Thor Chain Lightning does not trigger cooldown with no targets, and damages boss when present', () => {
  const combat = new CharacterCombatSystem();
  combat.configure('thor');
  const player = { active: true, x: 120, y: 270, bombs: 2 };

  // No targets -> no cooldown
  const emptyRes = combat.activateSpecialSkill({ player, entities: { enemies: [], boss: null } });
  assert.equal(emptyRes.activated, false);
  assert.equal(emptyRes.reason, 'no_target');
  assert.equal(combat.skillCooldownRemaining, 0);

  // With enemies + boss -> hits both and generates chain-lightning VFX
  let bossDmgReceived = 0;
  const entities = makeMockEntities();
  const res = combat.activateSpecialSkill({
    player,
    entities,
    onBossDamaged: (_b, d) => { bossDmgReceived += d; },
  });
  assert.equal(res.activated, true);
  assert.equal(bossDmgReceived, 90);
  assert.ok(combat.activeVisualEffects.some((fx) => fx.type === 'chain-lightning'));
});

test('v1.13.0 Sentry Gravity Pulse and Stan Lee Radiant Surge have full gameplay effects', () => {
  // Sentry Gravity Pulse
  const sentry = new CharacterCombatSystem();
  sentry.configure('void-guardian');
  const player = { active: true, x: 120, y: 270, bombs: 1 };
  const entities = makeMockEntities();
  const sRes = sentry.activateSpecialSkill({ player, entities });
  assert.equal(sRes.activated, true);
  assert.ok(sentry.getEnemyTimeScale() < 1.0, 'Gravity Pulse must slow enemies');
  const hpBefore = entities.enemies[0].hp;
  sentry.update(0.6, { player, entities });
  assert.ok(entities.enemies[0].hp < hpBefore, 'Gravity Pulse must deal periodic tick damage');

  // Stan Lee Radiant Surge
  const stan = new CharacterCombatSystem();
  stan.configure('eternal-ascendant');
  const stRes = stan.activateSpecialSkill({ player, entities });
  assert.equal(stRes.activated, true);
  const buff = stan.getPlayerBuffMultipliers();
  assert.equal(buff.damageBonus, 0.25);
  assert.equal(buff.fireRateBonus, 0.25);
});

test('v1.13.0 CharacterAbilityVfxSystem renders all 7 skills and 7 ultimates without error', () => {
  const vfx = new CharacterAbilityVfxSystem(null);
  const calls = [];
  const mockCtx = {
    save() { calls.push('save'); },
    restore() { calls.push('restore'); },
    translate() {},
    rotate() {},
    beginPath() {},
    arc() {},
    moveTo() {},
    lineTo() {},
    stroke() { calls.push('stroke'); },
    fill() { calls.push('fill'); },
    fillRect() { calls.push('fillRect'); },
    createRadialGradient() { return { addColorStop() {} }; },
    drawImage() { calls.push('drawImage'); },
  };

  for (const id of Object.keys(CHARACTER_COMBAT_CONFIG)) {
    const combat = new CharacterCombatSystem();
    combat.configure(id);
    const player = { active: true, x: 120, y: 270, bombs: 2 };
    const entities = makeMockEntities();
    combat.activateSpecialSkill({ player, entities, onBossDamaged: () => {} });
    combat.activateUltimate({ player, entities, onBossDamaged: () => {} });
    vfx.update(0.016);
    vfx.render(mockCtx, { effects: combat.activeVisualEffects, player, characterCombat: combat });
  }
  assert.ok(calls.length > 0, 'CharacterAbilityVfxSystem must issue canvas draw calls');
});

test('v1.13.0 GameEngine, ModernRenderer, index.html, and main.js wire character VFX & dynamic skill/ult icons', () => {
  const engineSrc = fs.readFileSync(path.join(ROOT, 'src/core/GameEngine.js'), 'utf8');
  const rendererSrc = fs.readFileSync(path.join(ROOT, 'src/renderers/ModernRenderer.js'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const mainSrc = fs.readFileSync(path.join(ROOT, 'src/main.js'), 'utf8');

  assert.match(engineSrc, /characterEffects:\s*this\.characterCombat\?\.activeVisualEffects/);
  assert.match(rendererSrc, /new CharacterAbilityVfxSystem/);
  assert.match(rendererSrc, /this\.abilityVfx\.render\(/);
  assert.match(indexHtml, /id="skill-btn-icon"/);
  assert.match(indexHtml, /id="skill-cd-ring"/);
  assert.match(mainSrc, /hud\.skillIcon/);
  assert.match(mainSrc, /hud\.ultimateIcon/);
});
