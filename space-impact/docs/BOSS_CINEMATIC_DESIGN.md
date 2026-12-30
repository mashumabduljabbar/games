# Boss Cinematic & Battle Presentation — v1.14.0

## Arsitektur

- **System:** `src/systems/BossCinematicSystem.js`
- **Assets:** 12 file PNG RGBA 512×512 orisinal AI-generated pada `assets/modern/vfx/cinematics/` (terdaftar di `MODERN_ASSETS_MANIFEST.cinematics` dan `sw.js`).
- **Lifecycle:**
  - `boss:spawned` → `triggerEntrance(boss)`: portal tematik (`portal_*.png`) berputar dengan eased scale dan alpha di posisi masuk boss.
  - `boss:phase` → `triggerPhase(boss, phaseIndex)`: `transformation_lightning.png`, `transformation_shockwave.png`, atau `dimensional_fracture.png`.
  - `boss:defeated` → `triggerDefeat(boss)`: snapshot terakhir boss memicu `defeat_cosmic_burst.png`, `defeat_armor_shards.png`, dan `defeat_disintegration.png`.
- **Integritas:**
  - Tidak pernah menerbitkan ulang event `boss:phase`, `boss:defeated`, atau `level:completed` (0 duplikasi reward/XP/skor).
  - Snapshot visual terpisah dari lifecycle entity boss agar tidak pernah menyebabkan freeze setelah entity dibersihkan.
  - `skip()` bersifat idempotent dan tidak menambah reward/HP/progress.
