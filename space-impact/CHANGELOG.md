# Changelog

Semua perubahan penting pada proyek **Space Impact: Reborn** dicatat dalam file ini.

## [1.14.1] - 2026-12-31 — Character Combat Stability & Universal Gameplay Integration

### Fixed
- **Critical Root Cause — Skill & Ultimate Freeze (`src/core/GameEngine.js`, `src/systems/CombatSystem.js`):** `onAbilityBossDamaged` sebelumnya membaca `res.phaseChanged` dan `res.defeated` dari nilai kembalian `boss.takeDamage(dmg)` yang bertipe `boolean`, sehingga ketika Thor atau karakter lain mengalahkan boss dengan Skill/Ultimate, event `boss:defeated` tidak pernah diterbitkan dan permainan terjebak di arena kosong. Kini `onAbilityBossDamaged` menggunakan nilai boolean `defeated`, memeriksa `boss._lastPhaseChanged`, serta memasang guard idempotent `boss._defeatedHandled` di `GameEngine` dan `CombatSystem` agar tidak pernah terjadi double boss defeat / double reward.
- **Universal Mid-Game Unit Selection (`GameEngine.swapUnitUniversal`, `main.js`, `MenuController.js`):** Tombol `Tukar Pesawat / Karakter` pada menu Jeda kini aktif di seluruh mode (Classic/Modern Campaign, Survival, Boss Rush Standard/Advanced/Extended) dengan tetap mempertahankan aturan unlock masing-masing mode, HP proporsional, skor, nyawa, power-up, status boss, dan sisa cooldown kemampuan.
- **Universal Character Combat:** `CharacterCombatSystem` kini aktif di seluruh mode saat karakter playable dipilih, termasuk setelah pergantian unit saat Jeda.
- **Universal Boss Attack System:** Serangan khusus boss kini aktif di Modern Campaign, Survival, Boss Rush Standard, dan Boss Rush Advanced dengan jeda serangan yang dibedakan antara Standard (`8.0s`) dan Advanced (`5.0s`).

## [1.14.0] - 2026-12-30 — Boss Cinematic & Battle Presentation

### Added
- **12 Aset PNG Cinematic VFX (`assets/modern/vfx/cinematics/`):** Integrasi 12 aset PNG RGBA 512×512 tervalidasi SHA-256 (`portal_frost`, `portal_inferno`, `portal_shadow`, `portal_cosmic`, `portal_temporal`, `portal_prismatic`, `transformation_lightning`, `transformation_shockwave`, `dimensional_fracture`, `defeat_armor_shards`, `defeat_cosmic_burst`, `defeat_disintegration`) ke `MODERN_ASSETS_MANIFEST.cinematics` dan precache SW `v1.14.0` (356/356 aset terverifikasi).
- **BossCinematicSystem (`src/systems/BossCinematicSystem.js`):** Sistem sinematik boss berbasis snapshot visual (tidak bergantung pada entity boss yang sudah dihapus, tidak pernah menggandakan event reward/phase/defeat, `skip()` idempotent, mendukung `enabled`, `skipSeen`, `intensity`, dan pause-safe).
- **Pemetaan 20 Boss Modern:** Seluruh 20 boss Modern (15 Original + 5 Expanded) memiliki pemetaan portal kemunculan, efek transformasi fase, dan ledakan kekalahan tematik.
- **Dokumentasi & Pengujian:** `docs/BOSS_CINEMATIC_DESIGN.md`, `tests/v1140-boss-cinematic.test.mjs`, serta sinkronisasi seluruh versi dan PWA cache ke `v1.14.0`.

## [1.13.0] - 2026-12-30 — Character Ability & Combat VFX Evolution

### Added & Fixed
- **CharacterAbilityVfxSystem (`src/systems/CharacterAbilityVfxSystem.js`):** Sistem VFX modular berbasis aset PNG existing (`lightning_bolt.png`, `mechanical_missile.png`, `cosmic_beam.png`, `temporal_rift.png`, `gravity_singularity.png`, `energy_shockwave.png`, `cosmic_orb.png`, dan Shield VFX) untuk seluruh 7 Special Skill dan 7 Ultimate.
- **Root Cause Fix:** `GameEngine.render()` kini meneruskan `characterCombat` dan `characterEffects` ke `ModernRenderer`, yang merender seluruh efek serangan khusus karakter secara penuh.
- **Penyempurnaan 7 Karakter:**
  - **Thor:** Chain Lightning menerapkan damage boss secara akurat dan tidak memicu cooldown tanpa target valid; Bifrost Thunderstorm merender badai petir + shockwave.
  - **Iron Man Mark 46 (`iron-man-mark-85`):** Micro Missile Barrage menandai proyektil `micro-missile` + efek peluncuran; Unibeam Overload merender pancaran energi dada melintasi arena.
  - **Captain Marvel:** Binary Charge aura kosmik + buff damage/speed; Binary Explosion ledakan kosmik.
  - **Kang the Conqueror:** Time Distortion medan temporal + slow 0.6×; Temporal Collapse gelombang temporal.
  - **God Emperor Doom:** Reality Manipulation pull + tick damage + deflect proyektil; Reality Collapse gelombang realitas.
  - **Sentry (`void-guardian`):** Implementasi penuh **Gravity Pulse** (pull, slow 0.72×, tick damage 16/0.5d) + **Void Collapse** + 3 ikon SVG tersendiri (`sentry-*.svg`).
  - **Stan Lee (`eternal-ascendant`):** Implementasi penuh **Radiant Surge** (`damageBonus +25%`, `fireRateBonus +25%`, `speedBonus +10%`) + **Eternal Flare** + 3 ikon SVG tersendiri (`stanlee-*.svg`).
- **Mobile Action UI:** Ikon dinamis pada `#btn-skill` & `#btn-bomb` (ULT), indikator cooldown melingkar (`.skill-cd-ring`), glow saat skill siap (`.is-ready-glow`), tooltip & `aria-label` nama kemampuan.
- **Dokumentasi & PWA:** Menambahkan `docs/CHARACTER_ABILITY_ASSET_AUDIT.md`, `docs/ABILITY_REGISTRY.md`, `tests/v1130-character-ability-vfx.test.mjs`, serta pembaruan precache SW ke `v1.13.0` (343 aset terverifikasi).

## [1.12.4] - 2026-12-30 — PWA Offline Readiness & Automatic Cache Recovery

### Fixed
- **Akar Masalah "Offline Belum Siap":** Melengkapi `PRECACHE_ASSETS` di `sw.js` menjadi **336/336 aset terverifikasi** (termasuk 6 modul JS inti yang sebelumnya belum tercakup, seluruh sprite pesawat, karakter, musuh, kemampuan, ikon PWA, dan 12 PNG Shield VFX) tanpa file hilang maupun duplikat.
- **Automatic Cache Recovery (`sw.js`, `UpdateSystem.js`, `main.js`):** Menambahkan `fetchWithRetry()` dengan exponential backoff dan timeout per-request, `RECOVER_MISSING_ASSETS` (hanya mengunduh aset yang belum tersedia/tidak valid tanpa menghapus cache aktif yang berfungsi), siaran progres real-time (`CACHE_RECOVERY_PROGRESS`), serta auto-resume saat koneksi internet kembali pulih (`online` event).
- **Status Kesiapan Offline Akurat:** Menghapus fallback palsu `registration.active -> Siap Offline`. Status kini mencerminkan hasil pemeriksaan nyata: `Memeriksa`, `Mengunduh Aset (XX%)`, `Memvalidasi Aset`, `Siap Offline`, `Unduhan Tertunda`, `Offline Belum Siap`, atau `Penyimpanan Tidak Mencukupi`, lengkap dengan tombol `Lanjutkan Unduhan` yang benar-benar memulihkan aset hilang.
- **Penyempurnaan Diagnostik Aplikasi (`MenuController.js`, `index.html`):** Menampilkan daftar path aset gagal beserta penyebabnya, estimasi kapasitas penyimpanan, waktu pemeriksaan terakhir, serta tombol `Periksa Ulang`, `Unduh Aset yang Hilang`, `Perbaiki Cache`, dan `Salin Laporan Diagnostik`. Data pemain (`localStorage`) dan cache game lain di `/games` tetap 100% aman.

## [1.12.3] - 2026-12-30 — Advanced Boss Combat Balancing & Shield VFX Enhancement

### Added
- Integrasi 12 aset PNG transparan Shield VFX (`assets/modern/vfx/shields/`) dan `ShieldVfxSystem` dengan object pooling serta proporsi perisai khusus pesawat vs karakter humanoid.
- Boss Elemental Shield (`Boss.activateBossShield`, `isShieldActive`) dan pemindahan HUD Active Timed Power-Ups / Shield Duration Bar ke sudut kiri atas di bawah HP bar (`y = 74`).

## [1.12.2] - 2026-12-30 — Critical Mobile Immersive Gameplay Layout Fix

### Fixed
- **TDZ Runtime Crash di `src/main.js`:** Memindahkan inisialisasi `orientationSystem` dan `btnFullscreen` ke sebelum pemanggilan `syncOrientationButton()` (memperbaiki `ReferenceError: Cannot access 'orientationSystem' before initialization` yang sebelumnya menghentikan eksekusi listener `state:change`, `body.is-playing`, `updateDebugHud` FPS/Entitas, `btn-fullscreen`, dan `registerServiceWorker()`).
- **Undefined `handleResize()` & `ResizeObserver`:** Mendefinisikan `handleResize()` secara eksplisit dan memasang `ResizeObserver` pada `#canvas-frame` agar perubahan layout immersive atau rotasi langsung memperbarui dimensi canvas.
- **Immersive Gameplay Root & Overlay Controls (`src/styles/main.css`):** Memperbaiki nested `@media` dan selector `.move-pad`; menjadikan `.app-shell` (`100vw × 100dvh`, `position: fixed; inset: 0`) sebagai Gameplay Root dengan `#game-canvas` penuh, menyembunyikan header desktop (`.brand`, `.debug-bar`, `#btn-menu`, `#btn-restart`), menempatkan toolbar ringkas (`Jeda`, `Fullscreen`, `Orientation Lock`) di kanan atas, serta menjadikan Circular D-Pad dan `TEMBAK`/`BOM`/`SKILL` sebagai overlay langsung di dalam arena tanpa panel bawah terpisah dan tanpa scroll.
- **Seamless Ultrawide Camera Overscan & Non-Overlapping Score HUD (`BaseRenderer.js`, `ModernRenderer.js`):** Menambahkan horizontal widescreen space overscan (`viewLeft`/`viewWidth`) dengan uniform scaling (`scaleX === scaleY`, tanpa stretch dan tanpa mengubah koordinat gameplay `960×540`) serta menurunkan panel Skor kanan atas (`y = 76`) tepat di bawah toolbar ringkas.
- **100% Automated Test Suite Recovery:** Memperbaiki seluruh test suite termasuk real-browser CDP layout & multi-touch test (`tests/v1122-mobile-immersive-browser.test.mjs`).

## [1.10.6] - 2026-12-29 — Boss Attack VFX Runtime Hotfix

