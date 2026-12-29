# Changelog — Ular Tangga Nusantara

## [2.1.0] — 2026-12-29 — Local Multiplayer & Gameplay Experience Update

### Added
- **Snake Protection System (Perlindungan Pantang Menyerah / Perisai Anti Ular)**: 3× turun ular berturut-turut membuka 1 Perisai Anti Ular otomatis (prioritas di atas Power Up Perisai, berlaku untuk manusia & bot, dapat diaktifkan/nonaktifkan di Setup).
- **Custom Character (Karakter Saya)**: Ambil foto dari kamera depan atau pilih dari galeri, otomatis crop 1:1 & kompresi 256×256 JPEG, tersimpan lokal di IndexedDB (`js/storage/custom-avatar.js`).
- **6 Pencapaian Baru** (total **66 pencapaian unik**): Pantang Menyerah, Terlindungi, Pelindung Tangguh, Bangkit Kembali, Karakter Pribadi, Petualangan Karakter Kustom.
- **Audio Diagnostics & tombol Aktifkan Suara** di halaman Pengaturan.

### Improved
- **Layout Fit-to-Screen & Gesture Control**: Papan 1:1 proporsional (`min(92vw, 52dvh)`), `touch-action: manipulation`, dan `overscroll-behavior: contain` pada layar permainan untuk meminimalkan zoom/scroll tak disengaja.
- **Daftar Pemain Vertikal**: Urutan giliran tetap 1..6 dengan indikator progres perlindungan ular (`0/3`–`2/3` / `🛡️ Perisai Aktif`).
- **Riwayat Permainan Collapsible**: Tertutup secara default agar tidak mendorong papan ke bawah.
- **Multiplayer LAN Lobby**: Alur 2 langkah sederhana dengan kode manual dipindahkan ke *Opsi Koneksi Lanjutan*.

### Fixed
- **iOS & iPadOS Audio Unlock**: Global gesture unlock + 1-sample silent buffer + `visibilitychange` resume pada `AudioManager` (perlu verifikasi fisik pada perangkat iOS/iPadOS).

## [2.0.0] — 2026-12-27 — Stable Release

### Summary
Rilis stabil **Ular Tangga Nusantara v2.0.0** untuk profil **GitHub Pages Offline-First**:
- 4 ukuran papan (36, 64, 100, 144 kotak), papan tetap, acak ber-seed (4 tingkat kepadatan), dan Editor Papan Kustom.
- 24 karakter, 10 tema papan, 12 Power Up, 12 desain dadu, 16 aksesori, dan 60 pencapaian unik.
- Interactive Dice (*Press, Hold & Release* + *Dynamic Power Meter* + *Quick Roll*) dengan algoritma dadu adil Web Crypto teruji 100.000 simulasi.
- Mode lengkap: Lawan Komputer, Multiplayer 1 Perangkat (2–6), Campuran, Team Mode (2v2/3v3), Turnamen (3/5/7/10 ronde), Tantangan Harian offline, Profil Pemain (XP/Level/Koin), dan Papan Peringkat Lokal.
- Multiplayer Lokal Antarperangkat via WebRTC DataChannel (Star Topology hingga 6 pemain + 2 penonton, Quick Chat 20 preset, Diagnostik Koneksi, Checkpoint Resume).
- App Update Manager (`version.json` + safe Service Worker update), Keluar Aplikasi aman dengan ikon Power SVG lokal, dan optimasi performa (`628 KB` total aset lokal).
- Menambahkan `RELEASE-CHECKLIST.md`. Fitur cloud online Jalur B tetap berstatus `DEFERRED` di `ONLINE-ROADMAP.md`.

## [2.0.0-rc.1] — 2026 — Release Candidate 1 (Feature Freeze)

### Release Gate
- **Feature Freeze** untuk profil statis **GitHub Pages Offline-First** (tanpa fitur baru).
- Menambahkan `UAT.md` sebagai panduan pengujian perangkat fisik sebelum promosi ke `v2.0.0 Stable Release`.
- Sinkronisasi metadata `VERSION`, `version.json`, `package.json`, `js/config.js`, `index.html`, dan `service-worker.js` (`ular-tangga-nusantara-v2.0.0-rc.1-20261227-200rc1`).
- Seluruh fitur cloud Jalur B tetap berstatus `DEFERRED` pada `ONLINE-ROADMAP.md`.

## [1.5.0] — 2026 — Performance & Quality Update

### Improved
- **BoardRenderer Coordinate Cache** (`js/rendering/board-renderer.js`): Menyimpan cache koordinat kotak per ukuran papan untuk mengurangi kalkulasi berulang saat animasi 6 pemain / 144 kotak.
- **Backup Import Safety** (`js/storage/backup.js`): Menambahkan batas ukuran maksimum impor JSON (2 MB) untuk mencegah konsumsi memori berlebih.
- **Endurance & Quality Gate**: Pengujian otomatis 25 permainan penuh 6 pemain pada papan 144 kotak (`tests/v150-performance.test.js`).
- **Service Worker**: Cache `ular-tangga-nusantara-v1.5.0-20261227-150`.

