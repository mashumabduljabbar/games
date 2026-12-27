# AGENTS.md — Panduan Permanen AI Coding Agent

## Wajib Dibaca Sebelum Melakukan Perubahan
Setiap AI Coding Agent wajib membaca dokumen berikut secara berurutan sebelum mengubah kode:
1. `AGENTS.md` (file ini)
2. `VERSION` (versi aktif saat ini)
3. `ROADMAP.md` (master roadmap hingga v2.0.0)
4. `FEATURES.md` (inventaris fitur & status)
5. `TODO.md` (pekerjaan versi aktif)
6. `CHANGELOG.md` (riwayat perubahan)
7. `TESTING.md` (hasil pengujian aktual)

## Identitas & Aturan Arsitektur
- **Nama**: Ular Tangga Nusantara
- **Versi Aktif**: `1.1.0` (*Interactive Gameplay Update*)
- **Bahasa**: 100% Bahasa Indonesia.
- **Zero External Runtime Dependencies**: Dilarang memakai CDN, Google Fonts, atau API eksternal saat runtime.
- **Relative Paths Only**: Seluruh path wajib relatif (`./...`) demi kompatibilitas GitHub Pages subdirectory (`/games/ular-tangga/`).
- **Isolasi GitHub Pages**:
  - Manifest `id: "./"`, `scope: "./"`, `start_url: "./index.html"` (jangan ubah `id` saat naik versi).
  - Service Worker scope `./`, cache prefix `ular-tangga-nusantara-`. Jangan hapus cache game lain (seperti Cosmic Flipper / Pinball).
  - IndexedDB: `ular-tangga-nusantara-db`.
  - LocalStorage prefix: `ular_tangga_nusantara_`. Jangan pernah panggil `localStorage.clear()`.
- **Fair RNG**: Dadu 1–6 wajib adil via Web Crypto API + rejection sampling. Dilarang memetakan power meter ke angka tertentu.
- **Git Safety**: Jangan lakukan `git push` tanpa instruksi eksplisit dari pengguna.
