import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MODERN_ASSETS_MANIFEST, getAllModernAssetPaths } from '../src/config/assets.config.js';
import { ShieldVfxSystem, BOSS_SHIELD_THEMES } from '../src/systems/ShieldVfxSystem.js';
import { Player } from '../src/entities/Player.js';
import { Boss } from '../src/entities/Boss.js';
import { GAME_CONFIG } from '../src/config/game.config.js';
import { MODERN_LEVELS } from '../src/levels/modern/modern.levels.js';

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test('v1.12.3 All 12 Shield VFX PNGs exist locally, have RGBA alpha, are in AssetPreloader manifest, and are precached in sw.js', () => {
  const entries = Object.entries(MODERN_ASSETS_MANIFEST.shields || {});
  assert.equal(entries.length, 12, 'Must register all 12 Shield VFX PNGs');
  const preloaded = new Set(getAllModernAssetPaths());
  const sw = fs.readFileSync(path.resolve('sw.js'), 'utf8');

  for (const [key, rel] of entries) {
    const abs = path.resolve(rel.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Missing shield PNG ${key}: ${abs}`);
    const buf = fs.readFileSync(abs);
    assert.ok(buf.subarray(0, 8).equals(PNG_SIG), `Invalid PNG signature for ${rel}`);
    const colorType = buf[25];
    assert.ok(colorType === 4 || colorType === 6, `${rel} must have RGBA alpha channel`);
    assert.ok(preloaded.has(rel), `${rel} must be in AssetPreloader manifest`);
    assert.ok(sw.includes(rel), `${rel} must be precached in sw.js`);
  }
});

test('v1.12.3 ShieldVfxSystem renders PNG sprites via drawImage(), scales proportionally for ships vs characters, and handles formation/refresh/impact/break/boss shield', () => {
  const vfx = new ShieldVfxSystem();
  let drawCalls = 0;
  const mockImg = { complete: true, naturalWidth: 512, naturalHeight: 512 };
  const mockAm = { get: () => mockImg };
  const mockCtx = {
    save() {}, restore() {}, rotate() {}, translate() {}, beginPath() {}, ellipse() {}, arc() {},
    moveTo() {}, lineTo() {}, closePath() {}, stroke() {}, fillRect() {},
    drawImage() { drawCalls += 1; },
  };

  // Ship (horizontal) vs Character (vertical) proportions
  const shipPlayer = new Player(GAME_CONFIG.player);
  shipPlayer.shipConfig = { type: 'ship' };
  shipPlayer.activateShield(12);
  const shipRadii = vfx.getUnitShieldRadii(shipPlayer);
  assert.ok(shipRadii.rx > shipRadii.ry, 'Ship shield must be horizontally elongated');

  const charPlayer = new Player(GAME_CONFIG.player);
  charPlayer.shipConfig = { type: 'character' };
  charPlayer.width = 40;
  charPlayer.height = 48;
  const charRadii = vfx.getUnitShieldRadii(charPlayer);
  assert.ok(charRadii.ry > charRadii.rx, 'Humanoid character shield must be vertically proportioned');

  // Formation + Regeneration + Active render calls drawImage with PNG sprites
  vfx.triggerFormation();
  vfx.triggerRegeneration();
  vfx.renderPlayerShield(mockCtx, shipPlayer, 0.5, 'high', mockAm);
  assert.ok(drawCalls >= 4, 'Active shield with formation & regen must draw surface, hex, activation, and regen PNGs');

  // Impact + Break render calls drawImage with shield_impact.png & shield_break.png
  const beforeWorld = drawCalls;
  vfx.triggerImpact(120, 270, 150, 270, '#67e8f9', 'high');
  vfx.triggerBreak(120, 270, 44, 28, '#22d3ee', 'high');
  vfx.renderWorldEffects(mockCtx, mockAm);
  assert.ok(drawCalls > beforeWorld, 'Impact and Break must render PNG sprites via drawImage');

  // Boss shield blocks damage ONLY when explicitly active, never on passive aura
  const boss = new Boss({ ...MODERN_LEVELS[0].boss, id: 'modern_01' }, 960, 540);
  boss.entered = true;
  assert.equal(boss.isShieldActive(), false);
  const hpBefore = boss.hp;
  boss.takeDamage(50);
  assert.equal(boss.hp, hpBefore - 50, 'Boss without active shield must take normal damage');

  boss.activateBossShield(2.0, 'ice');
  assert.equal(boss.isShieldActive(), true);
  boss.takeDamage(50);
  assert.equal(boss.hp, hpBefore - 50, 'Boss with active shield must block damage');
  const beforeBossShield = drawCalls;
  vfx.renderBossShield(mockCtx, boss, 1.0, mockAm);
  assert.ok(drawCalls > beforeBossShield, 'Active thematic Boss Shield must render shield_ice.png via drawImage');
  assert.equal(Object.keys(BOSS_SHIELD_THEMES).length, 6);
});
