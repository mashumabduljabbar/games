# Changelog — Ular Tangga Nusantara

## [1.1.0] — 2026 — Interactive Gameplay Update

### Added
- Interactive press, hold and release dice mechanism (Pointer Events + Pointer Capture + Keyboard Space/Enter).
- Dynamic dice power meter (0–100%, siklus acak 650–900 ms, auto-release 5 detik, penanda kekuatan terakhir).
- Fair and unpredictable dice randomization (`crypto.getRandomValues` + rejection sampling + interaction offset).
- Power-based dice animation & charging shake feedback.
- Player turn popup (Normal / Cepat / Nonaktif, ketuk untuk lewati) & Active player indicator (`SEDANG BERMAIN`, `MENUNGGU`, `SELESAI`).
- Priority notification queue dengan deduplikasi event ID.
- Interactive bot dice simulation (tanpa keuntungan RNG).
- Interactive game tutorial 10 tahap (offline, terisolasi dari statistik & saved game).
- Quick roll accessibility option (Interaktif vs Cepat).
- Dice interaction statistics (total lemparan, rata-rata power, durasi tahan, bar chart distribusi 1–6).
- Haptic feedback (Vibration API opsional).
- Exit application button di Menu Utama & Pause Menu, konfirmasi keluar kontekstual, Simpan & Keluar, Exit Screen fallback, dan Safe Resume.
- Dokumentasi master roadmap (`ROADMAP.md`, `FEATURES.md`, `TESTING.md`).

### Improved
- Dice physics & animation speed scaling.
- Smooth curved snake sliding & ladder climbing path animations.
- Game event notifications & audio feedback (SFX charge, release, stop, extra turn).
- Settings screen (metode lempar, pop-up giliran, getaran, ulangi tutorial).
- Persistent storage (checkpoint segera setelah hasil dadu resmi ditentukan) & Service Worker cache `ular-tangga-nusantara-v1.1.0`.

### Known Issues
- Pengujian perangkat fisik & koneksi WebRTC dua perangkat nyata belum dilakukan di lingkungan container.

## [1.0.0] — 2026 — Initial Release
- Rilis perdana **Ular Tangga Nusantara v1.0.0**.
- Mode permainan: Lawan Komputer (1–5 bot), Multiplayer Satu Perangkat (2–6 pemain), Multiplayer Campuran, Turnamen (3/5/7/10 ronde), dan Multiplayer Lokal Antarperangkat via WebRTC DataChannel (manual signaling).
- 4 ukuran papan: Cepat (6×6), Menengah (8×8), Klasik (10×10), Maraton (12×12) dengan papan tetap & papan acak ber-seed.
- 12 karakter kartun 2.5D dan 6 tema papan (termasuk Petualangan Nusantara).
- Mode Power Up dengan 7 kemampuan khusus.
- Audio sintetis lokal via Web Audio API (musik & efek suara).
- Penyimpanan persisten terisolasi via IndexedDB & LocalStorage (autosave, resume, statistik, rekor, 20 pencapaian, ekspor/impor JSON).
- Progressive Web App (PWA) Offline First siap deploy di GitHub Pages subdirectory `/games/ular-tangga/`.