### Fixed
- **Explicit Per-Boss `vfxId` & `secondaryVfxId` (`src/config/boss-attacks.config.js`)**: memetakan sprite PNG spesifik per boss (Laufey `ice_crystal` / `energy_spear` / `cosmic_beam + ice_crystal`, Hela `flying_sword` / `shadow_blade`, Surtur `flaming_meteor` / `fireball`, Ego `energy_tentacle` / `gravity_singularity`, Gorr `dimensional_portal` / `shadow_blade`).
- **Proportional Tiled Beam & Arena Clipping (`src/renderers/ModernRenderer.js`)**: mengganti stretching 1-frame beam yang terlihat seperti garis lurus dengan tiling proporsional + overlay sprite sekunder (mis. kristal es pada Glacial Beam), menambahkan `ctx.clip()` pada batas arena, menurunkan opasitas zona warning (`0.09–0.16`), dan menambahkan fade-out fase `RECOVERY`.
- **AssetManager Lazy-Load Fallback (`src/systems/AssetManager.js`)**: otomatis memicu `preload([path])` jika sprite diminta sebelum preload selesai agar tidak terjebak fallback `fillRect`.
- **HUD Non-Overlap (`src/styles/main.css`)**: memindahkan kontrol header mengambang ke kanan bawah saat gameplay aktif agar tidak menutupi HUD Skor di kanan atas.

### Added
- `tests/v1106-boss-vfx-hotfix.test.mjs` & `prompts/v1.10.6_prompt.md` — total **174/174 tests PASSED**.

### Changed
- Versi disinkronkan ke `1.10.6` pada `version.json`, `src/config/game.config.js`, `index.html`, dan `sw.js` (`space-impact-cache-v1.10.6`).

## [1.10.5] - 2026-12-29 — Ship Asset Completion, Character Rename & Earlier Unlock

### Added
- **3 Sprite PNG Pesawat Chapter VI (`assets/modern/ships/`)**: `nexus-phantom.png`, `omega-dreadnought.png`, dan `eternity-interceptor.png` melengkapi seluruh 14 pesawat Modern dengan sprite PNG RGBA transparan.
- `tests/v1105-ship-rename-unlock.test.mjs` & `prompts/v1.10.5_prompt.md`.

### Changed
- **Pembaruan Nama Tampilan Karakter (ID internal tetap utuh):**
  - `iron-man-mark-85` → **Iron Man Mark 46**
  - `void-guardian` → **Sentry**
  - `eternal-ascendant` → **Stan Lee**
- **Aturan Unlock Karakter Lebih Awal (Modern Campaign & Boss Rush):** Thor (Lv 05, sebelum Hela), Iron Man Mark 46 (Lv 06, setelah Hela), Captain Marvel (Lv 07), Kang the Conqueror (Lv 08), God Emperor Doom (Lv 09), Sentry (Lv 10), dan Stan Lee (Lv 11). Karakter yang baru terbuka langsung tersedia melalui **Jeda → Tukar Pesawat/Karakter** tanpa mengulang permainan.
- Versi disinkronkan ke `1.10.5` pada `version.json`, `src/config/game.config.js`, `index.html`, dan `sw.js` (`space-impact-cache-v1.10.5`).

## [1.10.4] - 2026-12-29 — Character Visual Refresh & Hangar Consistency

### Changed
- **6 Sprite PNG Karakter Alternatif (`assets/modern/characters/*/sprite.png`)**: mengintegrasikan 6 sprite PNG RGBA transparan dari paket visual v1.10.4 untuk `thor` (*Storm Knight*), `iron-man-mark-85` (*Copper Flight Ace*), `captain-marvel` (*Stellar Pilot*), `god-emperor-doom` (*Ivory Arcanist*), `void-guardian` (*Golden Voyager*), dan `eternal-ascendant` (*Thread Inventor*). Sprite `kang-conqueror` dan seluruh 14 pesawat dipertahankan tanpa perubahan; seluruh ID internal, statistik, unlock, dan kemampuan tempur tetap utuh.
- **Hangar Tab Consistency (`MenuController.js`, `index.html`)**: jumlah tab **Pesawat (14)** dan **Karakter (7)** kini dihitung dinamis dari `HangarSystem.getSummary()` (tidak lagi hardcode 11/5).
- Versi disinkronkan ke `1.10.4` pada `version.json`, `src/config/game.config.js`, `index.html`, dan `sw.js` (`space-impact-cache-v1.10.4`).

### Added
- `tests/v1104-character-refresh.test.mjs` & `prompts/v1.10.4_prompt.md` — total **171/171 tests PASSED**.

## [1.10.3] - 2026-12-29 — Boss Attack Visual Effects & Adaptive Power-Up Balancing

### Added
- **18 Aset PNG Transparan Boss VFX (`assets/modern/vfx/*.png`)**: diintegrasikan penuh ke `MODERN_ASSETS_MANIFEST.vfx` (`AssetManager` preload), `BOSS_VFX_SPRITES` (`boss-attacks.config.js`), dan precache PWA `space-impact-cache-v1.10.3`.
- **Sprite-Based Boss Attack Rendering (`ModernRenderer._drawAdvancedBossAttack`)**: seluruh serangan aktif boss kini menggunakan ilustrasi PNG transparan dengan animasi runtime (beam stretch sepanjang sumbu panjang, rotasi/pulsing untuk portal/singularity/shockwave/temporal rift, dan barrage terbang untuk meteor/kristal/pedang/rudal/drone/ranjau) — bukan lagi sekadar garis lurus.
- **Adaptive Power-Up Balancing (`AdvancedBossAttackSystem.pickSafePowerUpSpawn`)**: menyesuaikan bobot HP/Bomb/Shield secara terbatas berdasarkan kondisi pemain, meniadakan drop 1UP sia-sia saat nyawa sudah 10, dan menjaga spawn aman di luar zona hazard.
- Suite pengujian baru `tests/v1103-boss-vfx-adaptive.test.mjs` — total **170/170 tests PASSED**.
- `prompts/v1.10.3_prompt.md`.

### Changed
- Versi disinkronkan ke `1.10.3` pada `version.json`, `src/config/game.config.js`, `index.html`, dan `sw.js` (`space-impact-cache-v1.10.3`).

## [1.10.2] - 2026-12-29 — Immersive Display & Advanced Boss Rush Runtime Integration Fix

### Fixed (3 UAT P0 Findings)
1. **Immersive Desktop & Mobile Full-Viewport Arena (`src/styles/main.css`)**: menghapus batas `max-width: 960px; max-height: 68dvh;` pada `.canvas-frame` saat `body.is-playing` aktif, menyembunyikan `.debug-bar` & footer `.control-info`, dan memaksimalkan arena 16:9 secara proporsional (`scale > 1.0×` pada desktop 1080p/1440p tanpa stretching).
2. **Dynamic Power-Up Runtime Spawning (`src/core/GameEngine.js`)**: menjalankan `this.advancedBossAttackSystem.update(dt)` di dalam `GameEngine.update(dt)` sehingga item HP, 1UP, Shield, BOM, dan senjata benar-benar di-spawn sebagai entity `PowerUp` nyata di arena (item pertama 8–12 dtk, berikutnya 12–18 dtk).
3. **Unique Boss Special Attacks Runtime & Visuals (`src/core/GameEngine.js`, `src/renderers/ModernRenderer.js`)**: menjalankan siklus `PREPARATION → WARNING → ATTACK → RECOVERY` secara alami sejak boss aktif (5–6 dtk pertama) lengkap dengan visual charging ring, zona warning merah berkedip, Large Lightning Beam / Energy Laser / Frost Wave / Gravity Singularity / Portal, serta label HUD `⚡ ADVANCED BOSS RUSH`.

### Added
- 5 suite pengujian runtime baru (`tests/v1102-*.test.mjs`) — total **168/168 tests PASSED**.
- `prompts/v1.10.2_prompt.md` dan `BUG_REGISTER_v1.10.2.md`.

### Changed
- Versi disinkronkan ke `1.10.2` pada `version.json`, `src/config/game.config.js`, `index.html`, dan `sw.js` (`space-impact-cache-v1.10.2`).

## [1.10.1] - 2026-12-29 — Advanced Boss Rush Menu Integration, Final Balancing & Stability

### Fixed (UAT P0)
- **Advanced Boss Rush Menu Integration (`index.html`, `src/ui/MenuController.js`)**: menambahkan pemilih 4 varian Modern Boss Rush (*Standard Original 15 Boss*, *Advanced Original 15 Boss*, *Standard Expanded 20 Boss*, *Advanced Expanded 20 Boss*) pada alur **Menu Utama → Mulai Permainan → Modern → Tantangan Boss** beserta status kunci yang jelas untuk Expanded, dan menampilkan label varian pada Result Screen.
- **Advanced Boss HP 150% & Attack System (`src/core/GameEngine.js`)**: menerapkan multiplier `1.5×` HP boss dan `AdvancedBossAttackSystem` secara aktif saat pemain memilih varian Advanced Boss Rush.

### Added
- 5 suite pengujian baru (`tests/v1101-*.test.mjs`) — total **163/163 tests PASSED**.
- `prompts/v1.10.1_prompt.md`, `RELEASE_NOTES_v1.10.1.md`, dan `BUG_REGISTER_v1.10.1.md`.

### Changed
- Versi disinkronkan ke `1.10.1` pada `version.json`, `src/config/game.config.js`, `index.html`, dan `sw.js` (`space-impact-cache-v1.10.1`).

## [1.10.0] - 2026-12-29 — Advanced Boss Rush, Unique Boss Attacks & Dynamic Power-Up System

### Added
- **4 Varian Modern Boss Rush (`src/config/boss-attacks.config.js`, `GameEngine.js`)**: `standard_original` (15 boss), `standard_expanded` (20 boss), `advanced_original` (15 boss), dan `advanced_expanded` (20 boss) dengan kategori skor terpisah tanpa mengubah Standard maupun Classic Boss Rush.
- **Boss Attack Registry (60 Serangan Unik)**: seluruh 20 Modern Boss (`modern_01`–`modern_20`) memiliki minimal 3 serangan bertema unik (Lightning Beam, Energy Laser, Frost Wave, Meteor Strike, Firestorm, Shockwave, Gravity Singularity, Portal Attack, Homing Barrage, Rotating Beam, Bullet Wall, Energy Mine, Temporal Projectile, Enemy Reinforcement, Arena Hazard).
- **AdvancedBossAttackSystem (`src/systems/AdvancedBossAttackSystem.js`)**: state machine `PREPARATION → WARNING → ATTACK → RECOVERY`, telegraph sesuai difficulty (Mudah 1.8–2.5s, Normal 1.2–1.8s, Sulit 0.9–1.4s), damage interval pada Large Beam, jaminan Safe Zone, seeded weighted random anti-repeat, serta **Dynamic Power-Up Spawner** (interval 12–18s, jeda saat pause, spawn di luar zona hazard aktif, 1UP langka).
- 6 suite pengujian baru (`tests/v1100-*.test.mjs`) — total **158/158 tests PASSED**.
- Dokumentasi `prompts/v1.10.0_prompt.md`, `docs/ADVANCED_BOSS_RUSH.md`, `docs/BOSS_ATTACK_REGISTRY.md`, dan `docs/BOSS_ATTACK_TELEGRAPH.md`.

