import test from 'node:test';
import assert from 'node:assert/strict';
import { ModernRenderer } from '../src/renderers/ModernRenderer.js';
import { GAME_CONFIG } from '../src/config/game.config.js';
import { getBossAttacks, getVfxPathForAttack } from '../src/config/boss-attacks.config.js';

test('v1.10.6 VFX hotfix: ModernRenderer calls drawImage (not just fillRect) for Laufey Glacial Beam, Hela Swords, Surtur Meteor, and clips arena', () => {
  let drawImageCalls = 0;
  let clipCalls = 0;
  const mockImg = { complete: true, naturalWidth: 256, naturalHeight: 128 };
  const mockAssetManager = { get: () => mockImg };
  const mockCtx = {
    save() {},
    restore() {},
    beginPath() {},
    rect() {},
    clip() { clipCalls += 1; },
    fillRect() {},
    strokeRect() {},
    setLineDash() {},
    arc() {},
    stroke() {},
    fillText() {},
    translate() {},
    rotate() {},
    drawImage() { drawImageCalls += 1; },
  };
  const mockCanvas = {
    width: 960,
    height: 540,
    style: {},
    getContext: () => mockCtx,
  };

  const renderer = new ModernRenderer(mockCanvas, GAME_CONFIG, { assetManager: mockAssetManager });
  const laufeyGlacial = getBossAttacks('modern_01').find((a) => a.attackId === 'modern_01_glacial_beam');
  const helaSwords = getBossAttacks('modern_05').find((a) => a.attackId === 'modern_05_necrosword_wall');
  const surturMeteor = getBossAttacks('modern_06').find((a) => a.attackId === 'modern_06_meteor_rain');

  assert.equal(getVfxPathForAttack(laufeyGlacial), './assets/modern/vfx/cosmic_beam.png');
  assert.equal(getVfxPathForAttack(helaSwords), './assets/modern/vfx/flying_sword.png');
  assert.equal(getVfxPathForAttack(surturMeteor), './assets/modern/vfx/flaming_meteor.png');

  for (const spec of [laufeyGlacial, helaSwords, surturMeteor]) {
    drawImageCalls = 0;
    renderer._drawAdvancedBossAttack(
      mockCtx,
      { spec, stage: 'attack', timer: 1.0, lockedY: 270, hazardTop: 220, hazardBottom: 320 },
      { active: true, x: 800, y: 270 }
    );
    assert.ok(drawImageCalls > 0, `Active attack ${spec.attackId} MUST render VFX sprite via drawImage()`);
  }
  assert.ok(clipCalls >= 3, 'Boss VFX must clip inside arena bounds');
});
