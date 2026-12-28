# Space Impact: Reborn — v1.2.0 (Multiverse Collection Stable)

**Subtitle:** The Multiverse War  
**Tagline:** Two Eras. One Galaxy.  
**Release Date:** 2026-12-28  
**Save Schema:** `v4` | **Balance Version:** `1.1.3` | **SW Cache:** `space-impact-cache-v1.2.0`

---

## Ringkasan Rilis
`v1.2.0 — Multiverse Collection Stable` merupakan finalisasi penuh roadmap **Multiverse Collection**:
- **Mode Klasik & Modern:** 8 Level Klasik + 15 Level Modern (5 Chapter, 23 Boss unik), Classic/Modern Survival, dan Classic/Modern Boss Rush (18 kategori High Score Top 10).
- **Hangar Multiverse (16 Playable Units):** 11 Pesawat Playable + 5 Karakter Playable (`Thor`, `Iron Man Mark 85`, `Captain Marvel`, `Kang the Conqueror`, `God Emperor Doom`), Campaign Unlock + Retroactive Unlock, 6 Tier (`Common`–`Divine`), Specialization, dan fitur **Bandingkan Unit**.
- **Character Combat Enhancement:** 5 Special Skill (`KeyQ` / tombol Skill mobile), 5 Ultimate Attack (resource Mega Bomb), 15 ikon SVG ability, cooldown gameplay-time, dan haptic feedback.
- **Game Over & Riwayat Permainan:** Input Nama Pemain/Alias, tombol Simpan Skor anti-duplikasi (`runId`), Riwayat Permainan (pencarian, filter, urutkan, pagination), serta Ekspor/Impor JSON dengan rollback aman.
- **PWA & Offline 100%:** 115 PNG + 15 SVG lokal (`2.5M`), JS `444K`, total `3.3M`, zero backend/CDN.

## Cara Instalasi, Update & Backup
- **Instalasi PWA:** Buka `https://mashumabduljabbar.github.io/games/space-impact/` di Chrome/Edge/Safari → pilih *Install App* / *Add to Home Screen*.
- **Update:** Menu **Pengaturan → Periksa Pembaruan / Perbarui Aplikasi** (tidak menghapus save data, koleksi, atau skor).
- **Backup:** Menu **Pengaturan → Ekspor Save Data** (`space-impact-backup-YYYY-MM-DD.json`).

## Rollback Plan (`v1.2.0 → v1.1.3`)
Jika ditemukan regresi pasca-deployment:
1. Revert commit `v1.2.0` ke commit `v1.1.3` (`402b405`) pada branch `main` repository `mashumabduljabbar/games`.
2. Karena `STORAGE_SCHEMA_VERSION` (`4`) dan `BALANCE_VERSION` (`1.1.3`) identik antara `v1.1.3` dan `v1.2.0`, seluruh save data pengguna tetap 100% kompatibel tanpa kehilangan progres.
3. Service Worker `sw.js` akan otomatis mengaktifkan cache `space-impact-cache-v1.1.3` tanpa menyentuh `localStorage`.
