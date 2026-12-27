# Ular Tangga Nusantara v1.1.0 — Interactive Gameplay Update

Game papan **Ular Tangga Nusantara** modern berbasis **HTML5 & Progressive Web App (PWA) Offline First**, dirancang khusus dalam **100% Bahasa Indonesia** untuk anak-anak, remaja, dewasa, dan keluarga. Tanpa iklan, tanpa login, tanpa ketergantungan CDN eksternal.

## Fitur Baru di v1.1.0
- **Interactive Dice (Press, Hold & Release)** dengan **Dynamic Power Meter** (0–100%, siklus acak 650–900 ms, auto-release 5 detik) + opsi aksesibilitas **Lempar Cepat (Quick Roll)**.
- **Algoritma Dadu Adil & Tak Tertebak**: Web Crypto API + rejection sampling + interaction offset (teruji 100.000 simulasi Chi-Square).
- **Player Turn Popup & Active Player Indicator** + **Priority Notification Queue**.
- **Animasi Ditingkatkan**: Animasi dadu berbasis kekuatan lemparan, karakter meluncur mengikuti kurva badan ular, dan memanjat jalur tangga.
- **Tutorial Interaktif 10 Tahap** (offline, tidak memengaruhi statistik maupun saved game).
- **Statistik Lemparan Interaktif** (bar chart distribusi 1–6, rata-rata power, durasi tahan).
- **Fitur Keluar Aplikasi Aman**: Menu Jeda, konfirmasi keluar kontekstual, Simpan & Keluar, Exit Screen fallback, dan Safe Resume.

## Fitur Utama
- **Mode Permainan Lengkap**:
  - Lawan Komputer (1 pemain vs 1–5 bot).
  - Multiplayer Satu Perangkat (2–6 pemain manusia, 100% offline).
  - Multiplayer Campuran (kombinasi manusia & bot).
  - Mode Turnamen (3, 5, 7, atau 10 ronde dengan sistem poin & tie-breaker otomatis).
  - Multiplayer Lokal Antarperangkat via **WebRTC DataChannel** (manual signaling SDP/ICE via salin-tempel tanpa server internet).
- **4 Ukuran Papan**: Cepat (6×6 / 36), Menengah (8×8 / 64), Klasik (10×10 / 100), Maraton (12×12 / 144) dengan pilihan **Papan Tetap** & **Papan Acak Ber-Seed**.
- **Mode Power Up**: 7 kemampuan khusus (Perisai Ular, Lempar Ulang, Langkah Tambahan, Dadu Ganda, Teleportasi, Tukar Posisi, Bekukan Lawan).
- **12 Karakter & 6 Tema Papan**: Termasuk tema *Petualangan Nusantara*, *Hutan Petualangan*, *Luar Angkasa*, *Dunia Bawah Laut*, *Dunia Permen*, dan *Dunia Dinosaurus*.
- **Audio Sintetis Lokal**: Musik latar & efek suara melalui Web Audio API tanpa file eksternal.
- **Penyimpanan Persisten & Cadangan**: IndexedDB (`ular-tangga-nusantara-db`) + LocalStorage (`ular_tangga_nusantara_*`), autosave, resume game, statistik & rekor per ukuran papan, 20 pencapaian, serta ekspor/impor JSON.
- **PWA Offline First & Siap GitHub Pages**: Terisolasi sepenuhnya untuk subdirectory `/games/ular-tangga/`.

## Menjalankan Secara Lokal
```bash
cd ular-tangga
npm start
# atau:
python3 -m http.server 8080
```
Buka browser ke `http://localhost:8080/`.

## Menjalankan Pengujian Otomatis
```bash
cd ular-tangga
npm test
```

## Panduan Deployment GitHub Pages (`/games/ular-tangga/`)
1. Salin seluruh folder `ular-tangga/` ke dalam root repository `games` (sehingga berada di `games/ular-tangga/`).
2. Commit dan push perubahan ke branch utama repository `games`:
   ```bash
   git add ular-tangga
   git commit -m "feat: add Ular Tangga Nusantara v1.0.0"
   git push origin main
   ```
3. Pastikan GitHub Pages aktif di **Settings → Pages** (Source: `Deploy from a branch`, Branch: `main` / `/ (root)`).
4. Akses game di: `https://mashumabduljabbar.github.io/games/ular-tangga/`.
5. **Isolasi dengan Game Lain (seperti Pinball)**:
   - Seluruh resource menggunakan path relatif (`./...`).
   - `manifest.webmanifest` menggunakan `id: "./"`, `scope: "./"`, `start_url: "./index.html"`.
   - `service-worker.js` didaftarkan pada scope `./` dan hanya membersihkan cache dengan prefix `ular-tangga-nusantara-`.
   - IndexedDB menggunakan nama `ular-tangga-nusantara-db` dan LocalStorage menggunakan prefix `ular_tangga_nusantara_`.

## Cara Instalasi PWA
- **Android (Chrome / Edge / Samsung Internet)**: Buka URL aplikasi, tekan tombol **Instal Aplikasi** di menu utama atau pilih *Tambahkan ke Layar Utama* dari menu browser.
- **iPhone & iPad (Safari)**:
  1. Buka aplikasi melalui Safari.
  2. Tekan tombol **Bagikan** (ikon kotak dengan panah ke atas).
  3. Pilih **Tambahkan ke Layar Utama**.
  4. Konfirmasi penambahan aplikasi.

## Keterbatasan Browser & WebRTC
- **WebRTC Offline**: Membutuhkan perangkat berada pada jaringan Wi-Fi atau hotspot lokal yang sama serta pertukaran kode SDP/ICE manual. Beberapa jaringan publik dengan *client isolation* dapat memblokir koneksi P2P lokal; gunakan mode **Multiplayer Satu Perangkat** sebagai fallback.
- **PWA iOS Safari**: Tidak mendukung event `beforeinstallprompt`, sehingga instalasi dilakukan melalui menu *Bagikan → Tambahkan ke Layar Utama*.

## Lisensi Aset
Seluruh source code, ikon PNG, ilustrasi SVG, dan audio sintetis Web Audio API pada proyek ini adalah karya orisinal berlisensi MIT.
