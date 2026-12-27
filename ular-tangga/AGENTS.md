# AGENTS.md — Panduan Pengembangan Ular Tangga Nusantara v1.0.0

## Identitas Proyek
- **Nama**: Ular Tangga Nusantara
- **Versi**: `1.0.0` (single source of truth di `VERSION` dan `js/config.js`)
- **Lokasi**: `PUSDATIN/ular-tangga/`
- **Target Deployment**: GitHub Pages subdirectory `https://mashumabduljabbar.github.io/games/ular-tangga/`

## Aturan Arsitektur Wajib
1. **100% Bahasa Indonesia** pada seluruh antarmuka pengguna dan notifikasi.
2. **Zero External Runtime Dependencies**: Tidak boleh ada Google Fonts, CDN, atau API eksternal saat runtime.
3. **Relative Paths Only**: Seluruh path aset, CSS, JS, manifest, dan service worker wajib menggunakan path relatif (`./...`).
4. **Isolasi GitHub Pages**:
   - Manifest `id: "./"`, `start_url: "./index.html"`, `scope: "./"`.
   - Service Worker scope `./`, cache prefix `ular-tangga-nusantara-`. Jangan hapus cache milik game lain.
   - IndexedDB: `ular-tangga-nusantara-db`.
   - LocalStorage prefix: `ular_tangga_nusantara_`. Jangan pernah memanggil `localStorage.clear()`.
   - Routing berbasis hash (`#home`, `#setup`, `#game`, dll.) agar refresh tidak 404.
5. **Keamanan**: Hindari `innerHTML` untuk input pengguna (nama pemain, pesan multiplayer, impor JSON). Validasi seluruh input dan pesan multiplayer di sisi host.
6. **Fair RNG**: Dadu 1–6 adil untuk manusia dan bot; tidak boleh dimanipulasi.

## Menjalankan & Menguji
- Server lokal: `npm start` (atau `python3 -m http.server 8080`)
- Pengujian unit: `npm test` (menggunakan `node --test`)
