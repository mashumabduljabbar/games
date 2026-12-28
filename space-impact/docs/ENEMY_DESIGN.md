# Enemy Design Document — Space Impact: Reborn (v0.8.1)

## 1. Arketipe Musuh
- **Scout (`scout`)**: Cepat, HP rendah, ukuran kecil (`96×72` sprite PNG), gerak lurus/swoop/zigzag.
- **Striker (`striker`)**: Ukuran sedang (`112×84` sprite PNG), aktif menembakkan proyektil musuh.
- **Heavy (`heavy`)**: Armor tebal, HP tinggi, ukuran besar (`136×100` sprite PNG), tembakan berat.

## 2. Inventarisasi Aset Musuh Modern (27 PNG Lokal — 9 Lokasi × 3 Arketipe)
Seluruh 9 lokasi (`jotunheim`, `sakaar`, `counter_earth`, `xandar`, `asgard`, `muspelheim`, `ego`, `shadow_realm`, `knowhere`) memiliki 3 sprite PNG transparan di `assets/modern/enemies/<theme>/{scout,striker,heavy}.png` yang didaftarkan pada `src/config/assets.config.js` dan di-preload melalui `AssetManager.js`.

*Catatan Transparansi:* Seluruh 27 sprite musuh pada `v0.8.1` dihasilkan secara prosedural lokal via Python Pillow dengan palet dan siluet tematik per lokasi karena kuota Nano Banana sedang mencapai batas `HTTP 429`. Struktur folder modular memungkinkan penggantian langsung dengan sprite Nano Banana saat kuota tersedia.
