# TODO — Ular Tangga Nusantara v1.0.0

## Tahap 1 — Foundation
- [x] Struktur proyek `ular-tangga/`
- [x] Dokumen `VERSION`, `package.json`, `AGENTS.md`, `TODO.md`, `CHANGELOG.md`
- [x] Konfigurasi `js/config.js` & utilitas (`random.js`, `helpers.js`, `validators.js`)
- [x] Data statis (`data/characters.json`, `data/themes.json`, `data/boards.json`, `data/powerups.json`, `data/achievements.json`)
- [x] State Machine (`js/core/state-machine.js`)
- [x] Board Generator (`js/core/board-generator.js`) - Papan tetap & acak ber-seed (36, 64, 100, 144)
- [x] Dice System (`js/core/dice.js`) - RNG adil 1–6
- [x] Game Rules & Engine (`js/core/game-rules.js`, `js/core/game-engine.js`, `js/core/game-state.js`)

## Tahap 2 — Core Gameplay
- [x] Player & Bot AI (`js/core/player.js`, `js/core/bot.js`)
- [x] Power Up Engine (`js/core/powerups.js`) - 7 kemampuan
- [x] Tournament Engine (`js/core/tournament.js`) - 3/5/7/10 ronde + tie-breaker

## Tahap 3 — Storage, Audio & Services
- [x] IndexedDB (`ular-tangga-nusantara-db`) (`js/storage/database.js`)
- [x] Autosave, Resume, Settings, Statistics, Backup/Restore (`save-manager.js`, `settings.js`, `statistics.js`, `backup.js`)
- [x] Web Audio API Synthesizer (`js/services/audio-manager.js`)
- [x] Achievement Manager (`js/services/achievement-manager.js`) - 20 pencapaian
- [x] Notification Manager (`js/services/notification-manager.js`)
- [x] PWA Manager (`js/services/pwa-manager.js`)

## Tahap 4 — Rendering & UI/UX
- [x] Ikon PWA lokal (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`)
- [x] Board Renderer SVG 1:1 + Ular + Tangga + Token 12 Karakter (`js/rendering/board-renderer.js`)
- [x] Dice 3D CSS Renderer & Confetti Animation Manager
- [x] CSS Modular & Responsive Mobile-First (`css/`)
- [x] Semua Layar UI (`js/screens/`) & Hash Router (`js/router.js`)

## Tahap 5 — PWA & Offline First
- [x] `manifest.webmanifest` dengan isolasi `./`
- [x] `service-worker.js` dengan scope `./` dan prefix cache `ular-tangga-nusantara-`
- [x] `offline.html` fallback

## Tahap 6 — Multiplayer Antarperangkat
- [x] WebRTC DataChannel + Manual Signaling (SDP/ICE) (`js/multiplayer/`)
- [x] Host-authoritative synchronization, reconnect/disconnect handling
- [x] Lobby screen dengan salin-tempel kode koneksi

## Tahap 7 — Quality Assurance & Deployment
- [x] Unit & integration tests (`tests/*.test.js`)
- [x] Verifikasi server lokal & ukuran total aplikasi
- [x] Dokumentasi final `README.md` (termasuk panduan GitHub Pages)
