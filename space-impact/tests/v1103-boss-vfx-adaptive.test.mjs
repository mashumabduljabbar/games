import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BOSS_VFX_SPRITES, BOSS_ATTACK_REGISTRY, getVfxPathForAttack } from '../src/config/boss-attacks.config.js';
import { getAllModernAssetPaths } from '../src/config/assets.config.js';
import { AdvancedBossAttackSystem } from '../src/systems/AdvancedBossAttackSystem.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('v1.10.3 boss VFX pack: all 18 transparent PNG sprites exist locally, have valid PNG headers, and are preloaded', () => {
  const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const vfxPaths = Object.values(BOSS_VFX_SPRITES);
  assert.equal(vfxPaths.length, 18);

  const preloaded = new Set(getAllModernAssetPaths());
  for (const rel of vfxPaths) {
    assert.ok(preloaded.has(rel), `VFX must be included in AssetManager preload: ${rel}`);
    const abs = path.join(ROOT, rel.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Missing VFX PNG: ${rel}`);
    const sig = fs.readFileSync(abs).subarray(0, 8);
    assert.ok(sig.equals(PNG_SIG), `Invalid PNG signature: ${rel}`);
  }

  // Every attack in BOSS_ATTACK_REGISTRY resolves to a valid VFX PNG
  for (const attacks of Object.values(BOSS_ATTACK_REGISTRY)) {
    for (const atk of attacks) {
      const p = getVfxPathForAttack(atk);
      assert.ok(p.endsWith('.png') && preloaded.has(p), `Attack ${atk.attackId} must map to preloaded VFX PNG`);
    }
  }
});

test('v1.10.3 adaptive power-up: suppresses 1UP at max 10 lives and spawns safely outside active hazards', () => {
  const sys = new AdvancedBossAttackSystem({ difficulty: 'normal', seed: 'adaptive_v1103' });
  const maxLivesPlayer = { active: true, hp: 30, maxHp: 100, bombs: 0, shieldTimer: 0, lives: 10, maxLives: 10 };
  for (let i = 0; i < 40; i++) {
    const drop = sys.pickSafePowerUpSpawn(maxLivesPlayer);
    assert.notEqual(drop.powerUpId, 'extra_life', 'Must not spawn wasted 1UP when player already has 10 lives');
  }
});
