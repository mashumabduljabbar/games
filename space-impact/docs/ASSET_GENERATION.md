# AI Game Asset Production Pipeline — Space Impact: Reborn

Dokumen ini merupakan pedoman standar pembuatan aset karakter, pesawat, dan portrait Mode Modern untuk Chapter I (`v0.7.2`) dan seluruh 12 boss Modern berikutnya (`v0.8.0`–`v0.9.0`).

## 1. Art Direction
- **Gaya:** 2D semi-realistic cinematic comic book / cosmic science fiction.
- **Orientasi:**
  - Pesawat pemain: side view, **menghadap ke kanan**.
  - Boss & musuh: three-quarter side view, **menghadap ke kiri** (ke arah pemain).
- **Kualitas:** Full-body tanpa bagian terpotong, siluet kuat, detail armor & pencahayaan tinggi, tanpa teks/watermark/logo.

## 2. Image Generation Model & Proses
- **Model:** Native Gemini Image Generation (**Nano Banana** via `image-generator` subagent).
- **Isolasi Background:** Sprite gameplay dihasilkan pada latar belakang solid putih murni (`#FFFFFF`) tanpa bayangan lantai agar pemisahan transparansi bersih.
- **Portrait:** Dihasilkan sebagai close-up bust konsisten dengan sprite pertarungan pada latar kosmik tematik.

## 3. Asset Processing & Optimization
1. Flood-fill background removal dari tepi gambar (`threshold = 236`) ke alpha channel `0` menggunakan Python `Pillow`.
2. Autocrop bounding box transparan (`img.getbbox()`).
3. Resize proporsional optimal untuk web & mobile:
   - Boss sprite: tinggi maks `360px` PNG transparan teroptimasi (~130–185 KB).
   - Boss portrait: `200 × 200` px PNG (~86–90 KB).
   - Starfighter sprite: lebar maks `180px` PNG transparan (~18 KB).

## 4. Integrasi & Animasi
- Seluruh path aset didaftarkan secara terpusat di `src/config/assets.config.js` (relative path `./assets/modern/...`).
- `AssetManager.js` melakukan preloading di awal aplikasi (nol loading per frame).
- `CharacterAnimator.js` menyediakan state machine animasi reusable (`entrance`, `idle`, `attack`, `damage`, `phase_transition`, `defeat`) yang mengikuti gameplay delta time dan berhenti saat pause.
- Seluruh aset ditambahkan ke `PRECACHE_ASSETS` pada `sw.js` agar berjalan 100% offline.

## 5. Catatan Hak Kekayaan Intelektual
Referensi karakter Marvel digunakan sebagai inspirasi prototipe internal non-canon. Untuk distribusi publik tanpa izin pemegang hak, aset dan nama karakter wajib ditinjau ulang atau diadaptasi menjadi karakter original yang cukup berbeda.
