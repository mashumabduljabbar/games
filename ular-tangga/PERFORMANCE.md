# PERFORMANCE.md — Pengukuran Performa Aktual (v1.5.0)

## Metodologi
Pengukuran dilakukan menggunakan Node.js v20.19.2 (`node --test`, `performance.now()`) pada build `v1.5.0` (`buildId: 20261227-150`) di lingkungan Linux container. Pengukuran frame rate pada perangkat fisik Android/iOS belum dilakukan (`NOT TESTED`).

## Hasil Pengukuran Aktual
| Metrik | Hasil Aktual | Target / Catatan |
|---|---|---|
| Ukuran Total Aplikasi | **620 KB** | Target < 20 MB (terpenuhi jauh di bawah batas) |
| Jumlah Aset Precache SW | **78 file (0 missing)** | 100% lokal, 0 CDN eksternal |
| Endurance: 25× Game 6 Pemain (144 Kotak, Power Up) | **8.522 lemparan dalam 94,4 ms** | 0 deadlock, 0 infinite loop |
| Simulasi Keadilan Dadu (100.000 lemparan) | **354,2 ms** (Chi-Square `4.6030`) | Distribusi seragam 1/6 |
| Total Automated Test Suite (`npm test`) | **26/26 PASS dalam 541 ms** | Regresi v1.0.0–v1.5.0 lulus |

## Optimasi yang Diterapkan di v1.5.0
1. **BoardRenderer Coordinate Cache**: Menyimpan cache koordinat kotak (`coordCache`) per ukuran papan sehingga `updateTokens()` tidak menghitung ulang koordinat zig-zag setiap frame animasi.
2. **Backup Import Safety Guard**: Batas ukuran impor JSON maks. 2 MB (`MAX_BACKUP_BYTES`) untuk mencegah konsumsi memori berlebih.
3. **Cleanup Lifecycle**: Seluruh timer, `requestAnimationFrame`, Power Meter, bot scheduler, dan audio dihentikan otomatis saat `visibilitychange`, `blur`, pause, dan Exit Screen.

## Keterbatasan
- Pengukuran FPS, heap browser, dan konsumsi baterai pada perangkat fisik Android/iOS berstatus `NOT TESTED` dan masuk ke daftar UAT pada `v2.0.0-rc.1`.
