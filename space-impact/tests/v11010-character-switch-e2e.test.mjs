import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/core/GameEngine.js';
import { GAME_STATES } from '../src/core/GameState.js';
import { GAME_CONFIG } from '../src/config/game.config.js';
import { ModernRenderer } from '../src/renderers/ModernRenderer.js';

const PLAYABLE_CHARACTER_IDS = [
  'thor',
  'iron-man-mark-85',
  'captain-marvel',
  'kang-conqueror',
  'god-emperor-doom',
  'void-guardian',
  'eternal-ascendant',
];

function createTrackedCanvas() {
  let saves = 0;
  let restores = 0;
  const mockGrad = { addColorStop() {} };
  const mockCtx = new Proxy(
    {},
    {
      get(_, prop) {
        if (prop === 'save') return () => { saves += 1; };
        if (prop === 'restore') return () => { restores += 1; };
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => mockGrad;
        if (prop === 'measureText') return () => ({ width: 80 });
        return () => {};
      },
    }
  );
  const mockCanvas = {
    width: 960,
    height: 540,
    style: {},
    getContext: () => mockCtx,
    getBoundingClientRect: () => ({ width: 960, height: 540 }),
  };
  return { mockCanvas, getBalance: () => ({ saves, restores }) };
}

test('v1.10.10 E2E: Switching to Thor and ALL 7 playable characters renders cleanly with 0 exceptions and balanced ctx.save/restore', () => {
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};

  const { mockCanvas, getBalance } = createTrackedCanvas();
  const mockImg = { complete: true, naturalWidth: 256, naturalHeight: 256 };
  const renderer = new ModernRenderer(mockCanvas, GAME_CONFIG, {
    quality: 'high',
    assetManager: { get: () => mockImg },
  });
  const engine = new GameEngine({ config: GAME_CONFIG, renderer });
  engine.startGame({
    visualMode: 'modern',
    gameType: 'bossRush',
    difficulty: 'normal',
    bossRushVariant: 'advanced_expanded',
  });

  // Unlock all 21 units in session (20 bosses defeated)
  for (let i = 0; i < 20; i += 1) {
    engine.bossRush.onBossDefeated(i + 1);
  }

  // Test 10+ consecutive switches: ship -> ship -> Thor -> ship -> Iron Man -> all other characters -> ship
  const sequence = [
    'milano_vanguard',
    'thor',
    'starfighter_default',
    'iron-man-mark-85',
    ...PLAYABLE_CHARACTER_IDS,
    'asgard_valkyrie',
  ];
  assert.ok(sequence.length >= 10);

  for (const unitId of sequence) {
    engine.pauseGame();
    assert.equal(engine.state.current, GAME_STATES.PAUSED);

    const res = engine.swapBossRushUnit(unitId);
    assert.equal(res.ok, true, `Swap to ${unitId} must succeed`);
    assert.equal(engine.player.shipConfig.id, unitId);
    assert.equal(engine.player.active, true);

    engine.resumeGame();
    assert.equal(engine.state.current, GAME_STATES.PLAYING);

    // Run 3 update + render cycles using the REAL ModernRenderer
    for (let f = 0; f < 3; f += 1) {
      engine.update(0.016);
      engine.render();
    }

    const { saves, restores } = getBalance();
    assert.equal(saves, restores, `Canvas save/restore unbalanced after switching to ${unitId} (${saves} vs ${restores})`);
  }
});

test('v1.10.10 Transactional rollback preserves previous unit if invalid unit swap is attempted', () => {
  globalThis.requestAnimationFrame = () => 1;
  globalThis.cancelAnimationFrame = () => {};
  const { mockCanvas } = createTrackedCanvas();
  const renderer = new ModernRenderer(mockCanvas, GAME_CONFIG, {});
  const engine = new GameEngine({ config: GAME_CONFIG, renderer });
  engine.startGame({
    visualMode: 'modern',
    gameType: 'bossRush',
    difficulty: 'normal',
    bossRushVariant: 'advanced_original',
  });
  engine.pauseGame();
  const badRes = engine.swapBossRushUnit('non_existent_unit_id');
  assert.equal(badRes.ok, false);
  assert.equal(engine.player.shipConfig.id, 'starfighter_default');
  assert.equal(engine.player.active, true);
  engine.resumeGame();
  assert.equal(engine.state.current, GAME_STATES.PLAYING);
});
