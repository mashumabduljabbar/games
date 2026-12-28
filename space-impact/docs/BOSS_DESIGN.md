# Boss Design Document — Space Impact: Reborn

Total target: **23 Boss** (8 Boss Mode Klasik + 15 Boss Mode Modern).
*Catatan: Parameter statistik yang belum diuji pada Mode Modern adalah rancangan awal dan dapat disesuaikan melalui balancing.*

---

## Bagian A — 8 Boss Mode Klasik (IMPLEMENTED di v0.5.0)

Seluruh boss klasik menggunakan siluet pixel monokrom original, tanpa karakter Marvel.

| ID | Nama | Lv | Ukuran (W×H) | HP | Gerak | Pola Serangan & Fase | Cooldown | Damage | Skor |
|---|---|---:|---|---:|---|---|---|---:|---:|
| `classic_01` | Dreadnought Mk-I | 01 | 96×72 | 260 | `vertical` | 2 fase: `single` → `spread3` | 1.5s → 1.2s | 25 | 1500 |
| `classic_02` | Twin Claw | 02 | 104×80 | 320 | `vertical` cepat | 2 fase: `burst` → `spread3` | 1.35s → 1.05s | 28 | 2000 |
| `classic_03` | Iron Jelly | 03 | 100×88 | 380 | `figure8` | 2 fase: `wave` → `spread3` | 1.3s → 1.0s | 30 | 2500 |
| `classic_04` | Sentry Turret | 04 | 112×88 | 440 | `hover_fast` | 3 fase: `aimed` → `spread3` → `spread5` | 1.25s → 0.9s | 32 | 3000 |
| `classic_05` | Viper Wyrm | 05 | 116×76 | 500 | `figure8` cepat | 3 fase: `wave` → `aimed` → `spread5` | 1.2s → 0.85s | 35 | 3500 |
| `classic_06` | Pulsar Core | 06 | 108×92 | 580 | `vertical` + `charge` | 3 fase: `spread3` → `burst` → `spread5` | 1.15s → 0.8s | 38 | 4000 |
| `classic_07` | Siege Carrier | 07 | 124×96 | 660 | `hover_fast` | 3 fase: `burst` → `spread5` → `aimed`+`spread5` | 1.1s → 0.78s | 40 | 4500 |
| `classic_08` | Omega Hive | 08 | 128×104 | 780 | `figure8` + `charge` | 4 fase: `spread3` → `aimed` → `wave` → `spread5` | 1.05s → 0.72s | 45 | 6000 |

**Victory Condition:** HP Boss mencapai `0` → animasi ledakan → `Misi Selesai` (atau `Ending Klasik` pada `classic_08`).

---

## Bagian B — 15 Boss Mode Modern (PLANNED v0.7.0–v0.9.0 — Rancangan Awal)

| ID | Nama Referensi | Lv | HP (Awal) | Fase | Mekanisme Utama | Skor (Awal) |
|---|---|---:|---:|---:|---|---:|
| `modern_01` | Laufey | 01 | 500 | 2 | Tembakan kristal es, gelombang pembeku, minion es | 2500 |
| `modern_02` | Grandmaster | 02 | 600 | 2 | Mesin gladiator, pemanggilan drone, serangan arena | 3000 |
| `modern_03` | High Evolutionary | 03 | 700 | 3 | Manipulasi gravitasi, gelombang energi, makhluk eksperimen | 3500 |
| `modern_04` | Ronan the Accuser | 04 | 820 | 3 | Energi ungu, gelombang kejut, armada Kree | 4200 |
| `modern_05` | Hela | 05 | 920 | 3 | Hujan bilah, proyektil pedang, pasukan undead | 4800 |
| `modern_06` | Surtur | 06 | 1050 | 3 | Pedang energi raksasa, gelombang api, hujan meteor | 5500 |
| `modern_07` | Ego the Living Planet | 07 | 1150 | 3 | Tentakel energi, perubahan lingkungan, serangan inti | 6200 |
| `modern_08` | Gorr the God Butcher | 08 | 1250 | 3 | Teleportasi, monster bayangan, bilah energi | 7000 |
| `modern_09` | Galactus | 09 | 1400 | 3 | Energi kosmik, pancaran laser raksasa, penjaga kosmik | 8000 |
| `modern_10` | Arishem the Judge | 10 | 1550 | 3 | Energi kosmik, serangan area, gelombang gravitasi | 9000 |
| `modern_11` | Thanos | 11 | 1750 | 4 | Serangan 6 Infinity Stones (Ruang, Waktu, Realitas, Energi) | 10500 |
| `modern_12` | Dormammu | 12 | 1900 | 4 | Teleportasi, perubahan arena, portal serangan dimensional | 12000 |
| `modern_13` | Infinity Ultron | 13 | 2100 | 4 | Laser kosmik, multi-arah, drone, manipulasi realitas | 14000 |
| `modern_14` | Kang the Conqueror | 14 | 2300 | 4 | Time freeze, time slow, teleportasi, duplikasi, varian | 16000 |
| `modern_15` | God Emperor Doom | 15 | 3000 | 5 | Final Boss 5 fase + Misi Pelarian Battleworld | 25000 |

### Spesifikasi Khusus Final Boss — God Emperor Doom (`modern_15`)
1. **Fase 1 (HP 100–80%):** Serangan energi dan pemanggilan Doombot.
2. **Fase 2 (HP 80–60%):** Manipulasi gravitasi arena.
3. **Fase 3 (HP 60–40%):** Pembukaan portal dan pemanggilan musuh dari level sebelumnya.
4. **Fase 4 (HP 40–20%):** Manipulasi waktu dan distorsi realitas.
5. **Fase 5 (HP 20–0%):** Serangan kosmik maksimal.
6. **Pasca-Kekalahan:** Battleworld runtuh → pemain menavigasi menuju portal pelarian → Cinematic Ending & pencapaian penyelesaian campaign.
