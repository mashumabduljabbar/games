# UI / UX Design Document — Space Impact: Reborn

## 1. Bahasa & Konsistensi
- Seluruh antarmuka pengguna wajib menggunakan **Bahasa Indonesia** (`Mulai Permainan`, `Lanjutkan Permainan`, `Skor Tertinggi`, `Pencapaian`, `Statistik`, `Pengaturan`, `Cara Bermain`, `Tentang Game`, `Jeda`, `Lanjutkan`, `Ulangi`, `Permainan Berakhir`, `Misi Selesai`, `Nyawa`, `Kesehatan`).
- Judul game, nama karakter/boss, lokasi, dan istilah khusus dapat dipertahankan.

## 2. Struktur Menu Utama
- **Beranda:** Menampilkan judul, subtitle, tombol navigasi utama, versi aplikasi di bagian bawah, serta status kesiapan offline PWA.
- **Setup Permainan:** Pemilihan berurutan: Mode Visual (`Klasik` / `Modern`) → Jenis Permainan (`Petualangan` / `Bertahan Hidup` / `Tantangan Boss`) → Tingkat Kesulitan (`Mudah` / `Normal` / `Sulit`) → Pilih Level (untuk Campaign yang sudah terbuka).
- **Lanjutkan Permainan:** Hanya tampil jika terdapat progres campaign tersimpan; menimpa progres baru meminta konfirmasi pengguna.
- **Skor Tertinggi, Statistik, Pencapaian, Pengaturan, Cara Bermain, Tentang Game:** Panel modular di dalam overlay menu yang responsif untuk keyboard dan layar sentuh.
- **Galaxy Map (`PLANNED v0.7.0–v0.9.0`):** Peta visual pemilihan chapter dan planet pada Mode Modern.

## 3. HUD & Overlay Permainan
- **Classic Mode HUD:** Gaya Nokia 3310 di bagian atas layar — ikon nyawa (pixel heart), blok HP, jumlah Bom, Boss HP bar (saat boss aktif), skor 6 digit, dan indikator combo.
- **Modern/Base HUD:** Panel semi-transparan sudut kiri atas (Nyawa, Bom, HP bar) dan kanan atas (Skor, Senjata Aktif, Combo), serta Boss Health Bar di tengah atas.
- **Overlay State:** `Jeda`, `Level Introduction` (`LEVEL 01`..`LEVEL FINAL`), `Misi Selesai`, `Permainan Berakhir` (dengan skor akhir, opsi `Ulangi Level` dan `Menu Utama`), serta `Ending Klasik`.

## 4. Responsivitas & Kontrol Lintas Perangkat
- **Logical Viewport:** `960 × 540` (16:9) dengan scaling proporsional, letterboxing bila perlu, `devicePixelRatio` dibatasi maks `2`, tanpa horizontal overflow.
- **Perangkat:** Smartphone Android, iPhone (mendukung `env(safe-area-inset-*)`), Tablet Android, iPad, Laptop, Desktop, serta Standalone PWA.
- **Orientasi:**
  - *Portrait:* Canvas di atas, kontrol sentuh (D-Pad kiri, tombol `BOM` & `TEMBAK` kanan) di bawah canvas tanpa menutupi area bermain.
  - *Landscape:* Header dan kontrol sentuh kompak agar area permainan tetap luas.
- **Multitouch:** Setiap tombol sentuh melacak `pointerId` secara independen sehingga pemain dapat bergerak dan menembak bersamaan; `touch-action: none` hanya pada area kontrol.

## 5. Notifikasi & Instalasi PWA
- Banner `Versi baru Space Impact: Reborn tersedia` tampil di bagian atas aplikasi dengan tombol `Perbarui`; pembaruan tidak diterapkan otomatis saat pemain sedang bertarung.
- Panduan instalasi manual untuk iOS (Safari → Bagikan → Tambahkan ke Layar Utama) tersedia di panel `Cara Bermain`.
