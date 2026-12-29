# Panduan Instalasi PWA — Space Impact: Reborn (v1.2.5)

## 1. Android & Desktop (Chrome / Edge / Brave)
- Tombol **📲 Instal Aplikasi** muncul otomatis di Menu Utama ketika browser memicu event `beforeinstallprompt`.
- Menekan tombol akan memanggil dialog instalasi native browser.
- Status instalasi hanya dikonfirmasi setelah pengguna memilih **Instal (accepted)** atau event `appinstalled` terpicu.

## 2. iPhone & iPad (Safari iOS / iPadOS)
Safari iOS tidak menyediakan API `beforeinstallprompt`. Saat tombol **📲 Instal Aplikasi** ditekan di iPhone/iPad, aplikasi menampilkan **modal panduan visual interaktif** dengan ilustrasi ikon Bagikan & Tambah ke Layar Utama:
1. Tekan **Bagikan** (ikon kotak dengan panah ke atas).
2. Pilih **Tambah ke Layar Utama**.
3. Aktifkan **Buka sebagai App Web** jika tersedia.
4. Tekan **Tambah**.

> **Catatan Keterbatasan iOS:** Aplikasi tidak pernah mengklaim dapat menginstal secara otomatis di iOS dan tidak menyalahgunakan `navigator.share` sebagai pengganti API instalasi PWA.

## 3. Deteksi Standalone & Kompatibilitas GitHub Pages
- Aplikasi mendeteksi `(display-mode: standalone)`, `(display-mode: fullscreen)`, dan `navigator.standalone === true`.
- Tombol instalasi otomatis disembunyikan saat berjalan sebagai PWA standalone.
- Seluruh path pada `manifest.webmanifest`, `index.html`, dan `sw.js` menggunakan relative path (`./`) agar berjalan penuh di GitHub Pages tanpa backend.
