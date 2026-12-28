import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { GAME_CONFIG } from '../src/config/game.config.js';
import { MODERN_ASSETS_MANIFEST, getAllModernAssetPaths } from '../src/config/assets.config.js';
import { AssetManager } from '../src/systems/AssetManager.js';
import { CharacterAnimator, ANIMATION_STATES } from '../src/systems/CharacterAnimator.js';
import { ModernRenderer } from '../src/renderers/ModernRenderer.js';
import { GameEngine } from '../src/core/GameEngine.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('All 103 Modern PNG assets (11 ships, 5 characters, 15 bosses x2, 12 power-ups, 45 themed enemies) exist locally and have valid PNG signatures', () => {
  const paths = getAllModernAssetPaths();
  assert.equal(paths.length, 103);

  for (const relPath of paths) {
    const absPath = path.join(ROOT, relPath.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(absPath), `Missing asset file: ${relPath}`);
    const buf = fs.readFileSync(absPath);
    assert.ok(buf.length > 100, `Asset ${relPath} is unexpectedly small`);
    assert.equal(buf[0], 0x89);
    assert.equal(buf[1], 0x50); // P
    assert.equal(buf[2], 0x4e); // N
    assert.equal(buf[3], 0x47); // G
  }
});

test('CharacterAnimator manages entrance, idle, attack, damage, phase_transition, and defeat states', () => {
  const anim = new CharacterAnimator();
  anim.update(0.016, { entered: false, active: true });
  assert.equal(anim.state, ANIMATION_STATES.ENTRANCE);

  anim.update(0.016, { entered: true, active: true });
  assert.equal(anim.state, ANIMATION_STATES.IDLE);

  anim.triggerAttack();
  anim.update(0.05, { entered: true, active: true });
  assert.equal(anim.state, ANIMATION_STATES.ATTACK);

  anim.triggerDamage();
  assert.equal(anim.getTransform(0).damageFlash, true);

  anim.triggerPhaseTransition();
  anim.update(0.1, { entered: true, active: true });
  assert.equal(anim.state, ANIMATION_STATES.PHASE_TRANSITION);
  assert.equal(anim.getTransform(2).phasePulse, true);

  anim.update(0.016, { entered: true, active: false });
  assert.equal(anim.state, ANIMATION_STATES.DEFEAT);
});

test('ModernRenderer draws actual starfighter sprite, boss sprite, and boss portrait via AssetManager', async () => {
  class MockImage {
    constructor() {
      this.complete = true;
      this.naturalWidth = 300;
      this.naturalHeight = 360;
    }
    set src(val) {
      this._src = val;
      if (this.onload) this.onload();
    }
    get src() {
      return this._src;
    }
  }

  const assetManager = new AssetManager({ ImageCtor: MockImage });
  await assetManager.preload(getAllModernAssetPaths());
  assert.equal(assetManager.has(MODERN_ASSETS_MANIFEST.starfighter), true);
  assert.equal(assetManager.has(MODERN_ASSETS_MANIFEST.bosses.jotunheim_boss.sprite), true);

  const drawnImages = [];
  const ctx = {
    imageSmoothingEnabled: true,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    shadowColor: '',
    shadowBlur: 0,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    setTransform: () => {},
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    scale: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    ellipse: () => {},
    fill: () => {},
    stroke: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    fillText: () => {},
    roundRect: () => {},
    createLinearGradient: () => ({ addColorStop: () => {} }),
    drawImage: (img) => drawnImages.push(img._src),
  };

  const canvas = {
    width: 960,
    height: 540,
    getBoundingClientRect: () => ({ width: 960, height: 540 }),
    getContext: () => ctx,
  };

  const renderer = new ModernRenderer(canvas, GAME_CONFIG, { assetManager });
  const engine = new GameEngine({
    renderer,
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });

  engine.startGame({ visualMode: 'modern', gameType: 'campaign', difficulty: 'normal', levelNumber: 1 });
  engine.levelSystem.skipIntro();
  engine.levelSystem.elapsedTravelTime = engine.levelSystem.currentLevel.maxTravelDuration;
  engine.update(0.016); // BOSS_WARNING
  engine.render();

  assert.ok(
    drawnImages.includes(MODERN_ASSETS_MANIFEST.bosses.jotunheim_boss.portrait),
    'Boss portrait must be rendered during BOSS_WARNING'
  );
  assert.ok(
    drawnImages.includes(MODERN_ASSETS_MANIFEST.starfighter),
    'Modern starfighter sprite must be rendered'
  );

  engine.update(3.1);
  engine.update(0.016); // spawn boss
  engine.render();

  assert.ok(
    drawnImages.includes(MODERN_ASSETS_MANIFEST.bosses.jotunheim_boss.sprite),
    'Boss character sprite must be rendered in gameplay'
  );
});