### Added
- `PERFORMANCE.md`: Laporan metodologi & angka pengukuran performa aktual.

## [1.4.0] — 2026 — Online Architecture & LAN Polish (Jalur A — GitHub Pages)

### Added
- **Session Adapter Architecture** (`js/multiplayer/session-adapters.js`): `LocalSessionAdapter`, `LanSessionAdapter`, dan kontrak `OnlineSessionAdapter` (tanpa SDK eksternal pada startup offline).
- **In-Game Quick Chat UI & Connection Monitor Badge** langsung di layar permainan multiplayer (`js/screens/game-screen.js`).
- **ONLINE-ROADMAP.md**: Dokumentasi lengkap rencana Jalur B (Online Multiplayer) dengan status `DEFERRED` menunggu persetujuan layanan backend.

### Improved
- Pusat Multiplayer (`js/screens/lobby-screen.js`) menampilkan status transparan bahwa *Multiplayer online penuh memerlukan layanan tambahan dan belum tersedia*.
- Service Worker cache `ular-tangga-nusantara-v1.4.0-20261227-140`.

## [1.3.0] — 2026 — Multiplayer Connectivity Update

### Added
- **Star-Topology Multi-Peer WebRTC Manager** (`js/multiplayer/webrtc-manager.js`) hingga 6 pemain aktif + 2 penonton, dengan heartbeat PING/PONG (3 detik) dan pengukuran latensi RTT.
- **Versioned Multiplayer Protocol v1** (`js/multiplayer/protocol.js`) dengan validasi schema, batas payload 64 KB, dan encoding/decoding signaling ber-TTL 15 menit.
- **Player Lobby & Ready System** (`js/screens/lobby-screen.js`): Host Room, Join Room, Gabung Penonton, tambah bot, status Siap, undang multi-peer (salin-tempel & ekspor/impor file Offer).
- **Quick Chat Bahasa Indonesia** (`js/multiplayer/quick-chat.js`): 20 pesan preset + rate limiter (1/dtk, 5/10 dtk) + mute.
- **Multiplayer Autosave & Resume Sesi** (`js/multiplayer/session-storage.js`).
- **Diagnostik Koneksi & Panduan Troubleshooting** (`js/multiplayer/network-diagnostics.js`) dengan laporan tersanitasi (tanpa token/SDP).
- **10 Pencapaian Multiplayer Baru** (total 60 pencapaian unik).
- Dokumentasi `MULTIPLAYER.md`.

### Improved
- `pwa-manager.js`: `checkForUpdate()` kini menunggu Service Worker `installing` selesai sebelum menyimpulkan status pembaruan.
- Service Worker cache `ular-tangga-nusantara-v1.3.0-20261227-130`.

### Known Issues
- Pengujian perangkat fisik (Android/iOS via hotspot nyata) belum dilakukan di lingkungan container.
- Automatic host migration tanpa signaling server belum didukung untuk mencegah split-brain (menggunakan checkpoint recovery).

## [1.2.0] — 2026 — Content & Game Experience Update

### Added
- **App Update Manager** (`js/services/update-manager.js`) & `version.json` dengan perbandingan SemVer, network-only fetch, pemeriksaan otomatis (throttle 6 jam), tombol manual **Cek Pembaruan**, dan safe Service Worker update.
- **Koleksi Diperluas**: 24 karakter (8 Umum, 8 Langka, 5 Epik, 3 Legendaris), 10 tema papan, 12 desain dadu (`data/dice-skins.json`), dan 16 aksesori (`data/accessories.json`).
- **12 Power Up** (penambahan Rem Darurat, Penahan Mundur, Magnet Tangga, Pilihan Dadu, Pembersih Efek) dengan proteksi friendly-fire pada Team Mode.
- **50 Pencapaian** unik across 6 kategori dengan reward koin & XP.
- **Team Mode** (2 vs 2 & 3 vs 3) dengan aturan kemenangan tim.
- **Custom Board Editor** (`js/screens/board-editor-screen.js`) dengan validasi ular/tangga, undo/redo, simpan, dan uji coba langsung.
- **Random Board Density** (Santai, Normal, Menantang, Ekstrem).
- **Profil Pemain Permanen**, Sistem XP & Level (`100 + (level-1)*25`), Koin lokal, Reward & Unlock System (`js/storage/profiles.js`).
- **Tantangan Harian (Daily Challenge)** 100% offline (`js/core/daily-challenge.js`).
- **Papan Peringkat Lokal** (`js/screens/leaderboard-screen.js`).
- Panduan release `RELEASE.md`.

### Improved
- Halaman Hadiah & Koleksi (4 tab: Karakter, Tema, Dadu, Aksesori) dengan beli koin & pasang ke profil aktif.
- Service Worker `ular-tangga-nusantara-v1.2.0-20261227-120` dengan network-only khusus `version.json`.

### Fixed
- **Ikon Keluar Aplikasi**: Mengganti karakter Unicode `⏻` yang tidak terbaca pada sebagian perangkat dengan ikon Power inline SVG lokal (`js/utils/icons.js`).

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
