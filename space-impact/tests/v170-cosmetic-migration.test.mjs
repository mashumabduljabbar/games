import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageSystem, STORAGE_KEY } from '../src/systems/StorageSystem.js';
import { ResourceSystem } from '../src/systems/ResourceSystem.js';
import { CosmeticSystem } from '../src/systems/CosmeticSystem.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('v1.7.0 cosmetic migration: preserves v1.6.0 save and round-trips Export/Import JSON', () => {
  const v160Save = {
    schemaVersion: 4,
    settings: { playerName: 'Pilot160' },
    resources: { currentCredits: 2500, currentCrystals: 5, starterGrantApplied: true },
  };
  const storage = new StorageSystem(createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(v160Save) }));
  const resSys = new ResourceSystem(storage);
  const cos = new CosmeticSystem({ storage, resourceSystem: resSys });

  assert.equal(cos.isOwned('skin_original'), true);
  assert.equal(cos.purchaseCosmetic('trail_ion').ok, true);
  assert.equal(cos.equipForUnit('starfighter_default', 'trail_ion').ok, true);

  const exported = storage.exportJSON();
  const s2 = new StorageSystem(createMemoryStorage());
  assert.equal(s2.importJSON(exported), true);
  const cos2 = new CosmeticSystem({ storage: s2, resourceSystem: new ResourceSystem(s2) });
  assert.equal(cos2.isOwned('trail_ion'), true);
  assert.equal(cos2.getUnitCosmetics('starfighter_default').trail, 'trail_ion');
});
