# ROADMAP — Space Impact: Reborn

Target rilis stabil: `v1.0.0`

| Versi | Nama | Ruang Lingkup | Status |
|---|---|---|---|
| `v0.1.0` | Core Game Engine | Engine dasar, game loop, delta time, movement, input (keyboard & touch), collision, musuh dasar, responsive canvas, dev preview | Selesai |
| `v0.2.0` | Combat System | Sistem nyawa, kesehatan (HP), damage, senjata standar & khusus, power-up, combo, boss engine dasar | Selesai |
| `v0.3.0` | Application Foundation | Menu utama, sistem penyimpanan (LocalStorage/IndexedDB + migrasi), pengaturan, PWA (manifest, service worker, offline cache) | Selesai |
| `v0.4.0` | Classic Visual Engine | ClassicRenderer, mode LCD (Hijau/Hitam Putih/Biru), pixel-preserving scaling, sprite retro original, audio 8-bit Web Audio API | Selesai |
| `v0.5.0` | Classic Campaign | 8 level campaign klasik, 8 boss unik klasik, level intro & completion, ending klasik | Selesai |
| `v0.6.0` | Classic Complete | Mode Bertahan Hidup (Survival), Mode Tantangan Boss (Boss Rush), balancing klasik | Selesai |
| `v0.7.0` | Modern Planetary Campaign | ModernRenderer (full-color, parallax, particle, screen shake), Chapter I (Level 1–3: Jotunheim, Sakaar, Counter-Earth) | Selesai |
| `v0.7.1` | Boss Encounter & Gameplay Improvement | Hybrid duration OR kill boss spawn, Boss Encounter State Machine, Travel Progress Bar, Boss Warning & Countdown 3-2-1, Boss HP % & Phase Indicator, Boss Battle BGM | Selesai |
| `v0.7.2` | Modern Character & Boss Visual Enhancement | Native AI Image Generation (Nano Banana) untuk Laufey, Grandmaster + Mech, High Evolutionary (sprite & portrait) + Modern Starfighter, AssetManager, CharacterAnimator | Selesai |
| `v0.8.0` | Galactic & Cosmic Campaign | Chapter II & III (Level 4–9: Xandar, Asgard, Muspelheim, Ego's Planet, Shadow Realm, Knowhere), Warp Jump, HapticSystem, 12 Power-Up PNG icons & Active HUD | Selesai |
| `v0.8.1` | Enemy Visual & Mobile Control Enhancement | 27 sprite musuh Modern tematik (9 lokasi × 3 arketipe), Virtual Joystick, Touch Drag, Edge-Triggered BOM + badge amunisi & auto-disable, Kustomisasi Kontrol Mobile | Selesai |
| `v0.9.0` | Universal & Multiverse Campaign | Chapter IV & V (Level 10–15: Celestial Realm, Titan, Dark Dimension, Shattered Universe, TVA, Battleworld 5-phase boss), Battleworld Escape Sequence, Galaxy Map, Cinematic Ending | Selesai |
| `v0.9.5` | Release Candidate | Modern Survival, Modern Boss Rush (15 Boss), 40 Achievements (5 Tiers), Profil & Hall of Fame, Ensiklopedia 23 Boss, RC Testing | Selesai |
| `v1.0.0` | Stable Release | Rilis stabil produksi kompatibel GitHub Pages (`/games/space-impact/`), 12 ukuran ikon PWA, hardening save data & XSS, dokumentasi rilis final | Selesai |
| `v1.0.1` | Game Over & Player Score History | Input Nama Pemain/Alias di Result Screen, Simpan Skor anti-duplikasi (`runId`), pemisahan pencatatan statistik vs skor, halaman Riwayat Permainan (cari, filter, urutkan, pagination) | Selesai |
| `v1.1.0` | Hangar & Ship Collection | Hangar Multiverse dengan 11 pesawat playable, Campaign & Retroactive Unlock, integrasi gameplay & Score History | Selesai |
| `v1.1.1` | Playable Character Expansion | 5 karakter humanoid playable (Thor, Iron Man Mk 85, Captain Marvel, Kang, God Emperor Doom), total 16 unit di Hangar, Tab Karakter, hadiah Galaxy Map | Selesai |
| `v1.1.2` | Character Combat Enhancement | 5 Special Skill (Q / tombol Skill), 5 Ultimate (resource Mega Bomb), 15 SVG ability icons, cooldown gameplay-time, haptic & HUD | Selesai |
| `v1.1.3` | Progression & Balancing | Sistem 5 atribut (HP/Speed/ATK/Fire Rate/Defense), 6 Tier, Specialization, Bandingkan Unit di Hangar, Attribute Caps, `balanceVersion` | Selesai |
| `v1.2.0` | Multiverse Collection Stable | Finalisasi Multiverse Collection (16 unit, 5 Special Skill, 5 Ultimate, 6 Tier, Unit Comparison, Score History, PWA offline, dokumentasi & rollback plan) | Selesai |
| `v1.2.1` | Bug Fix & Boss Rush Enhancement | Perbaikan bug `undefined` pada Mission Complete, Boss Rush Independent Unlock System, Menu Jeda Interaktif + Mid-Battle Unit Swap | Selesai |
| `v1.2.2` | Modern Unit Visual Enhancement | **16/16 unit visual selesai** (2 Nano Banana + 14 Original Asset Pack transparan RGBA), redesign Hangar & Boss Rush Swap 4-kolom responsif | Selesai |
| `v1.2.3` | Mobile Responsive, Auto Rotation & PWA Reliability | `OrientationSystem`, auto-rotasi Portrait/Landscape + safe-area, tombol Layar Penuh, preferensi orientasi, pelestarian state saat rotasi | Selesai |
| `v1.2.4` | Mobile Gameplay, Boss Transition & Touch Control Fix | Uniform canvas scaling (fix landscape stretching), fix Boss Rush transition hang (`getModernLevel`), Immersive Mode, Swipe + Auto Fire | Selesai |
| `v1.11.0–v1.11.7` | Boss Codex, Visual Refinement & Offline Readiness | Ensiklopedia 28 Boss, 4 Refined Humanoid Bosses (Nano Banana), Action Icons, Dynamic Offline Readiness Indicator | Selesai |
| `v1.12.0` | Multi-Phase Boss Transformation & Combat Evolution | Boss Phase Registry (20 Modern Bosses / 75 Phases), transformasi visual multi-fase, Enrage System, Boss Phase HUD & Codex Phase Tabs | Selesai |
| `v1.12.1–v1.12.2` | Critical Mobile Immersive Gameplay Layout Fix | Perbaikan TDZ crash `orientationSystem`, full-viewport Gameplay Root (`100vw × 100dvh`), overlay Circular D-Pad & Fire/Bomb tanpa panel bawah, toolbar ringkas kanan atas, widescreen space overscan, verifikasi Chrome CDP 7 viewport | Selesai |

---

## Arsip Prompt Historis & Usulan Masa Depan
- **Arsip Prompt (`v0.1.0`–`v1.2.0`):** [`prompts/MASTER_ROADMAP.md`](prompts/MASTER_ROADMAP.md) & [`prompts/README.md`](prompts/README.md) (20 prompt historis + 4 dokumen pendukung).
- **Usulan Roadmap Lanjutan (Belum Disetujui):** [`prompts/FUTURE_ROADMAP.md`](prompts/FUTURE_ROADMAP.md).
- **Panduan Pemeliharaan:** [`prompts/MAINTENANCE_GUIDE.md`](prompts/MAINTENANCE_GUIDE.md).

### v1.2.5 — iOS Installation, Anti-Zoom & Floating Analog Joystick (Selesai)
- [x] Universal PWA Install Button (`PwaInstallSystem`) + modal panduan visual iOS/iPadOS.
- [x] Anti-Accidental Zoom (`TouchGestureGuard`) & input mobile ≥ 16px.
- [x] Floating Analog Joystick 360° + 4 skema kontrol mobile + customisasi deadzone & preview kontrol.
- [x] 3 automated test suite v1.2.5 (29/29 suite lulus) & sinkronisasi `sw.js` (`space-impact-cache-v1.2.5`).
