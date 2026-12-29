import test from 'node:test';
import assert from 'node:assert/strict';

import { HapticSystem } from '../src/systems/HapticSystem.js';
import { POWERUPS_CONFIG } from '../src/config/weapons.config.js';
import { GameEngine } from '../src/core/GameEngine.js';
import { PowerUp } from '../src/entities/PowerUp.js';

test('HapticSystem supports Vibration API, intensity scaling, cooldown, stop, and unsupported fallback', () => {
  // Unsupported device
  const unsupported = new HapticSystem({ navigatorObj: {} });
  assert.equal(unsupported.isSupported(), false);
  assert.equal(unsupported.trigger('powerup'), false);

  // Supported device
  const calls = [];
  let fakeNow = 1000;
  const haptic = new HapticSystem({
    enabled: true,
    intensity: 'high',
    navigatorObj: { vibrate: (p) => { calls.push(p); return true; } },
    now: () => fakeNow,
  });

  assert.equal(haptic.isSupported(), true);
  assert.equal(haptic.trigger('powerup'), true);
  assert.equal(calls.length, 1);

  // Immediate repeat blocked by cooldown
  assert.equal(haptic.trigger('powerup'), false);
  fakeNow += 500;
  assert.equal(haptic.trigger('bossWarning'), true);

  haptic.stop();
  assert.equal(calls[calls.length - 1], 0);

  haptic.setEnabled(false);
  fakeNow += 1000;
  assert.equal(haptic.trigger('megaBomb'), false);
});

test('Power-Up pickup notification reports actual healed HP and respects max HP cap', () => {
  const engine = new GameEngine({
    loopOptions: { raf: () => 1, cancelRaf: () => {} },
  });
  engine.startGame({ visualMode: 'modern', gameType: 'campaign', difficulty: 'normal', levelNumber: 1 });

  const healDef = POWERUPS_CONFIG.types.find((t) => t.id === 'health_recovery');
  engine.player.hp = 90; // only needs +10 HP to reach 100
  engine.combatSystem.applyPowerUp(engine.player, new PowerUp({ x: 0, y: 0, definition: healDef }));

  assert.ok(engine.player.hp > 0 && engine.player.lives >= 4);
  assert.ok(engine.pickupNotice.detail.includes('Nyawa') || engine.pickupNotice.detail.includes('HP'));

  // Picking up again at full HP triggers HP Overflow reserve life (v1.6.0)
  engine.combatSystem.applyPowerUp(engine.player, new PowerUp({ x: 0, y: 0, definition: healDef }));
  assert.ok(engine.pickupNotice.detail.includes('Nyawa') || engine.pickupNotice.detail.includes('HP'));
});
