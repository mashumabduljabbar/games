# Inventaris Fitur — Ular Tangga Nusantara

| Feature ID | Modul | Fitur | Introduced Version | Last Updated Version | Implementation Status | Testing Status | Notes |
|---|---|---|---|---|---|---|---|
| F-001 | Core | Core Game Engine & State Machine | v1.0.0 | v1.1.0 | IMPLEMENTED | TESTED | Diperbarui dengan state charging/popup/exit |
| F-002 | Core | Papan 36, 64, 100, 144 (Tetap & Acak Seed) | v1.0.0 | v1.0.0 | IMPLEMENTED | TESTED | Validasi anti infinite-loop |
| F-003 | Core | Interactive Dice (Press, Hold & Release) | v1.1.0 | v1.1.0 | IN PROGRESS | PENDING | Pointer Events + Keyboard Space/Enter |
| F-004 | Core | Dynamic Power Meter (0–100%, 650–900ms) | v1.1.0 | v1.1.0 | IN PROGRESS | PENDING | rAF + performance.now(), max hold 5s |
| F-005 | Core | Fair & Unpredictable Dice Algorithm | v1.1.0 | v1.1.0 | IN PROGRESS | PENDING | Web Crypto + rejection sampling + offset |
| F-006 | Core | Quick Roll Accessibility | v1.1.0 | v1.1.0 | IN PROGRESS | PENDING | Opsi Interaktif / Cepat di Pengaturan |
| F-007 | Core | Bot Interactive Dice | v1.1.0 | v1.1.0 | IN PROGRESS | PENDING | Simulasi charging tanpa keuntungan RNG |
| F-008 | UI | Player Turn Popup & Active Indicator | v1.1.0 | v1.1.0 | IN PROGRESS | PENDING | Normal / Cepat / Nonaktif |
| F-009 | UI | Notification Queue Berprioritas | v1.1.0 | v1.1.0 | IN PROGRESS | PENDING | Deduplikasi event ID |
| F-010 | Rendering | Improved Snake, Ladder & Token Animation | v1.1.0 | v1.1.0 | IN PROGRESS | PENDING | Mengikuti jalur kurva ular & rel tangga |
| F-011 | UX | Interactive Game Tutorial (10 Tahap) | v1.1.0 | v1.1.0 | IN PROGRESS | PENDING | Offline, terisolasi dari statistik |
| F-012 | UX | Exit Application, Pause Menu & Exit Screen | v1.1.0 | v1.1.0 | IN PROGRESS | PENDING | Save & Exit aman + fallback Exit Screen |
| F-013 | Audio | Web Audio API + Haptic Feedback | v1.0.0 | v1.1.0 | IN PROGRESS | PENDING | Vibration API opsional + SFX baru |
| F-014 | Storage | Dice Interaction Statistics & Bar Chart | v1.1.0 | v1.1.0 | IN PROGRESS | PENDING | Distribusi 1–6, rata-rata power & hold |
| F-015 | Gameplay | Mode Power Up (7 Kemampuan) | v1.0.0 | v1.0.0 | IMPLEMENTED | TESTED | Perisai, Lempar Ulang, dll. |
| F-016 | Gameplay | Mode Turnamen (3/5/7/10 Ronde) | v1.0.0 | v1.0.0 | IMPLEMENTED | TESTED | Sistem poin + tie-breaker |
| F-017 | Multiplayer | Multiplayer 1 Perangkat & Campuran (2–6) | v1.0.0 | v1.0.0 | IMPLEMENTED | TESTED | 100% offline |
| F-018 | Multiplayer | Multiplayer Lokal WebRTC (Manual Signaling) | v1.0.0 | v1.1.0 | IMPLEMENTED | TESTED | Host-authoritative + validasi roll metadata |
| F-019 | PWA | PWA Offline First & GitHub Pages Isolation | v1.0.0 | v1.1.0 | IMPLEMENTED | TESTED | Cache `ular-tangga-nusantara-v1.1.0` |
| F-020 | Content | 24 Karakter, 10 Tema, Team Mode, Daily Challenge | v1.2.0 | - | PLANNED | PENDING | Roadmap v1.2.0 |
| F-021 | Multiplayer | WebRTC 6 Perangkat, QR, Quick Chat, Spectator | v1.3.0 | - | PLANNED | PENDING | Roadmap v1.3.0 |
| F-022 | Multiplayer | Online Multiplayer & Matchmaking | v1.4.0 | - | PLANNED | PENDING | Roadmap v1.4.0 |
