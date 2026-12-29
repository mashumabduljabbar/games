import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem } from '../src/systems/StorageSystem.js';
import { ResourceSystem } from '../src/systems/ResourceSystem.js';
import { CosmeticSystem } from '../src/systems/CosmeticSystem.js';
import { getShipConfig } from '../src/config/ships.config.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.7.0 customization: per-unit equip/reset isolated and never alters unit combat stats', () => {
  const storage = new StorageSystem(createMemoryStorage());
  const resSys = new ResourceSystem(storage);
  resSys.earn({ txId: 'test:c', credits: 5000, crystals: 5 });
  const cos = new CosmeticSystem({ storage, resourceSystem: resSys });

  cos.purchaseCosmetic('trail_ion');
  cos.purchaseCosmetic('avatar_star');

  const beforeStats = structuredClone(getShipConfig('starfighter_default').attributes);
  const eq = cos.equipForUnit('starfighter_default', 'trail_ion');
  assert.equal(eq.ok, true);
  assert.equal(cos.getUnitCosmetics('starfighter_default').trail, 'trail_ion');
  // Another unit remains untouched
  assert.equal(cos.getUnitCosmetics('milano').trail, 'trail_default');

  // Reset restores default
  cos.resetUnitCosmetics('starfighter_default');
  assert.equal(cos.getUnitCosmetics('starfighter_default').trail, 'trail_default');

  // Pilot identity equip
  assert.equal(cos.equipPilotIdentity('avatar_star').ok, true);
  assert.equal(cos.getPilotIdentity().avatar.id, 'avatar_star');

  // Combat stats completely unchanged
  assert.deepEqual(getShipConfig('starfighter_default').attributes, beforeStats);
});
