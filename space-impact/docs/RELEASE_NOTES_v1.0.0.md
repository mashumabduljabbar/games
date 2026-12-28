# Release Notes — Space Impact: Reborn v1.0.0 (Stable Release)

**Subtitle:** The Multiverse War  
**Tagline:** Two Eras. One Galaxy.  
**Version:** `1.0.0` (`stable`)  
**Release Date:** 2026-12-28

---

## Ringkasan Rilis

`v1.0.0` menandai penyelesaian penuh roadmap awal **Space Impact: Reborn** — sebuah game 2D side-scrolling space shooter berbasis HTML5 Canvas 2D, Vanilla JS ES Modules, dan Progressive Web App (PWA) yang menggabungkan nostalgia **Mode Klasik (Nokia 3310)** dan petualangan kosmik **Mode Modern (5 Chapter, 15 Level)**.

---

## Fitur Utama

### Mode Klasik (Classic Mode)
- 8 Level Campaign & 8 Boss Klasik dengan siluet dan pola serangan unik.
- Classic Survival & Classic Boss Rush (8 boss berurutan).
- 3 Tema LCD: LCD Hijau, Hitam Putih, dan LCD Biru (+ opsi pixel grid & kontras).
- Audio chiptune 8-bit prosedural (Web Audio API).

### Mode Modern (Modern Mode)
- 15 Level Campaign terbagi dalam 5 Chapter (*Ancaman Planet*, *Ancaman Galaksi*, *Ancaman Kosmik*, *Ancaman Semesta*, *Ancaman Multiverse*) dengan 15 Boss multi-fase.
- Final Boss 5 Fase (**God Emperor Doom**), **Battleworld Escape Sequence** (dengan checkpoint retry), dan **Cinematic Ending**.
- Interactive **Galaxy Map** untuk navigasi Chapter & Level.
- **Modern Survival** (*Multiverse Survivor*) dan **Modern Boss Rush** (*Multiverse Conqueror*, 15 boss berurutan).
- 88 aset grafis PNG lokal (Starfighter, 15 Boss Sprite + 15 Portrait, 12 Power-Up, 45 Musuh Tematik).

### Fitur Bersama & PWA
- 3 Tingkat Kesulitan (*Mudah*, *Normal*, *Sulit*) & 18 Kategori Skor Tertinggi (Top 10 per kategori).
- 40 Pencapaian (*Achievement*) dalam 5 Tier, Profil Pemain Lokal, Hall of Fame, Statistik Lengkap, Tutorial Interaktif, dan Ensiklopedia (23 Boss & Power-Up).
- 3 Skema Kontrol Mobile (*D-Pad*, *Virtual Joystick*, *Touch Drag*), tombol `BOM` dengan badge amunisi & auto-disable, Auto-Fire aman, dan *Haptic Feedback* (Vibration API).
- Backup & Restore Save Data (`exportJSON` / `importJSON` dengan validasi & rollback otomatis).
- PWA penuh: 12 ukuran ikon aplikasi (`16×16` hingga `512×512` + maskable), Service Worker (`space-impact-cache-v1.0.0`), dan dukungan offline 100% tanpa backend/CDN.

---

## Pembaruan Khusus v1.0.0
- Pembuatan 12 ukuran ikon PWA (`assets/icons/icon-*.png`) & pembaruan `manifest.webmanifest` (`id: "./"`).
- Hardening `StorageSystem.importJSON()` dengan validasi ukuran/tipe dan rollback otomatis jika file korup.
- Sanitasi XSS (`escapeHtml`) pada nama pemain di profil/leaderboard dan nama file ekspor bertanggal (`space-impact-backup-YYYY-MM-DD.json`).
- Penambahan tombol `🚪 Keluar Aplikasi` dan informasi Privasi & Non-Afiliasi di halaman *Tentang Game*.
- Sinkronisasi versi `1.0.0` pada `version.json`, `src/config/game.config.js`, dan `sw.js`.

---

## Catatan Keterbatasan & Distribusi
- **Verifikasi Teknis:** 56/56 automated tests lulus (`node --test tests/*.test.mjs`) dan verifikasi subdirectory HTTP (`/space-impact/`) lulus.
- **Pengujian Perangkat Fisik (UAT):** Status `PENDING USER VERIFICATION` — gunakan `docs/UAT_CHECKLIST.md` untuk validasi di Android, iOS, dan Desktop.
- **Kesiapan Distribusi Publik (IP/Lisensi):** Beberapa nama karakter/lokasi Mode Modern masih menggunakan referensi non-canon untuk prototipe internal. Sebelum publikasi luas, lakukan review berdasarkan `docs/ASSET_LICENSES.md`.