### Changed
- Versi disinkronkan ke `1.10.0` pada `version.json`, `src/config/game.config.js`, `index.html`, dan `sw.js` (`space-impact-cache-v1.10.0`).

## [1.9.1] - 2026-12-29 — Responsive UI & Visual Polish Fix

### Fixed
- **Boss Warning Overlay Overflow (`src/renderers/ModernRenderer.js`, `src/renderers/CanvasTextHelper.js`)**: memisahkan judul menjadi 2 baris (*PERINGATAN!* & *MUSUH RAKSASA TERDETEKSI*), menggunakan bounding box terpisah untuk ilustrasi boss (kiri) dan kolom teks (kanan) dengan `measureText()`, dynamic font sizing, dan text wrapping sehingga tidak pernah keluar kotak atau bertumpuk dengan portrait boss pada seluruh 28 boss.
- **Global CSS Text Overflow (`src/styles/main.css`)**: menambahkan `min-width: 0`, `overflow-wrap: break-word`, dan `clamp()` font sizing pada kartu menu, misi, bengkel upgrade, profil, dan tombol.

### Added
- `src/renderers/CanvasTextHelper.js`, `tests/v191-responsive-ui.test.mjs`, dan `prompts/v1.9.1_prompt.md`.

### Changed
- Versi disinkronkan ke `1.9.1` pada `version.json`, `src/config/game.config.js`, `index.html`, dan `sw.js` (`space-impact-cache-v1.9.1`).

## [1.9.0] - 2026-12-29 — Release Candidate 2.0

### Added
- **Feature Freeze & Full Integration Audit**: verifikasi penuh seluruh 28 level/boss, 21 unit, 45 achievement, 100 player level, 15 rank, 77 kosmetik, 30/5/7 misi, Life Overflow Conservation of Health, dan PWA UpdateSystem.
- **9 Suite Pengujian Release Candidate (`tests/v190-*.test.mjs`)** — total **151/151 tests PASSED**.
- **8 Dokumen Release Candidate**: `prompts/v1.9.0_prompt.md`, `RELEASE_NOTES_v1.9.0.md`, `RELEASE_CANDIDATE_REPORT_v1.9.0.md`, `UAT_CHECKLIST_v1.9.0.md`, `BUG_REGISTER_v1.9.0.md`, `PERFORMANCE_REPORT_v1.9.0.md`, `COMPATIBILITY_MATRIX_v1.9.0.md`, dan `RELEASE_READINESS_v2.0.0.md`.

### Changed
- Versi disinkronkan ke `1.9.0` pada `version.json`, `src/config/game.config.js`, `index.html`, dan `sw.js` (`space-impact-cache-v1.9.0`).

## [1.8.0] - 2026-12-29 — Campaign Expansion & Life Overflow Correction

### Fixed (P0)
- **Life Overflow Correction (`src/entities/Player.js`, `src/systems/CombatSystem.js`)**: mengganti mekanisme partial-reserve overflow v1.6.0 dengan rumus **Conservation of Health** (`while (totalHP > maxHP && lives < 10) { totalHP -= maxHP; lives++; } currentHP = Math.min(totalHP, maxHP);`). Contoh: 5 nyawa, HP 80/100 + 30 HP → 6 nyawa, HP 10/100. 1UP tetap menambah +1 nyawa penuh tanpa mereset HP aktif.

### Added
- **Chapter VI — Beyond the Multiverse (Levels 16–20, `src/levels/modern/chapter6.levels.js`)**: 5 level baru (*The Fractured Nexus*, *The Machine Dominion*, *The Eternity Rift*, *The Endless Void*, *The Origin Beyond*) dan 5 boss baru (*Nexus Sentinel*, *Omega Architect*, *Chronos Prime*, *Void Sovereign*, *The Eternal Origin*) — total **8 Classic + 20 Modern = 28 Boss**.
- **5 Playable Units Baru (Total 21 Unit)**: `nexus-phantom`, `omega-dreadnought`, `eternity-interceptor`, `void-guardian` (*Gravity Pulse* / *Void Collapse*), dan `eternal-ascendant` (*Radiant Surge* / *Eternal Flare*).
- **Expanded Boss Rush (20 Boss)** di `src/config/boss-rush.config.js` tanpa mengubah Original 15-boss Boss Rush.
- **5 Achievement Chapter VI Baru (Total 45 Achievement)**: `nexus_explorer`, `machine_breaker`, `beyond_eternity`, `void_conqueror`, `eternal_champion`.
- **35 Aset SVG Lokal Orisinal Chapter VI (`assets/expansion/`)** & 6 suite pengujian baru (`v180-*`).

### Changed
- Versi disinkronkan ke `1.8.0` pada `version.json`, `src/config/game.config.js`, `index.html`, dan `sw.js` (`space-impact-cache-v1.8.0`).

## [1.7.0] - 2026-12-29 — Skin, Customization & PWA Update Enhancement

### Added
- **PWA Update Management (`src/systems/UpdateSystem.js`)**: perbandingan versi semantik (`compareSemver`, mis. `1.10.0 > 1.9.0`), pemeriksaan `version.json` no-cache, penanganan offline/timeout/HTTP error, serta tombol **Cek Pembaruan**, **Perbarui Sekarang**, **Nanti Saja**, **Coba Lagi**, dan **Mulai Ulang Aplikasi** langsung di Pengaturan dengan proteksi gameplay aktif & anti reload-loop.
- **CosmeticSystem & 77-Item Catalog (`src/config/cosmetics.config.js`, `src/systems/CosmeticSystem.js`)**: 10 Tema Skin, 8 Engine Trail, 8 Efek Proyektil, 8 Aura Karakter, 6 Efek Ledakan, 12 Avatar Pilot, 10 Bingkai Profil, dan 15 Gelar Pemain (total 77 entri).
- **Tab Kustomisasi (`🎨 Kustomisasi`) & Toko Kosmetik (`🛍️ Toko Kosmetik`) di Hangar**: preview visual real-time, equip per unit, Reset Default, dan pembelian menggunakan Galactic Credits / Cosmic Crystal dengan anti-duplikasi `txId` tanpa mengubah statistik tempur.
- 7 suite pengujian baru (`v170-*`) — total **135/135 tests PASSED**.
- Dokumentasi `prompts/v1.7.0_prompt.md`, `docs/COSMETIC_SYSTEM.md`, `docs/COSMETIC_REGISTRY.md`, dan `docs/PWA_UPDATE_SYSTEM.md`.

### Changed
- Versi disinkronkan ke `1.7.0` pada `version.json`, `src/config/game.config.js`, `index.html`, dan `sw.js` (`space-impact-cache-v1.7.0`).

## [1.6.0] - 2026-12-29 — Advanced Combat & Life Overflow System

### Added
- **Maximum Life Expansion (5 → 10 Nyawa) & Partial Reserve Life System (`src/entities/Player.js`)**: menyimpan `reserveLives` dalam persentase presisi (`0..100%`), respawn otomatis menggunakan cadangan parsial terlebih dahulu dengan HP akurat, serta pergantian unit Boss Rush mempertahankan persentase cadangan lintas `maxHP`.
- **HP Overflow System (`Player.heal(..., { allowOverflow: true })`, `CombatSystem.js`)**: kelebihan healing di atas `maxHP` otomatis mengisi cadangan nyawa parsial dan membentuk nyawa baru hingga maksimum 10; 1UP pada batas 10 melengkapi cadangan parsial yang belum penuh.
- **AdvancedCombatSystem (`src/systems/AdvancedCombatSystem.js`, `src/config/combat.config.js`)**:
  - **Advanced Combo:** jendela 5 detik (berhenti saat pause, reset saat timeout atau kehilangan nyawa), multiplier skor 1.00×–2.00× (cap 4.0× dengan X2).
  - **Critical Hit Deterministik:** base 5% / 150% damage, cap 25% / 200%, serta proteksi fase boss (`bossPhaseDamageCapRatio: 0.34`).
  - **Near Miss:** margin terpisah `26px`, 1 kali per proyektil, bonus skor kecil +25 (cap 2.500/run), tanpa invulnerability.
  - **Combat Performance Ranking (Grade D–S+)** & **Advanced Combat Statistics** tampil di Result Screen.
- 7 suite pengujian baru (`v160-*`) — total **128/128 tests PASSED**.
- Dokumentasi `prompts/v1.6.0_prompt.md`, `docs/ADVANCED_COMBAT_SYSTEM.md`, `docs/LIFE_OVERFLOW_SYSTEM.md`, `docs/COMBO_SYSTEM.md`, `docs/CRITICAL_HIT_SYSTEM.md`, dan `docs/COMBAT_RANKING.md`.

### Changed
- Versi disinkronkan ke `1.6.0` pada `version.json`, `src/config/game.config.js`, `index.html`, dan `sw.js` (`space-impact-cache-v1.6.0`).

## [1.5.0] - 2026-12-29 — Missions, Daily Challenges & Weekly Rewards

### Added
- **CalendarSystem (`src/systems/CalendarSystem.js`)**: sistem periode lokal offline (Daily `YYYY-MM-DD`, Weekly `YYYY-Www` Senin 00:00), seeded PRNG deterministik, dan deteksi clock rollback aman.
- **MissionSystem & Registry (`src/systems/MissionSystem.js`, `src/config/missions.config.js`)**: 5 Misi Harian (dari 30 template, filter kompatibilitas karakter), 7 Misi Mingguan, 30 Misi Karier permanen (5 kategori), 3 Tantangan Khusus aktif (dari 8 template), Bonus Selesai Semua Harian/Mingguan, dan **Hadiah Login 7 Hari** non-resetting.
- **Reward Inbox & Anti-Duplicate Claims**: misi selesai yang periodenya berakhir otomatis diarsipkan ke `unclaimedInbox` agar hadiah tidak pernah hilang; `claimedKeys` mencegah klaim ganda, double-click, maupun exploit Export/Import.
- **Mission Center 6 Tab (`index.html`, `src/ui/MenuController.js`, `src/styles/main.css`)**: Harian, Mingguan, Karier, Tantangan, Hadiah Login, Riwayat, tombol **Klaim** & **Klaim Semua**, serta Ringkasan Misi di layar hasil.
- **8 Ikon SVG Lokal (`assets/missions/*.svg`)** dan 7 suite pengujian baru (`v150-*`) — total **121/121 tests PASSED**.
- Dokumentasi `prompts/v1.5.0_prompt.md`, `docs/MISSION_SYSTEM.md`, `docs/MISSION_REGISTRY.md`, `docs/DAILY_LOGIN_SYSTEM.md`, `docs/CALENDAR_SYSTEM.md`, dan `docs/REWARD_SYSTEM.md`.

### Changed
- Versi disinkronkan ke `1.5.0` pada `version.json`, `src/config/game.config.js`, `index.html`, dan `sw.js` (`space-impact-cache-v1.5.0`).

## [1.4.0] - 2026-12-29 — Unit Upgrade & Resource System

