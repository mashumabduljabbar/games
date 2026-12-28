# AGENTS.md — Instruksi Permanen AI Agent

Dokumen ini adalah panduan wajib bagi setiap AI Agent yang mengerjakan proyek **Space Impact: Reborn**.

## 1. Identitas Proyek

- **Nama:** Space Impact: Reborn
- **Subtitle:** The Multiverse War
- **Tagline:** Two Eras. One Galaxy.
- **Direktori Proyek:** `/home/kanga/PUSDATIN/space-impact/`
- **Target Deployment:** GitHub Pages subdirectory (`/games/space-impact/`)
- **Target Rilis Stabil:** `v1.0.0`

## 2. Arsitektur

- Gunakan **satu shared game engine** (`src/core/GameEngine.js`) untuk seluruh mode permainan.
- Jangan membuat dua engine terpisah untuk Classic Mode dan Modern Mode.
- Classic Renderer dan Modern Renderer hanya bertanggung jawab atas presentasi visual.
- Parameter gameplay, senjata, musuh, level, dan boss harus bersifat **data-driven** melalui folder `src/config/` dan `src/levels/`.
- Logical game resolution standar: `960 × 540`.

## 3. Technology Stack

- HTML5, CSS3, Vanilla JavaScript (ES Modules), HTML5 Canvas 2D, Web Audio API, Pointer Events API.
- LocalStorage & IndexedDB (mulai v0.3.0), Web App Manifest & Service Worker (mulai v0.3.0).
- **Dilarang** menggunakan backend, database server, API eksternal, CDN, atau framework berat (React/Angular/Vue).
- **Dilarang** membutuhkan proses build untuk produksi.

## 4. Aturan Bahasa

- **Seluruh teks UI yang dilihat pengguna wajib menggunakan Bahasa Indonesia.**
- Nama karakter, planet, judul game, dan istilah khusus dapat dipertahankan.
- Nama variabel, fungsi, class, dan file source code menggunakan Bahasa Inggris.

## 5. Aturan Relative Path

- Seluruh path aset, script, CSS, manifest, dan service worker **wajib menggunakan relative path** (`./...`).
- Dilarang menggunakan absolute path dari root domain (`/...`) agar kompatibel dengan GitHub Pages subdirectory (`/games/space-impact/`).

## 6. Aturan Versioning

- Gunakan Semantic Versioning (`v0.1.0` → `v1.0.0`).
- Selalu periksa `version.json`, `ROADMAP.md`, dan `TODO.md` sebelum mulai bekerja.
- Jangan menaikkan versi sebelum seluruh acceptance criteria versi aktif terpenuhi.
- **Dilarang mengerjakan versi berikutnya tanpa instruksi eksplisit dari pengguna.**

## 7. Aturan Penyimpanan Progres (v0.3.0+)

- Gunakan schema version dan mekanisme migrasi data.
- Jangan reset high score atau progres pengguna saat update aplikasi.
- Jangan menyimpan progres di Service Worker cache.

## 8. Aturan PWA (v0.3.0+)

- Gunakan cache prefix khusus Space Impact agar tidak menghapus cache aplikasi lain di origin yang sama.
- Jangan mengklaim offline ready sebelum caching selesai.

## 9. Aturan Aset & HKI

- Dilarang menyalin sprite proprietary dari ROM Nokia atau gambar/musik resmi Marvel.
- Gunakan aset procedural/original atau aset berlisensi jelas dan catat di `docs/ASSET_LICENSES.md`.

## 10. Aturan Testing & Kualitas

- Jalankan pengujian setelah setiap perubahan dan dokumentasikan hasilnya di `docs/TESTING.md`.
- Jangan mengklaim pengujian berhasil jika tidak benar-benar dijalankan.
- Pastikan tidak ada double game loop, memory leak, atau stuck input.

## 11. Arsip Prompt Historis (`prompts/`)

- Folder `prompts/` berisi **20 prompt pengembangan historis** (`v0.1.0_prompt.md` – `v1.2.0_prompt.md`) dan 4 dokumen pendukung (`README.md`, `MASTER_ROADMAP.md`, `FUTURE_ROADMAP.md`, `MAINTENANCE_GUIDE.md`).
- Folder `prompts/` merupakan **arsip permanen** riwayat pengembangan — **jangan menjalankan ulang** prompt versi yang telah selesai.
- **Kondisi aktual source code** selalu menjadi sumber kebenaran utama status implementasi; bagian bertanda `[REKONSTRUKSI]` bukan keputusan asli yang terverifikasi.
- Untuk pengembangan versi berikutnya, baca `prompts/MASTER_ROADMAP.md`, `prompts/FUTURE_ROADMAP.md`, dan `prompts/MAINTENANCE_GUIDE.md`.
- Setiap versi baru wajib menambahkan file `prompts/v{version}_prompt.md`.
- `prompts/FUTURE_ROADMAP.md` adalah **usulan opsional**, bukan persetujuan untuk langsung mengimplementasikannya.

## 12. Larangan Keras

- **Dilarang mengubah atau menghapus file di luar folder `space-impact/`** (jangan menyentuh CosmicFlipper, ular-tangga, atau proyek lain di `/home/kanga/PUSDATIN`).
- **Dilarang melakukan rewrite dari nol** pada versi berikutnya; bangun di atas modul yang sudah ada.
- **Dilarang melakukan `git push`** tanpa instruksi pengguna.
