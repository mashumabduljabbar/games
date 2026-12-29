# Progression System — Space Impact: Reborn (v1.3.0)

## Arsitektur
- **Konfigurasi:** `src/config/progression.config.js`
- **Engine/State:** `src/systems/ProgressionSystem.js`
- **Penyimpanan:** `StorageSystem.data.progression` (terintegrasi penuh dengan `localStorage`, Export/Import JSON, dan migrasi).

## Formula Kurva XP (Level 1–100)
$$\text{XP}(\text{level}) = \text{round}_{50}\!\left(250 + 22 \times \text{level} + 2.4 \times \text{level}^2\right)$$

- Level minimum: `1` (0 XP).
- Level maksimum: `100` (`MAX LEVEL`).
- Pada Level 100, `xpRequiredForNextLevel(100) = 0`, `lifetimeXPEarned` tetap bertambah, dan tidak ada level-up berulang.

## Simulasi Balancing
| Target Level | Pangkat | XP ke Level Berikutnya | Total XP Kumulatif |
|---:|---|---:|---:|
| 1 | Cadet | 250 | 0 |
| 5 | Rookie Pilot | 400 | 1.300 |
| 10 | Junior Pilot | 700 | 4.000 |
| 25 | Captain | 2.300 | 24.400 |
| 50 | Fleet Captain | 7.350 | 136.500 |
| 75 | Admiral | 15.400 | 412.600 |
| 100 | Multiverse Legend | 0 (MAX) | 919.400 |

## Anti-Duplikasi & Migrasi Pemain Lama
- Setiap reward memiliki `rewardId` unik (mis. `${runId}:boss:modern_01:1`, `ach:first_blood`, `migration:legacy_v130`).
- `runLegacyMigration()` berjalan tepat satu kali (`migrationApplied: true`) berdasarkan statistik historis valid (`enemiesDestroyed * 4 + bossesDefeated * 120 + wins * 100 + achievements * 75 + classicCompleted * 80 + modernCompleted * 120`).