### Added
- **ResourceSystem (`src/systems/ResourceSystem.js`, `src/config/upgrade.config.js`)**: mata uang lokal offline **Galactic Credits** dan **Cosmic Crystal** dengan validasi integer non-negatif, anti-overflow, anti-duplikasi `txId`, riwayat transaksi, dan Starter Grant satu kali (1.000 Credits + 3 Crystal).
- **UnitUpgradeSystem (`src/systems/UnitUpgradeSystem.js`)**: 5 atribut upgrade (HP +3%/lv, Attack +2.5%/lv, Fire Rate +2%/lv, Speed +1.5%/lv, Defense +2%/lv, Lv 0–10), batas level pilot (Lv 1–9→3, 10–19→5, 20–39→7, 40+→10), `FINAL_STAT_CAPS`, dan **Reset Upgrade** (refund 75% Credits aktual, 0% Crystal).
- **Bengkel Upgrade (`Workshop`) di dalam Hangar**: tab `🔧 Bengkel Upgrade` menampilkan ilustrasi unit, perbandingan statistik Dasar → Saat Ini → Berikutnya → Maks, biaya upgrade, alasan jika belum memenuhi syarat, tombol Reset Upgrade, dan aturan mode.
- **Aturan Mode-Spesifik (`GameEngine.js`)**: upgrade permanen aktif pada **Modern Campaign** dan **Modern Survival**, sedangkan **Classic Mode** dan **Modern Boss Rush** tetap menggunakan statistik dasar unit.
- **Ringkasan Resource pada Result Screen**: menampilkan perolehan Galactic Credits & Cosmic Crystal per sesi secara independen dari simpan skor.
- 5 suite pengujian baru (`v140-resource-system`, `v140-unit-upgrade`, `v140-upgrade-balancing`, `v140-transactions`, `v140-save-migration`) — total **113/113 tests PASSED**.
- Dokumentasi `prompts/v1.4.0_prompt.md`, `docs/RESOURCE_SYSTEM.md`, `docs/UNIT_UPGRADE_SYSTEM.md`, `docs/UPGRADE_REGISTRY.md`, dan `docs/ECONOMY_BALANCING.md`.

### Changed
- Versi disinkronkan ke `1.4.0` pada `version.json`, `src/config/game.config.js`, `index.html`, dan `sw.js` (`space-impact-cache-v1.4.0`).

## [1.3.0] - 2026-12-29 — Player XP, Rank & Progression System

### Added
- **ProgressionSystem (`src/systems/ProgressionSystem.js`, `src/config/progression.config.js`)**: sistem perkembangan pemain permanen offline (Level 1–100, kurva XP kelipatan 50, `totalXP`, `lifetimeXPEarned`, `processedRewardIds` anti-duplikasi, dan `xpHistory` maks 100 sesi).
- **15 Pangkat Kosmik & SVG Rank Badges (`assets/ranks/*.svg`)**: Cadet hingga Multiverse Legend dengan 15 lencana SVG lokal orisinal.
- **XP Reward Registry & Difficulty Multiplier**: XP dari musuh (Scout/Striker/Heavy/Elite), Boss Classic/Modern, Level/Chapter/Campaign/Boss Rush Complete, Survival Wave, dan Achievement pertama kali terbuka; multiplier Mudah 1.0x / Normal 1.25x / Sulit 1.5x diterapkan tepat satu kali.
- **Profil Pilot & Riwayat XP (`index.html`, `src/ui/MenuController.js`)**: avatar inisial, nama pilot, level, badge pangkat, XP bar, statistik seumur hidup, dan riwayat XP.
- **Level Up & Rank Promotion Ceremony**: notifikasi non-blocking `#xp-toast` (ditunda saat boss aktif agar tidak mengganggu), SFX `playLevelUp()` / `playRankPromotion()`, haptic `levelUp` / `rankPromotion`, serta Ringkasan XP di layar Game Over / Mission Complete.
- **Migrasi Pemain Lama (`runLegacyMigration`)**: backfill XP satu kali dari statistik v1.2.6 yang valid tanpa menghapus progres/koleksi/skor, kompatibel dengan Export & Import JSON.
- 4 suite pengujian baru (`v130-progression`, `v130-xp-rewards`, `v130-rank-system`, `v130-progression-migration`) — total **108/108 tests PASSED**.
- Dokumentasi `prompts/v1.3.0_prompt.md`, `docs/PROGRESSION_SYSTEM.md`, `docs/XP_REWARD_REGISTRY.md`, `docs/RANK_SYSTEM.md`, dan `docs/PLAYER_PROFILE.md`.

### Changed
- Versi disinkronkan ke `1.3.0` pada `version.json`, `src/config/game.config.js`, `index.html`, dan `sw.js` (`space-impact-cache-v1.3.0`).

## [1.2.6] - 2026-12-29 — Final Mobile UAT & Stability Patch

### Added
- **Adaptive Graphics (`Otomatis`)**: opsi `Otomatis` pada `#set-graphics-quality` & `ModernRenderer.setQuality('auto')` tanpa memengaruhi gameplay balancing.
- **iOS/Android Double-Tap Zoom Prevention**: `touch-action: manipulation` & `user-select: none` pada kontrol gameplay.
- 4 suite pengujian baru: `tests/v126-mobile-stability.test.mjs`, `tests/v126-gameplay-regression.test.mjs`, `tests/v126-performance.test.mjs`, `tests/v126-save-integrity.test.mjs`.
- Dokumentasi `prompts/v1.2.6_prompt.md`, `docs/MOBILE_UAT_REPORT.md`, dan `RELEASE_NOTES_v1.2.6.md`.

### Changed
- Versi disinkronkan ke `1.2.6` pada `version.json`, `src/config/game.config.js`, `sw.js` (`space-impact-cache-v1.2.6`), dan `ROADMAP.md`.

## [1.2.4] - 2026-12-29 — Mobile Gameplay, Boss Transition & Touch Control Fix

### Fixed
- **Landscape Stretching / Gepeng (`src/renderers/BaseRenderer.js`)**: mengganti non-uniform scaling (`scaleX !== scaleY`) menjadi **uniform scaling** (`scale = Math.min(targetW/logicalW, targetH/logicalH)`) dengan centering letterbox/pillarbox agar pesawat, karakter, boss, planet, dan HUD selalu proporsional di semua rasio layar.
- **Boss Transition Hang / Freeze (`src/systems/LevelSystem.js`)**: memperbaiki bug kritis di mana transisi **Modern Boss Rush** memanggil `getClassicLevel()` alih-alih `getModernLevel()` (menyebabkan `level.location === undefined` dan crash `TypeError` saat masuk boss berikutnya), serta menambahkan guard anti-duplikasi pada `onBossDefeated()`.

### Added
- **Immersive Gameplay Mode (`src/styles/main.css`, `src/main.js`)**: menyembunyikan header besar & debug bar pada mobile/tablet saat `GAME_STATES.PLAYING` (`body.is-playing`) untuk memaksimalkan arena.
- **Skema Kontrol `Swipe + Auto Fire` (`index.html`, `src/main.js`)**: melengkapi 4 skema kontrol mobile (*D-Pad*, *Virtual Joystick*, *Swipe / Touch Drag*, *Swipe + Auto Fire*) dengan `touch-action: none` pada canvas.
- 3 suite pengujian baru: `tests/v124-boss-transition.test.mjs`, `tests/v124-responsive-canvas.test.mjs`, `tests/v124-touch-controls.test.mjs`, serta `prompts/v1.2.4_prompt.md`.

### Changed
- Versi disinkronkan ke `1.2.4` pada `version.json`, `src/config/game.config.js`, `sw.js` (`space-impact-cache-v1.2.4`), `index.html`, `README.md`, dan `ROADMAP.md`.

## [1.2.3] - 2026-12-28 — Mobile Responsive, Auto Rotation & PWA Reliability

### Added
- **OrientationSystem (`src/systems/OrientationSystem.js`)**: deteksi otomatis Portrait/Landscape via `resize`, `orientationchange`, `visualViewport`, `screen.orientation`, dan `fullscreenchange` dengan feature detection & fallback aman.
- **Responsive Portrait & Landscape Mobile Layout (`src/styles/main.css`, `index.html`)**: safe-area padding (`env(safe-area-inset-*)`), rekomendasi putar ke Landscape non-blocking pada Portrait, arena maksimal + overlay kontrol kiri/kanan tanpa scroll pada Landscape mobile.
- **Pengaturan Preferensi Orientasi (`#set-orientation`)** & **Tombol Layar Penuh (`#btn-fullscreen`)** saat didukung browser.
- **Safe Orientation Transition (`src/main.js`)**: membersihkan pointer sentuh tersangkut (`inputSystem.reset()`) dan me-resize renderer tanpa mereset state permainan.
- Dokumentasi `prompts/v1.2.3_prompt.md`, `docs/RESPONSIVE_DESIGN.md`, dan test suite `tests/v123-orientation-responsive.test.mjs`.

### Changed
- Versi disinkronkan ke `1.2.3` pada `version.json`, `src/config/game.config.js`, `sw.js` (`space-impact-cache-v1.2.3`), `index.html`, `README.md`, dan `ROADMAP.md`.

## [1.2.2] - 2026-12-28 — Modern Unit Visual & Hangar Layout Enhancement

### Added
- **16/16 Modern Unit Visuals Complete**:
  - **2 Aset Nano Banana dipertahankan:** `Starfighter Mk.I` (`starfighter.png`) dan `Kang the Conqueror` (`kang-conqueror/sprite.png`).
  - **14 Aset Original Asset Pack terintegrasi:** seluruh 10 pesawat tambahan (`milano_vanguard` s.d. `multiverse_aegis`) dan 4 karakter (`thor`, `iron-man-mark-85`, `captain-marvel`, `god-emperor-doom`) menggantikan seluruh placeholder dengan sprite PNG RGBA transparan beresolusi tinggi (`252×180`–`260×178` px, 33–62 KB).
- **Hangar & Boss Rush Responsive 4-Column Redesign (`src/styles/main.css`, `src/ui/MenuController.js`)**: `.menu-card.is-wide` (`980px`), `.gmap-grid` 4 kolom desktop / 3 kolom tablet / 1–2 kolom smartphone, preview unit diperbesar (`112×72` px), dan opacity unit terkunci ditingkatkan (`0.72`).
- Cache PWA diperbarui ke `space-impact-cache-v1.2.2-r2` dan dokumentasi `prompts/v1.2.2_prompt.md` diperbarui.

## [1.2.1-p1] - 2026-12-28 — Boss Rush Pause & Mid-Battle Unit Switching

### Fixed
- **Menu Jeda Interaktif (`data-panel="pause"`) & Tukar Pesawat/Karakter (`data-panel="bossrush-swap"`)**: menekan tombol Jeda (`#btn-pause` / `P` / `Esc`) kini membuka menu Jeda interaktif dengan 5 opsi (*Lanjutkan Permainan*, *Tukar Pesawat/Karakter* khusus Modern Boss Rush, *Pengaturan*, *Bantuan*, *Akhiri Permainan*).
- **Mid-Battle Unit Swap (`src/systems/BossRushSystem.js`)**: pembatasan *safe swap window* dihapus; pemain dapat menukar ke unit yang sudah terbuka di sesi Boss Rush kapan saja saat Jeda (termasuk saat boss aktif) dengan mempertahankan posisi pemain, HP berbasis persentase, nyawa, bom, cooldown, buff, serta HP/fase boss.

