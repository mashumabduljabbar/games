# Game Design Document — Space Impact: Reborn

## 1. Identitas & Konsep
- **Judul:** Space Impact: Reborn
- **Subtitle:** The Multiverse War
- **Tagline:** Two Eras. One Galaxy.
- **Genre:** 2D Horizontal Side-Scrolling Space Shooter
- **Target Rilis Stabil:** `v1.0.0`

Space Impact: Reborn menggabungkan nostalgia *Space Impact* (Nokia 3310) dengan pengalaman arcade kosmik modern melalui **satu shared game engine** dan **dua renderer visual** (`ClassicRenderer` dan `ModernRenderer`).

## 2. Mode Visual
1. **Classic Mode (IMPLEMENTED engine/renderer di v0.4.0, Campaign di v0.5.0)**
   - Visual monokrom pixel art dengan 3 tema LCD (`LCD Hijau`, `Hitam Putih`, `LCD Biru`), tanpa smoothing, sprite original retro, animasi ledakan sederhana, dan efek suara 8-bit Web Audio API.
   - 8 level campaign klasik + 8 boss unik + Survival (`PLANNED v0.6.0`) + Boss Rush (`PLANNED v0.6.0`).
2. **Modern Mode (`PLANNED v0.7.0–v0.9.0`)**
   - Grafis 2D full-color terinspirasi estetika kosmik modern (parallax, nebula, partikel, screen shake, warp jump, cinematic ending).
   - 15 level dalam 5 chapter + 15 boss unik + Galaxy Map + Survival + Boss Rush.

## 3. Jenis Permainan
- **Petualangan (Campaign):** Progres bertahap antarlevel, level terbuka satu per satu, dapat dimainkan ulang, progres tersimpan per tingkat kesulitan.
- **Bertahan Hidup (Survival — `PLANNED v0.6.0`):** Gelombang musuh tanpa batas dengan eskalasi kesulitan berbasis waktu dan boss berkala.
- **Tantangan Boss (Boss Rush — `PLANNED v0.6.0`):** Pertarungan seluruh boss secara berurutan dengan pencatatan skor dan waktu.

## 4. Mekanisme Inti
- **Pergerakan:** 8 arah (atas, bawah, kiri, kanan, diagonal ternormalisasi) dalam logical viewport `960 × 540` dengan batas area permainan.
- **Nyawa & Kesehatan (HP):** Pemain memiliki HP (`100`) dan Nyawa (bergantung tingkat kesulitan). Saat HP habis, pemain kehilangan 1 nyawa, HP pulih penuh, senjata kembali ke Blaster, dan mendapat *invulnerability frames* (i-frames). Jika nyawa habis → **Permainan Berakhir (Game Over)**.
- **Senjata & Power-Up:**
  - Senjata: `Blaster` (standar), `Double Shot`, `Triple Shot`, `Plasma Cannon`, `Homing Missile`, `Laser Beam` (piercing), dan senjata khusus `Mega Bomb` (tombol `X` / `BOM`).
  - Power-Up tambahan: `Energy Shield`, `Pemulihan HP`, `Nyawa Tambahan`, `Rapid Fire`, `Speed Boost`, `Pengali Skor 2×`.
- **Skor & Combo:** Setiap musuh/boss memberi poin dasar yang dikalikan bonus combo (decay otomatis jika tidak ada kill atau reset saat terkena damage), pengali tingkat kesulitan, dan pengali power-up.

## 5. Tingkat Kesulitan
| Parameter | Mudah | Normal | Sulit |
|---|---:|---:|---:|
| Nyawa awal | 5 | 3 | 2 |
| Kecepatan musuh | 75% | 100% | 130% |
| HP musuh | 75% | 100% | 150% |
| Peluang power-up | 40% | 28% | 16% |
| Pengali skor | 1× | 1,5× | 2× |

## 6. Alur Permainan, Pause, Kemenangan & Kekalahan
- **Pause / Resume:** Tombol `P`, `Escape`, atau tombol UI `Jeda` / `Lanjutkan`; otomatis jeda saat tab browser tidak aktif.
- **Kemenangan Level:** Mengalahkan boss level → `Misi Selesai` → membuka level berikutnya → transisi ke level berikutnya.
- **Kemenangan Campaign:** Mengalahkan boss `Level Final` → menampilkan Ending Klasik (atau Cinematic Ending pada Modern Mode).
- **Kekalahan (Game Over):** Nyawa mencapai 0 → skor tertinggi diperbarui jika rekor baru → opsi `Ulangi Level` atau `Kembali ke Menu` (progres level terbuka tidak dihapus).

## 7. Penyimpanan Data & Target v1.0.0
- Penyimpanan lokal menggunakan `LocalStorage` dengan `schemaVersion` dan migrasi aman (pengaturan, high score per mode/jenis/kesulitan, progres campaign per kesulitan, statistik, pencapaian, ekspor/impor JSON).
- Target `v1.0.0`: seluruh 23 level, 23 boss, Classic & Modern complete, PWA offline penuh, pengujian lintas perangkat, dan siap deploy ke GitHub Pages (`/games/space-impact/`).
