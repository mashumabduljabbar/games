# RELEASE-CHECKLIST.md — Ular Tangga Nusantara v2.0.0 (Stable Release)

- **Versi**: `2.0.0`
- **Build ID**: `20261227-200`
- **Tanggal Rilis**: `2026-12-27`
- **Profil Rilis**: GitHub Pages Offline-First (Static HTML5 & PWA)

## Checklist Verifikasi
- [x] **Core Engine & 4 Ukuran Papan (36/64/100/144)**: PASS (`npm test`)
- [x] **Interactive Dice, Power Meter & Fairness (100.000 simulasi)**: PASS (Chi-Square < 20.515)
- [x] **Inventaris Konten**: 24 Karakter, 10 Tema, 12 Power Up, 12 Desain Dadu, 16 Aksesori, 60 Pencapaian — PASS
- [x] **Mode Lengkap**: Lawan Komputer, Multiplayer 1 Perangkat (2–6), Campuran, Team Mode (2v2/3v3), Turnamen, Papan Kustom, Tantangan Harian, Profil, Leaderboard Lokal — PASS
- [x] **Multiplayer Lokal WebRTC**: Protocol v1, Multi-Peer Star Topology, Lobby, Quick Chat, Penonton, Checkpoint, Diagnostik — PASS (Automated) / `NOT TESTED` pada perangkat fisik
- [x] **App Update Manager & PWA Isolation**: `version.json` network-only, SW cache `ular-tangga-nusantara-v2.0.0-20261227-200`, 78/78 precache assets (0 missing), manifest `id: "./"`, terisolasi dari Cosmic Flipper — PASS
- [x] **Keluar Aplikasi**: Ikon Power inline SVG lokal, Simpan & Keluar, Exit Screen fallback — PASS
- [x] **Endurance (25× 6P 144 kotak)**: PASS (0 deadlock)
- [ ] **UAT Perangkat Fisik Android/iOS & Hotspot Nyata**: Lihat `UAT.md` (dilakukan pengguna pasca-deploy)
- [ ] **Fitur Cloud Online (Jalur B)**: `DEFERRED` di `ONLINE-ROADMAP.md` (bukan syarat rilis statis GitHub Pages)