## [1.2.1] - 2026-12-28 — Bug Fix & Boss Rush Enhancement

### Fixed
- **Bug `"undefined diamankan"` pada Mission Complete (`src/renderers/ModernRenderer.js`)**: fallback aman `level.location || level.name || 'Sektor'` dan `(level.location || level.subtitle || 'MULTIVERSE')` agar tidak pernah menampilkan `undefined` pada Boss Rush / Survival.

### Added
- **Boss Rush Independent Unlock System (`src/config/boss-rush.config.js`, `src/systems/BossRushSystem.js`)**: sesi Modern Boss Rush dimulai dengan `starfighter_default`, membuka unit secara progresif tiap kemenangan boss (Boss 1–13 satu per satu, Boss 14 membuka Kang + God Emperor Doom), terpisah penuh dari Campaign & Survival, dan direset tiap sesi baru.
- **Anti-Exploit Unit Swap & HP Percentage Conversion**: tukar unit hanya diizinkan pada *safe swap window* (transisi 5 detik antar-boss), mengonversi HP berdasarkan persentase (`40/100 → 60/150`), serta mempertahankan nyawa, bom, weapon, buff aktif, dan sisa cooldown Special Skill.
- **Riwayat Multi-Unit (`bossRushMeta`)**: mencatat `initialUnitId`, `finalUnitId`, `unitsUsed`, `swapCount`, dan `highestBossDefeated` di `StorageSystem.saveScoreEntry()`.
- Dokumentasi `prompts/v1.2.1_prompt.md`, `docs/BOSS_RUSH_UNLOCK_SYSTEM.md`, dan test suite `tests/v121-boss-rush-enhancement.test.mjs`.

### Changed
- Versi disinkronkan ke `1.2.1` pada `version.json`, `src/config/game.config.js`, `sw.js` (`space-impact-cache-v1.2.1`), `index.html`, `README.md`, dan `ROADMAP.md`.

## [1.2.0] - 2026-12-28 — Multiverse Collection Stable

### Added
- **Dokumentasi Rilis Final v1.2.0**: `docs/RELEASE_NOTES_v1.2.0.md`, `docs/FINAL_RELEASE_REPORT_v1.2.0.md`, `docs/UAT_CHECKLIST_v1.2.0.md`, dan `docs/BROWSER_COMPATIBILITY.md` (termasuk Rollback Plan `v1.2.0 → v1.1.3` dan tiga Release Gate terpisah).
- **Final Regression Suite (`tests/v120-multiverse-stable.test.mjs`)**: verifikasi penuh 23 level, 23 boss, 16 unit, 5 profil combat karakter, 15 ikon SVG, 103 aset PNG Modern, serta migrasi save v1.0.1/v1.1.0/v1.1.3.

### Changed
- Halaman **Tentang Game** diperbarui untuk `v1.2.0 Multiverse Collection Stable` (16 Playable Units, 23 Boss, 40 Pencapaian).
- Versi disinkronkan ke `1.2.0` pada `version.json`, `src/config/game.config.js`, `sw.js` (`space-impact-cache-v1.2.0`), `index.html`, `README.md`, dan `ROADMAP.md`.
- `STORAGE_SCHEMA_VERSION` tetap `4` dan `BALANCE_VERSION` tetap `1.1.3` (tidak diubah karena tidak ada perubahan schema maupun balancing).

## [1.1.3] - 2026-12-28

### Added
- **Unit Attribute System & Caps (`src/config/ships.config.js`, `src/entities/Player.js`)**: 5 atribut resmi (`maxHpMultiplier`, `movementSpeedMultiplier`, `damageMultiplier`, `fireRateMultiplier`, `defenseMultiplier`) dengan guardrail `ATTRIBUTE_CAPS` (`Speed ≤ 1.8×`, `Damage ≤ 2.5×`, `Fire Rate ≤ 2.0×`, `Defense ≤ 1.6×`), formula defense aman (`Math.max(1, Math.round(dmg / defMult))`), serta Classic Mode baseline protection (`1.0`).
- **Unit Tier System (6 Tier) & Specialization**: `Common`, `Rare`, `Epic`, `Legendary`, `Mythic`, `Divine` lengkap dengan ikon/simbol non-warna dan peran spesialisasi untuk seluruh 16 unit.
- **Hangar Unit Comparison (`⚖️ Bandingkan Unit`) & Next Unlock Reward**: perbandingan dua unit berdampingan beserta selisih atribut (`+/-%`) dan indikator hadiah berikutnya.
- **Balance Versioning (`balanceVersion: "1.1.3"` & `unitTier`)** pada `GameEngine.getRunSummary()` dan `StorageSystem.saveScoreEntry()`.
- Dokumentasi `docs/UNIT_BALANCING.md`, `docs/BALANCE_SIMULATION_REPORT.md`, dan test suite `tests/v113-balancing.test.mjs`.

### Changed
- Versi disinkronkan ke `1.1.3` pada `version.json`, `src/config/game.config.js`, `sw.js` (`space-impact-cache-v1.1.3`), `index.html`, dan `ROADMAP.md`.

## [1.1.2] - 2026-12-28

### Added
- **Character Combat Registry & System (`src/config/character-combat.config.js` & `src/systems/CharacterCombatSystem.js`)**:
  - **Thor:** `Lightning Blast`, `Chain Lightning` (CD 12d, maks 4 target tanpa pengulangan), `Bifrost Thunderstorm` (1 Mega Bomb), `Lightning Aura`.
  - **Iron Man Mark 85:** `Repulsor Blast`, `Micro Missile Barrage` (CD 10d, maks 6 homing missile), `Unibeam Overload` (1 Mega Bomb), `Nano Energy Shield`.
  - **Captain Marvel:** `Photon Blast`, `Binary Charge` (CD 18d, durasi 6d, +20% damage & +15% kecepatan), `Binary Explosion` (1 Mega Bomb), `Cosmic Aura`.
  - **Kang the Conqueror:** `Temporal Blast`, `Time Distortion` (CD 20d, durasi 5d, 60% kecepatan musuh & proyektil musuh tanpa mengubah global `dt`), `Temporal Collapse` (1 Mega Bomb), `Temporal Barrier`.
  - **God Emperor Doom:** `Cosmic Magic Blast`, `Reality Manipulation` (CD 22d, durasi 4d, tarik musuh reguler + damage berkala + tangkis proyektil tanpa memindahkan boss), `Reality Collapse` (1 Mega Bomb), `Divine Barrier`.
- **15 Ikon Ability SVG Lokal (`assets/modern/abilities/*.svg`)** (5 Skill + 5 Ultimate + 5 Shield).
- **Kontrol Skill Mobile & Keyboard (`KeyQ` / `#btn-skill`)** yang hanya tampil saat menggunakan karakter Modern, serta label tombol `ULT` pada Mega Bomb.
- **Haptic Events Baru (`HapticSystem.js`)**: `skillActivated`, `skillReady`, `ultimateActivated`, `abilityImpact`.
- **Hangar Ability Preview dinamis**, dokumentasi `docs/CHARACTER_COMBAT_DESIGN.md` & `docs/ABILITY_REGISTRY.md`, serta test suite `tests/v112-character-combat.test.mjs`.

### Changed
- Versi disinkronkan ke `1.1.2` pada `version.json`, `src/config/game.config.js`, `sw.js` (`space-impact-cache-v1.1.2`), `index.html`, dan `ROADMAP.md`.

## [1.1.1] - 2026-12-28

### Added
- **5 Playable Humanoid Characters (`src/config/ships.config.js`)**: `thor`, `iron-man-mark-85`, `captain-marvel`, `kang-conqueror`, dan `god-emperor-doom` (`type: 'character'`), menjadikan total **16 playable units** (11 pesawat + 5 karakter) pada Mode Modern.
- **Character Unlock & Retroactive Unlock (`src/systems/HangarSystem.js`)**: Thor (Lv 06), Iron Man Mark 85 (Lv 08), Captain Marvel (Lv 09), Kang (Lv 14), dan God Emperor Doom (hanya terbuka setelah Modern Campaign Complete + Escape Sequence), lintas difficulty dan idempotent.
- **Humanoid Rendering (`src/renderers/ModernRenderer.js`)**: animasi melayang (*floating hover*), aura energi per karakter, jubah beranimasi (*cape flutter*) untuk Thor & Doom, tanpa engine exhaust pesawat.
- **Hangar Tab Koleksi Karakter**, hadiah karakter di **Peta Galaksi**, serta tampilan tipe unit (`Pesawat` / `Karakter`) di **Riwayat Permainan**.
- **5 Sprite Karakter Lokal (`assets/modern/characters/<id>/sprite.png`)**: total 103 aset PNG Modern lokal.
- Dokumentasi `docs/PLAYABLE_CHARACTER_DESIGN.md`, `docs/CHARACTER_ASSETS.md`, dan test suite `tests/v111-characters.test.mjs`.

### Changed
- Versi disinkronkan ke `1.1.1` pada `version.json`, `src/config/game.config.js`, `sw.js` (`space-impact-cache-v1.1.1`), `index.html`, dan `ROADMAP.md`.

## [1.1.0] - 2026-12-28

### Added
- **Hangar Multiverse (`src/config/ships.config.js` & `src/systems/HangarSystem.js`)**: total **11 pesawat playable** (1 Starfighter Mk.I default + 10 pesawat tambahan dengan statistik, role, dan sprite unik).
- **10 Aset Sprite Pesawat Baru (`assets/modern/ships/*.png`)**: 10 sprite PNG transparan berformat modular (prosedural Pillow karena kuota Nano Banana sedang `HTTP 429 RESOURCE_EXHAUSTED`, siap diganti 1-to-1).
- **Campaign Unlock & Retroactive Unlock**: pesawat otomatis terbuka sesuai progres Modern Campaign (Lv 01–15), termasuk membuka pesawat secara retroaktif bagi pemain yang sudah menyelesaikan level di versi sebelumnya.
- **Integrasi Gameplay & Score History**: pesawat terpilih diterapkan langsung ke `Player` (HP, kecepatan, laju tembakan, damage, bom awal, bonus skor), dirender oleh `ModernRenderer`, dan tercatat namanya di Riwayat Permainan.
- **Test Suite `tests/v110-hangar.test.mjs`**.

### Changed
- `AssetManager` / `getAllModernAssetPaths()` kini memuat seluruh 98 aset PNG Modern lokal (11 pesawat, 30 boss, 12 power-up, 45 musuh).
- Versi disinkronkan ke `1.1.0` pada `version.json`, `src/config/game.config.js`, `sw.js` (`space-impact-cache-v1.1.0`), dan `index.html`.

## [1.0.1] - 2026-12-28

