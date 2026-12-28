# Maintenance Guide — Space Impact: Reborn

Panduan pemeliharaan jangka panjang untuk rilis `v1.0.0` dan pembaruan pasca-rilis (`v1.0.x`).

## 1. Sinkronisasi Versi
Setiap kali menaikkan versi (misalnya ke `1.0.1`), perbarui **tiga** lokasi berikut secara bersamaan:
1. `version.json` (`"version": "1.0.1"`)
2. `src/config/game.config.js` (`GAME_VERSION = '1.0.1'`)
3. `sw.js` (`CACHE_NAME = 'space-impact-cache-v1.0.1'`)

Jalankan `node --test tests/v100-release.test.mjs` untuk memastikan konsistensi versi dan manifest.

## 2. Menambah atau Mengganti Aset Grafis
- Seluruh aset Modern berada di `assets/modern/` (`player/`, `bosses/<id>/`, `enemies/<level>/`, `powerups/`).
- Untuk mengganti aset prosedural (misalnya boss Level 09–15 atau musuh) dengan ilustrasi baru, cukup timpa file PNG dengan nama dan dimensi yang sama — tidak perlu mengubah kode renderer.
- Perbarui daftar `PRECACHE_ASSETS` di `sw.js` jika menambah path file baru, lalu naikkan versi cache.

## 3. Migrasi Save Data
- Schema penyimpanan diatur oleh `StorageSystem.js` (`SCHEMA_VERSION`).
- Jangan pernah menghapus atau menimpa key `space_impact_reborn_v1` secara paksa. Tambahkan fungsi migrasi bertahap di `_migrate()` apabila struktur data berubah di versi mendatang.

## 4. Pengujian & Deployment
- Jalankan seluruh test suite sebelum setiap commit/rilis:
  ```bash
  cd space-impact
  node --test tests/*.test.mjs
  ```
- Seluruh path wajib relatif (`./`) agar tetap kompatibel dengan deployment subdirectory GitHub Pages (`/games/space-impact/`).
