# Master Development Roadmap — Ular Tangga Nusantara

Dokumen ini menyimpan rencana pengembangan kumulatif **Ular Tangga Nusantara** dari `v1.0.0` hingga `v2.0.0 Stable Release`.

## v1.0.0 — Foundation Release
- **Status Implementasi**: IMPLEMENTED
- **Status Pengujian**: TESTED (10/10 unit tests + precache verification)
- **Fitur**: Core Game Engine, papan 36/64/100/144 (tetap & acak ber-seed), Lawan Komputer, Multiplayer 1 perangkat & campuran (2–6 pemain), 12 karakter, 6 tema, 7 Power Up, 20 pencapaian, Turnamen, Statistik, Riwayat, Autosave, Resume, Audio Web Audio API, Backup/Restore JSON, PWA Offline First, GitHub Pages isolation, implementasi awal WebRTC manual signaling.

## v1.1.0 — Interactive Gameplay Update *(Versi Aktif)*
- **Status Implementasi**: IN PROGRESS
- **Status Pengujian**: PENDING
- **Tujuan**: Meningkatkan kualitas interaksi pemain, sistem lempar dadu interaktif, notifikasi giliran, animasi ular/tangga, tutorial interaktif, dan fitur Keluar Aplikasi yang aman.
- **Fitur Utama**:
  - Press, Hold & Release Dice + Dynamic Power Meter (0–100%, 650–900 ms variasi acak, max hold 5 dtk).
  - Fair & Unpredictable Dice Algorithm (`crypto.getRandomValues` + rejection sampling + interaction offset).
  - Power-based Dice Physics & Animation + Bot Interactive Dice.
  - Quick Roll Accessibility (Interaktif vs Cepat).
  - Player Turn Popup (normal/cepat/nonaktif) + Active Player Indicator.
  - Notification Queue berprioritas dengan deduplikasi event ID.
  - Improved Character, Snake (kurva badan ular), & Ladder (jalur anak tangga) Animation.
  - Haptic Feedback (Vibration API) & Audio Enhancement.
  - Interactive Game Tutorial 10 tahap (offline, tidak memengaruhi statistik/saved game).
  - Dice Interaction Statistics (distribusi 1–6 bar chart, rata-rata power, durasi hold).
  - Exit Application (Main Menu, Pause Menu, Konfirmasi kontekstual, Safe Exit & Autosave, Exit Screen fallback, Safe Resume).

## v1.2.0 — Content & Game Experience Update
- **Status**: PLANNED
- **Target**: Minimal 24 karakter, 10 tema, 12 Power Up, 50 pencapaian, Team Mode (2v2, 3v3), Improved Tournament & Podium, Custom Board, Random Board Density, Daily Challenge lokal, Player Profile, Local Leaderboard, Dice Collection, Character Accessories, Reward & Preview System.

## v1.3.0 — Multiplayer Connectivity Update
- **Status**: PLANNED
- **Target**: Multiplayer lokal hingga 6 perangkat via WebRTC DataChannel, Host/Join Room, QR Connection + Manual Connection, Lobby & Ready Status, sinkronisasi penuh (dice, power, tournament, team mode), Reconnect, Host Migration (jika memungkinkan), Spectator Mode, Quick Chat Bahasa Indonesia.

## v1.4.0 — Online Multiplayer Update
- **Status**: PLANNED
- **Target**: Online Multiplayer (Private/Public Room, Room Code, Invite Link, Matchmaking, Online Lobby/Tournament/Team/Leaderboard, AFK Handling, Bot Replacement, Anti-Cheat Validation, External Signaling). Membutuhkan persetujuan pengguna untuk layanan eksternal.

## v1.5.0 — Performance & Quality Update
- **Status**: PLANNED
- **Target**: Rendering, Animation, Memory, Asset, Loading, Battery Optimization; Graphics/Audio/Responsive/Accessibility/PWA/Storage/Security/Browser Compatibility improvements; Comprehensive Regression Testing.

## v2.0.0-rc.1 — Release Candidate
- **Status**: PLANNED
- **Target**: Feature Freeze, Functional/Integration/Regression/Performance/Responsive/Multiplayer/Offline/PWA/Security/Migration/GitHub Pages/UAT Testing & Bug Fixing.

## v2.0.0 — Stable Release
- **Status**: PLANNED
- **Target**: Rilis penuh seluruh fitur roadmap dengan seluruh acceptance criteria terpenuhi.