### Added
- **Game Over & Result Screen Enhancement**: input Nama Pemain / Alias (default nama terakhir), tombol **Simpan Skor**, konfirmasi jika keluar sebelum menyimpan, notifikasi status penyimpanan, tampilan mode/kesulitan/capaian/akurasi/combo/pencapaian baru, serta tombol cepat ke Skor Tertinggi dan Riwayat Permainan.
- **Riwayat Permainan (`data-panel="history"`)**: daftar riwayat sesi lengkap (termasuk skor di luar Top 10) dengan pencarian nama, filter Mode/Kesulitan/Tanggal, pengurutan (Terbaru / Skor Tertinggi), pagination (10/halaman), dan hapus riwayat dengan konfirmasi tanpa menghapus Campaign/Achievement/High Score.
- **StorageSystem Schema v4**: `scoreHistory` (maks 200 entri dengan penanganan quota aman), `runId` unik anti-duplikasi, `selectedUnitId`, serta pemisahan `recordGameplayStats()` dan `saveScoreEntry()` agar statistik tidak terhitung dua kali.
- **Bugfix `restartGame()`**: memperbaiki fallback ke `Vanguard Core` saat menekan *Ulangi / Main Lagi* di Campaign.
- **Test Suite `tests/v101-score-history.test.mjs`**.

### Changed
- `ROADMAP.md` diperbarui dengan milestone `v1.0.1` (Selesai) dan `v1.1.0`–`v1.2.0` (`PLANNED`).
- Versi disinkronkan ke `1.0.1` pada `version.json`, `src/config/game.config.js`, `sw.js` (`space-impact-cache-v1.0.1`), dan `index.html`.

## [1.0.0] - 2026-12-28

### Added
- **PWA Icon Suite (12 ukuran)**: `assets/icons/icon-16.png` hingga `icon-512.png` dengan maskable safe zone, terhubung ke `manifest.webmanifest` (`id: "./"`), favicon, dan `apple-touch-icon`.
- **Halaman Tentang Game Final**: informasi versi `v1.0.0 (Stable)`, Kebijakan Privasi (100% lokal), pernyataan non-afiliasi, serta tombol `🚪 Keluar Aplikasi`.
- **Release Testing (`tests/v100-release.test.mjs`)**: verifikasi konsistensi versi `1.0.0`, validasi manifest & ikon, serta uji rollback `StorageSystem.importJSON()`.
- **Dokumentasi Rilis Final**: `docs/RELEASE_NOTES_v1.0.0.md`, `docs/PRIVACY.md`, `docs/UAT_CHECKLIST.md`, dan `docs/MAINTENANCE_GUIDE.md`.

### Changed
- **Hardening Save Data (`src/systems/StorageSystem.js`)**: `importJSON()` kini memvalidasi ukuran payload, struktur objek, serta melakukan rollback otomatis jika data korup/tidak valid.
- **Hardening UI (`src/ui/MenuController.js`)**: sanitasi `escapeHtml()` pada input nama pemain dan nama file ekspor bertanggal (`space-impact-backup-YYYY-MM-DD.json`).
- **Version Sync**: `version.json` (`1.0.0`, `status: "stable"`), `src/config/game.config.js` (`1.0.0`), dan `sw.js` (`space-impact-cache-v1.0.0`).

### Known Issues
- Pengujian perangkat fisik (Android, iOS, Desktop PWA) berstatus `PENDING USER VERIFICATION` (lihat `docs/UAT_CHECKLIST.md`).
- Kesiapan distribusi publik terkait nama karakter/lokasi referensi non-canon memerlukan review IP berdasarkan `docs/ASSET_LICENSES.md`.

## [0.9.5] - 2026-12-28

### Added
- **Modern Survival (`Multiverse Survivor`)**: gelombang tak terbatas lintas 15 lokasi Modern (Planetary → Galactic → Cosmic → Universal → Multiverse → Infinite), boss berkala tiap 5 gelombang (tanpa Battleworld Escape Sequence).
- **Modern Boss Rush (`Multiverse Conqueror`)**: pertarungan 15 boss Modern berurutan (`1/15`–`15/15` hingga 5-fase God Emperor Doom) dengan pemulihan HP antarboss sesuai kesulitan (`30%` Mudah, `20%` Normal, `10%` Sulit).
- **Achievement System (`src/config/achievements.config.js` & `src/systems/AchievementSystem.js`)**: 40 pencapaian dalam 5 kategori & 5 tier (`Bronze`, `Silver`, `Gold`, `Platinum`, `Legendary`), idempotent, retroactive unlock, serta meta-achievement `Space Impact Legend`.
- **Halaman Pencapaian** (filter kategori & persentase), **Profil Pemain & Hall of Fame** lokal, dan **Ensiklopedia 23 Boss** (8 Classic + 15 Modern).
- Dokumentasi `docs/RC_TEST_REPORT.md`, `docs/KNOWN_ISSUES.md`, dan suite pengujian `tests/v095-rc.test.mjs`.

### Changed
- Seluruh 18 kombinasi `(Classic | Modern) × (Campaign | Survival | Boss Rush) × (Mudah | Normal | Sulit)` kini aktif dan dapat dimainkan.
- `sw.js` diperbarui ke `space-impact-cache-v0.9.5` dan `version.json` ke `0.9.5` (`status: "release-candidate"`).

### Known Issues
- Lihat `docs/KNOWN_ISSUES.md`.

## [0.9.0] - 2026-12-28

### Added
- **Chapter IV — Ancaman Universal (`src/levels/modern/chapter4.levels.js`)**: Level 10 Celestial Realm (`Arishem the Judge`, 4 fase, 160–210s), Level 11 Titan (`Thanos`, 4 fase, 170–225s), Level 12 Dark Dimension (`Dormammu`, 4 fase, 180–240s).
- **Chapter V — Ancaman Multiverse (`src/levels/modern/chapter5.levels.js`)**: Level 13 Shattered Universe (`Infinity Ultron`, 4 fase, 180–240s), Level 14 TVA & Citadel (`Kang the Conqueror`, 4 fase, 200–270s), Level 15 Battleworld (`God Emperor Doom`, **5 fase**, 225–300s).
- **Battleworld Escape Sequence & Snapshot Retry**: pelarian berbatas waktu (`25s`/`35s`/`45s`) setelah Doom dikalahkan, dengan `retryEscape()` yang mengembalikan snapshot tanpa mengulang pertarungan Doom.
- **Cinematic Ending**: sekuens penutup berbahasa Indonesia (dapat dilewati) + tema musik `ending` & `escape` + 6 tema musik Chapter IV–V.
- **Interactive Galaxy Map (`Peta Galaksi`)**: peta pemilihan seluruh 5 Chapter & 15 Lokasi Modern terhubung ke `StorageSystem` per tingkat kesulitan.
- 12 PNG boss baru + 18 PNG musuh tematik baru (total **88 file PNG Modern lokal**).
- Dokumentasi `docs/GALAXY_MAP.md`, `docs/FINAL_BOSS_DESIGN.md`, `docs/CINEMATIC_ENDING.md`, serta suite pengujian `tests/modern-ch4-ch5.test.mjs`.

### Changed
- `StorageSystem.js` otomatis membuka Level 10 bagi pemain `v0.8.1` yang sudah menyelesaikan Level 09.
- `sw.js` diperbarui ke `space-impact-cache-v0.9.0`.

### Known Issues
- 6 boss Chapter IV–V dan 18 musuh baru menggunakan ilustrasi PNG prosedural lokal karena kuota Nano Banana sedang `HTTP 429 (RESOURCE_EXHAUSTED)`.
- Pengujian visual & perangkat fisik tercatat sebagai *pending manual verification*.

## [0.8.1] - 2026-12-28

### Added
- 27 sprite PNG musuh tematik Modern (`assets/modern/enemies/<theme>/{scout,striker,heavy}.png`) untuk seluruh 9 lokasi Modern (Jotunheim s.d. Knowhere), terintegrasi melalui `AssetManager` dan `ModernRenderer._drawModernEnemy()`.
- **Virtual Joystick** (analog, dead zone, radius, sensitivitas) dan **Touch Drag** (geser relatif tanpa teleportasi) melengkapi **D-Pad** pada `InputSystem.js`.
- **Edge-Triggered Mega Bomb** (`consumeSpecialPress()`), badge jumlah amunisi langsung (`×1`, `×0`) dan auto-disable visual pada tombol `BOM`.
- **Kustomisasi Kontrol Mobile** di menu Pengaturan: Metode Kontrol (`D-Pad`/`Virtual Joystick`/`Touch Drag`), Tukar Posisi Kiri-Kanan (`left-handed`), Sensitivitas (`0.5–2.0`), Ukuran Tombol (`Kecil`/`Normal`/`Besar`), Opasitas (`30–100%`), serta `Reset Pengaturan Kontrol` tanpa menghapus skor/progres.
- Dokumentasi `docs/ENEMY_DESIGN.md`, `docs/MOBILE_CONTROLS.md`, dan suite pengujian `tests/v081-enhancements.test.mjs`.

### Fixed
- `Auto-Fire` kini otomatis berhenti saat `LEVEL_INTRO`, `BOSS_WARNING`, `WARP_JUMP`, dan `LEVEL_COMPLETE`.
- Menahan tombol `BOM` atau `X` tidak lagi menghabiskan seluruh amunisi bom sekaligus.

### Known Issues
- 27 sprite musuh Modern dan sprite Galactus menggunakan ilustrasi PNG prosedural lokal karena kuota Nano Banana sedang `HTTP 429 (RESOURCE_EXHAUSTED)`.
- Pengujian visual pada emulator 8 viewport dan perangkat smartphone fisik tercatat sebagai *pending manual verification*.

## [0.8.0] - 2026-12-28

### Added
- **Chapter II — Ancaman Galaksi (`src/levels/modern/chapter2.levels.js`)**: Level 04 Xandar (`Ronan the Accuser`, 110–150s), Level 05 Asgard (`Hela`, 120–165s), Level 06 Muspelheim (`Surtur`, 135–180s).
- **Chapter III — Ancaman Kosmik (`src/levels/modern/chapter3.levels.js`)**: Level 07 Ego's Planet (`Ego`, 135–180s), Level 08 Shadow Realm (`Gorr the God Butcher`, 145–195s, atmosfer monokrom kontras tinggi), Level 09 Knowhere (`Galactus`, 160–210s, **4 fase**, latar Kepala Celestial).
- **Aset Boss & Power-Up**: 5 boss baru dihasilkan langsung via Nano Banana (`ronan`, `hela`, `surtur`, `ego`, `gorr`), 12 ikon PNG lokal Modern Power-Ups (`assets/modern/powerups/*.png`), serta fallback PNG lokal untuk `galactus` (karena kuota Nano Banana HTTP 429 habis).
- **Warp Jump Transition**: animasi star-streak antarlokasi Modern (`WARP_JUMP`, dapat dilewati, tidak dihitung travel duration).
- **Haptic Feedback System (`src/systems/HapticSystem.js`)**: Vibration API dengan 13 pola getaran, intensitas (`Rendah`/`Normal`/`Tinggi`), cooldown & prioritas, tombol `Uji Getaran`, dan stop otomatis saat pause/background.
- **Active Power-Up HUD, Pickup Notification & Power-Up Guide**: indikator countdown buff dengan warna peringatan ≤5 dtk, notifikasi nilai HP aktual (`+10 HP` / `HP SUDAH PENUH`), dan panduan Power-Up dinamis di menu `Cara Bermain`.
- **6 Tema Audio Modern Baru** (`xandar`, `asgard`, `muspelheim`, `ego`, `shadow_realm`, `knowhere`) + SFX `playHeal`, `playShieldUp`, `playShieldBroken`, `playBuffExpiring`.
- Dokumentasi `docs/POWER_UP_DESIGN.md`, `docs/HAPTIC_FEEDBACK.md`, serta suite pengujian `tests/modern-ch2-ch3.test.mjs` dan `tests/haptic-powerups.test.mjs`.

### Changed
- `StorageSystem.js` otomatis membuka Level 04 bagi pemain `v0.7.2` yang sudah menyelesaikan Level 03 tanpa menghapus data lama.
- `sw.js` diperbarui ke `space-impact-cache-v0.8.0` mencakup seluruh 31 aset PNG Modern dan modul baru.

### Known Issues
- Sprite & portrait **Galactus** saat ini menggunakan fallback PNG lokal terstruktur karena kuota model Nano Banana mencapai batas `HTTP 429 (RESOURCE_EXHAUSTED)` setelah 12+ generasi gambar; dapat diganti dengan hasil Nano Banana setelah kuota reset (~4 jam 45 menit).
- Pengujian visual screenshot interaktif dan getaran fisik pada smartphone belum dilakukan secara langsung.

## [0.7.2] - 2026-12-28

### Added
- 7 aset karakter & pesawat Modern berkualitas tinggi dihasilkan langsung dengan native AI Image Generation (**Nano Banana**), diproses menjadi PNG transparan teroptimasi:
  - `assets/modern/bosses/laufey/sprite.png` & `portrait.png`
  - `assets/modern/bosses/grandmaster/sprite.png` & `portrait.png`
  - `assets/modern/bosses/high-evolutionary/sprite.png` & `portrait.png`
  - `assets/modern/ships/starfighter.png`
- `src/config/assets.config.js` (manifest aset lokal), `src/systems/AssetManager.js` (preloading lokal tanpa loading per frame), dan `src/systems/CharacterAnimator.js` (reusable animation state machine: `entrance`, `idle`, `attack`, `damage`, `phase_transition`, `defeat`).
- Portrait karakter boss pada layar `BOSS_WARNING` countdown (`LAUFEY — RAJA FROST GIANT`, `GRANDMASTER — PENGUASA ARENA SAKAAR`, `HIGH EVOLUTIONARY — SANG MANIPULATOR EVOLUSI`).
- Dokumentasi pipeline produksi aset AI: `docs/ASSET_GENERATION.md`.
- Suite pengujian `tests/modern-assets.test.mjs`.

### Changed
- `ModernRenderer.js` merender sprite asli Nano Banana untuk 3 boss Chapter I dan pesawat Modern Starfighter dengan animasi berlapis, aura fase, dan damage flash sambil mempertahankan hitbox yang adil.
- `sw.js` diperbarui ke `space-impact-cache-v0.7.2` dengan precache seluruh 7 aset PNG Modern serta modul baru.

### Fixed
- Mengganti representasi geometris sementara pada 3 boss Chapter I dan pesawat Modern menjadi sprite karakter ilustrasi 2D semi-realistis.

### Known Issues
- Screenshot gameplay interaktif langsung dari browser belum diambil secara otomatis pada sesi ini; verifikasi visual langsung di browser desktop & perangkat mobile sangat disarankan.

## [0.7.1] - 2026-12-28

### Added
- **Hybrid Boss Spawn Mechanism**: `elapsedTravelTime >= maxTravelDuration || (elapsedTravelTime >= minTravelDuration && levelKills >= killTarget)` pada 8 level Classic (`45–120s`) dan 3 level Modern (`90–150s`), sehingga pemain pasif tanpa kill tetap bertemu boss.
- **Boss Encounter State Machine (`ENCOUNTER_STATES`)** pada `LevelSystem.js`: `LEVEL_INTRO` → `TRAVEL` → `BOSS_APPROACH` → `BOSS_WARNING` → `BOSS_ENTERING` → `BOSS_FIGHT` → `BOSS_DEFEATED` → `LEVEL_COMPLETE`.
- **Travel Progress Bar** monotonik & anti-NaN pada Classic HUD dan Modern HUD (menampilkan level, durasi, `%`, dan status `BOSS MENDEKAT!` saat ≥80%).
- **Boss Warning & Countdown 3-2-1** visual + pembersihan musuh/proyektil musuh + perlindungan sementara pemain di Classic & Modern Mode.
- **Boss Health Bar Lengkap**: menampilkan Nama Boss, HP Bar, `HP XX%`, dan `FASE X/Y` + notifikasi transisi fase tunggal (`FASE 2/3 — BOSS SEMAKIN KUAT!`).
- **Boss Battle Music**: tema `classic_boss` (chiptune cepat) dan `modern_boss` (synthwave intens) serta SFX `playPhaseTransition()` di `AudioSystem.js`.
- Suite pengujian `tests/boss-encounter.test.mjs` (6 skenario).

### Fixed
- Memperbaiki dead code `warningTimer` di `LevelSystem.js` sehingga visual peringatan boss di `ModernRenderer` dan `ClassicRenderer` aktif sesuai countdown.
- Mencegah boss menerima damage sebelum selesai memasuki arena (`!boss.entered`).

### Known Issues
- Verifikasi visual & audio langsung di browser desktop serta perangkat mobile fisik tercatat sebagai *pending manual verification*.

## [0.7.0] - 2026-12-28

### Added
- `src/renderers/ModernRenderer.js`: Renderer penuh warna berbasis Canvas 2D dengan pesawat modern original (oranye/biru/metalik, sayap aerodinamis, thruster plasma ganda, banking, muzzle flash, shield dome), 6-layer parallax background unik per level, particle pool & shockwave dengan batas kualitas grafis (`low`/`medium`/`high`), screen shake opsional, 3 desain boss unik, Modern HUD, Cinematic Level Intro (dapat dilewati), Boss Warning, dan layar penyelesaian Chapter I.
- `src/levels/modern/chapter1.levels.js`: Chapter I — Ancaman Planet terdiri dari 3 level (`Jotunheim`, `Sakaar`, `Counter-Earth`) dengan environmental hazards (`frost_wave`, `scrap_portal`, `gravity_well`) dan 3 boss 3-fase (`Frost Sovereign`, `Gladiator Mech`, `Apex Geneticist`).
- Musik sintetis Web Audio API per tema Modern (`jotunheim`, `sakaar`, `counter_earth`) tanpa BGM ganda, tetap mempertahankan `AudioSystem.unlock()`.
- Pengaturan `Kualitas Grafis Modern` (`Rendah`, `Sedang`, `Tinggi`), filter Mode Visual pada `Skor Tertinggi`, serta tombol `Periksa Pembaruan` di Pengaturan (menggunakan `version.json` `cache: 'no-store'` + deteksi offline).
- Suite pengujian `tests/modern-chapter1.test.mjs`.

### Changed
- Mode Modern (Petualangan Chapter I) diaktifkan di Menu Utama; Survival & Boss Rush Modern tetap nonaktif (Dalam Pengembangan).
- `LevelSystem.js`, `GameEngine.js`, `Boss.js`, `StorageSystem.js`, dan `main.js` mendukung progres & skor Mode Modern terpisah dari Mode Klasik.
- `sw.js` diperbarui ke `space-impact-cache-v0.7.0` dengan precache `ModernRenderer.js` dan `chapter1.levels.js`.

### Fixed
- Tidak ada regresi pada pengujian Mode Klasik (`v0.1.0`–`v0.6.0`).

### Known Issues
- Chapter II–V (Level 4–15), Modern Survival, Modern Boss Rush, dan Galaxy Map belum diimplementasikan (dijadwalkan di `v0.8.0`–`v0.9.0`).
- Verifikasi visual parallax, partikel, dan audio Modern di browser desktop & perangkat mobile fisik perlu diuji manual.

## [0.6.0] - 2026-12-28

### Added
- **Classic Survival Mode (Bertahan Hidup)**: gelombang musuh tanpa batas dengan eskalasi bertahap, boss klasik berkala tiap 3 gelombang, HUD gelombang/durasi/skor tertinggi, serta batas maksimum entity/proyektil (`maxActiveEnemies: 16`, `maxActiveProjectiles: 48`) untuk stabilitas performa.
- **Classic Boss Rush Mode (Tantangan Boss)**: pertarungan berurutan 8 boss klasik (`1/8`–`8/8`) dengan balancing HP 90%, pemulihan terbatas `+30 HP` + power-up antarboss (tanpa mengisi ulang nyawa), HUD urutan boss & waktu, serta pencatatan rekor tercepat.
- **High Score 9 Kategori Top 10** (`StorageSystem.js` `schemaVersion: 3`): `(Petualangan | Bertahan Hidup | Tantangan Boss) × (Mudah | Normal | Sulit)` dengan migrasi aman dari schema v1/v2 dan notifikasi Rekor Baru.
- **Statistik Mode Klasik Lengkap**: total permainan, durasi, skor kumulatif, skor tertinggi, musuh/boss dikalahkan, akurasi tembakan, power-up, menang/kalah, level tertinggi, gelombang Survival tertinggi, dan rekor Boss Rush tercepat (dengan proteksi anti pencatatan ganda).
- **Layar Hasil Game Over & Victory** dengan ringkasan statistik, badge Rekor Baru, tombol `Main Lagi`, dan `Kembali ke Menu`.
- **Polishing Visual, Audio & Kontrol**: toggle `Efek Grid LCD`, efek suara 8-bit tambahan (`hit`, `extraLife`, `levelClear`, `newRecord`), kontrol SFX/Musik terpisah + slider volume + auto-suspend saat tab background, serta opsi `Tembak Otomatis (Auto-Fire)`.
- Suite pengujian `tests/classic-complete.test.mjs`.

### Changed
- Mode Modern ditandai secara jelas sebagai `Modern (Dalam Pengembangan)` (disabled) pada menu pemilihan mode.
- `sw.js` diperbarui ke `space-impact-cache-v0.6.0`.

### Fixed
- Tidak ada regresi pada pengujian `v0.1.0`–`v0.5.0`.

### Known Issues
- Mode Modern (Modern Renderer & 15 level Modern Campaign) belum diimplementasikan (dimulai pada `v0.7.0`).
- Verifikasi interaktif browser desktop & perangkat mobile fisik (portrait/landscape, multitouch, offline PWA) tetap tercatat untuk pengujian manual.

## [0.5.0] - 2026-12-28

### Added
- Lima file dokumentasi proyek lengkap: `docs/GAME_DESIGN.md`, `docs/LEVEL_DESIGN.md`, `docs/BOSS_DESIGN.md`, `docs/UI_UX.md`, dan `docs/DEPLOYMENT.md`.
- `src/levels/classic/classic.levels.js`: 8 level Classic Campaign (`Level 01`–`Level 07`, `Level Final`) dengan 8 variasi background retro, variasi pola gerak musuh, eskalasi kesulitan, dan 8 boss klasik unik (`Dreadnought Mk-I`, `Twin Claw`, `Iron Jelly`, `Sentry Turret`, `Viper Wyrm`, `Pulsar Core`, `Siege Carrier`, `Omega Hive`).
- `src/systems/LevelSystem.js`: manajemen Level Introduction, target gelombang musuh, kemunculan boss level, transisi `Misi Selesai` antarlevel, dan `Ending Klasik` (`GAME_STATES.VICTORY`).
- 8 siluet pixel boss monokrom unik, 8 background retro, serta overlay Level Intro, Misi Selesai, dan Ending Klasik pada `ClassicRenderer.js`.
- Pilihan level terbuka (level unlocking & replay) pada menu Setup Permainan (`MenuController.js`, `index.html`).
- Suite pengujian `tests/classic-campaign.test.mjs`.

### Changed
- `StorageSystem.js` ditingkatkan ke `schemaVersion: 2` dengan penyimpanan progres campaign per tingkat kesulitan (`byDifficulty`) serta migrasi aman tanpa menghapus skor atau pengaturan lama.
- `Enemy.js` mendukung pola gerak `straight`, `sine`, `zigzag`, dan `swoop`.
- `Boss.js` mendukung `spriteId`, pola gerak `vertical`, `figure8`, `hover_fast`, `charge`, dan pola tembakan `burst`, `wave`, `aimed`, `spread3`, `spread5`.
- `sw.js` diperbarui ke `space-impact-cache-v0.5.0` dengan precache `LevelSystem.js` dan `classic.levels.js`.

### Fixed
- Tidak ada regresi pada pengujian `v0.1.0`–`v0.4.0`.

### Known Issues
- Mode Survival Klasik dan Boss Rush Klasik belum diimplementasikan (dijadwalkan di `v0.6.0`).
- Pengujian interaktif langsung di browser desktop & perangkat mobile fisik (playthrough visual 8 level, 3 tema LCD, multitouch, dan offline PWA) perlu diverifikasi manual.

## [0.4.0] - 2026-12-28

### Added
- `src/renderers/ClassicRenderer.js` menghadirkan tampilan nostalgia Nokia 3310 monokrom dengan 3 tema LCD (`LCD Hijau`, `Hitam Putih`, `LCD Biru`), grid piksel tajam (`imageSmoothingEnabled = false`), sprite pixel art original (pemain, 3 tipe musuh, boss, power-up, ikon nyawa), animasi ledakan pixel, dan HUD bergaya Nokia.
- `src/systems/AudioSystem.js` berbasis Web Audio API (single `AudioContext`, tanpa file audio eksternal) dengan efek suara 8-bit untuk tembakan, ledakan, power-up, damage, Mega Bomb, peringatan boss, dan game over.
- Suite pengujian `tests/classic.test.mjs`.

### Changed
- `GameEngine.js` mendukung `setRenderer()` dan memancarkan event `player:shoot`.
- `src/main.js` mengintegrasikan `ClassicRenderer`, `AudioSystem`, serta perpindahan tema LCD & pengaturan audio secara langsung.
- `sw.js` diperbarui ke `space-impact-cache-v0.4.0` dengan precache modul baru.

### Fixed
- Tidak ada regresi pada pengujian `v0.1.0`–`v0.3.0`.

### Known Issues
- 8 level & 8 boss Classic Campaign belum diimplementasikan (dijadwalkan di `v0.5.0`).
- Verifikasi visual LCD dan pemutaran suara Web Audio API di browser fisik perlu diuji manual.

## [0.3.0] - 2026-12-28

### Added
- `src/config/difficulty.config.js` dengan 3 tingkat kesulitan (`Mudah`, `Normal`, `Sulit`) yang memengaruhi nyawa awal, kecepatan & HP musuh, peluang power-up, dan pengali skor.
- `src/systems/StorageSystem.js` berbasis `localStorage` dengan `schemaVersion`, mekanisme migrasi data, penanganan JSON rusak, penyimpanan skor tertinggi per `(mode, jenis, kesulitan)`, statistik, pengaturan, reset progres dengan konfirmasi, serta ekspor/impor JSON.
- Menu Utama lengkap berbahasa Indonesia (`src/ui/MenuController.js` + overlay pada `index.html`): Mulai Permainan (pilih mode, jenis, kesulitan), Lanjutkan Permainan, Skor Tertinggi, Pencapaian, Statistik, Pengaturan, Cara Bermain (termasuk panduan instalasi PWA iOS), dan Tentang Game.
- Fondasi PWA: `manifest.webmanifest` (relative path `./`), ikon lokal original (`assets/icons/icon-192.png`, `assets/icons/icon-512.png`), `sw.js` dengan cache prefix khusus `space-impact-cache-v0.3.0`, pembersihan cache lama yang aman, serta banner notifikasi pembaruan yang tidak mengganggu pertempuran.
- Dokumentasi lisensi aset `docs/ASSET_LICENSES.md` dan suite pengujian `tests/storage.test.mjs`.

### Changed
- `GameEngine`, `ScoreSystem`, `CombatSystem`, `main.js`, `index.html`, dan `main.css` diintegrasikan dengan tingkat kesulitan, penyimpanan otomatis saat Game Over, menu utama, serta registrasi Service Worker.

### Fixed
- Tidak ada regresi pada pengujian `v0.1.0` dan `v0.2.0`.

### Known Issues
- Classic Renderer, tema LCD visual, sprite retro, dan audio 8-bit belum diimplementasikan (dijadwalkan di `v0.4.0`).
- Verifikasi instalasi PWA & mode offline penuh di browser fisik/HTTPS perlu diuji manual.

## [0.2.0] - 2026-12-28

### Added
- Konfigurasi data-driven pertempuran: `src/config/weapons.config.js`, `src/config/enemies.config.js`, `src/config/bosses.config.js`.
- Sistem Nyawa (Lives), Kesehatan (HP), damage, invulnerability frames, Energy Shield, dan respawn pada `Player`.
- Senjata lengkap: Blaster, Double Shot, Triple Shot, Plasma Cannon, Homing Missile, Laser Beam (piercing), dan senjata khusus Mega Bomb (tombol `X` / tombol sentuh `BOM`).
- Sistem Power-Up (`PowerUp.js`): upgrade senjata, Mega Bomb, Energy Shield, Pemulihan HP, Nyawa Tambahan, Rapid Fire, Speed Boost, dan Pengali Skor 2×.
- Variasi musuh dasar (`Scout`, `Striker`, `Heavy Cruiser`) dengan HP, damage, skor, dan proyektil musuh.
- Boss Engine dasar (`Boss.js`) dengan multi-phase berdasarkan rasio HP, pola tembakan bertingkat (`single`, `spread3`, `spread5`), dan Boss Health Bar.
- `ScoreSystem` (skor, combo, decay timer, pengali skor) dan `CombatSystem`.
- HUD pertempuran di canvas (Nyawa, HP bar, Bom, Skor, Combo, Senjata Aktif, Boss HP bar) dan efek visual Mega Bomb flash / aura perisai / kedipan i-frames.
- Suite pengujian baru `tests/combat.test.mjs` (6 skenario).

### Changed
- `GameEngine`, `EntityManager`, `CollisionSystem`, `InputSystem`, `BaseRenderer`, dan halaman pratinjau `index.html` diperbarui untuk mendukung mekanisme tempur `v0.2.0`.
- `tests/engine.test.mjs` disesuaikan pada skenario tabrakan fatal agar mencerminkan sistem Nyawa & HP `v0.2.0`.

### Fixed
- Tidak ada bug kritis yang ditemukan pada regresi `v0.1.0`.

### Known Issues
- Menu utama final, penyimpanan lokal (LocalStorage/IndexedDB), pengaturan, dan PWA belum tersedia (dijadwalkan di `v0.3.0`).
- Audio 8-bit/Web Audio API dan Classic/Modern Renderer khusus belum tersedia (dijadwalkan di `v0.4.0` dan `v0.7.0`).

## [0.1.0] - 2026-12-28

### Added
- Inisialisasi struktur proyek `space-impact/` beserta dokumentasi utama (`README.md`, `AGENTS.md`, `ROADMAP.md`, `TODO.md`, `version.json`, `docs/ARCHITECTURE.md`, `docs/TESTING.md`).
- Core game engine modular (`GameEngine`, `GameLoop`, `GameState`, `EventBus`, `EntityManager`) dengan proteksi double loop, delta time clamping, dan auto-pause saat tab tidak aktif.
- Entitas `Player` dengan pergerakan 8 arah ternormalisasi, batas area permainan, dan senjata Blaster standar dengan fire cooldown berbasis waktu (`Projectile`).
- Entitas `Enemy` dasar dengan spawner otomatis, pergerakan kanan-ke-kiri, dan pembersihan otomatis saat keluar viewport.
- `CollisionSystem` AABB untuk deteksi tabrakan proyektil vs musuh dan pemain vs musuh.
- `InputSystem` mendukung keyboard (Arrow, WASD, Space, P/Escape) dan kontrol sentuh mobile (virtual D-pad & tombol tembak) dengan multitouch serta reset input saat window kehilangan fokus.
- `BaseRenderer` dengan logical resolution `960 × 540`, scaling proporsional, dan scrolling starfield.
- Halaman preview pengembangan berbahasa Indonesia dengan layout responsif (desktop, mobile portrait, mobile landscape).
- Suite pengujian otomatis `tests/engine.test.mjs`.

### Changed
- Tidak ada (rilis awal).

### Fixed
- Tidak ada (rilis awal).

### Known Issues
- Sistem nyawa, HP, damage, combo, power-up, dan boss belum tersedia (dijadwalkan di `v0.2.0`).
- Audio, penyimpanan lokal, menu utama final, dan PWA belum tersedia (dijadwalkan di `v0.3.0`–`v0.4.0`).

---

## [1.2.5] - 2026-12-29

### Added
- **Universal PWA Install Button (`src/systems/PwaInstallSystem.js`):** Tombol **📲 Instal Aplikasi** di Menu Utama yang memakai `beforeinstallprompt` native di Android/Desktop, modal panduan visual interaktif 4 langkah + ilustrasi SVG di iPhone/iPad, serta auto-hide saat berjalan dalam mode standalone PWA.
- **Anti-Accidental Zoom System (`src/systems/TouchGestureGuard.js`):** Mencegah pinch-to-zoom, double-tap zoom, scroll/overscroll, seleksi teks, drag gambar, dan context menu pada area gameplay, sambil tetap menjaga scroll vertikal modal & input mobile `16px` anti-auto-zoom Safari.
- **Floating Analog Joystick (`src/systems/InputSystem.js`):** Kontrol analog 360° yang muncul di lokasi awal sentuhan dengan normalisasi diagonal (`<= 1.0`), deadzone yang dapat diatur (`5%–25%`), ukuran 100/120/140px, opasitas, tombol **👁 Preview Kontrol**, dan multitouch terpisah dari tombol aksi.
- **Automated Tests:** `tests/v125-pwa-installation.test.mjs`, `tests/v125-touch-gestures.test.mjs`, `tests/v125-floating-joystick.test.mjs` (**29/29 test suites lulus**).
- **Dokumentasi & Versioning:** `prompts/v1.2.5_prompt.md`, `docs/PWA_INSTALLATION.md`, sinkronisasi `v1.2.5` pada `version.json`, `src/config/game.config.js`, `sw.js` (`space-impact-cache-v1.2.5`), `README.md`, `ROADMAP.md`, dan `TODO.md`.
