# Prosedur Release — Ular Tangga Nusantara

1. **Sinkronisasi Versi & Build ID**:
   - Perbarui `VERSION`, `version.json` (`version`, `buildId`, `releaseDate`, `changelog`), `package.json`, `js/config.js`, `index.html`, dan `service-worker.js` (`APP_VERSION`, `BUILD_ID`, `PRECACHE_URLS`).
   - **Jangan ubah** `id`, `scope`, atau `start_url` pada `manifest.webmanifest`.
2. **Pengujian Wajib**:
   - Jalankan `npm test` (seluruh unit test, 100.000 simulasi dadu, dan verifikasi inventaris).
   - Verifikasi seluruh file pada `PRECACHE_URLS` di `service-worker.js` tersedia (0 missing).
3. **Deployment GitHub Pages**:
   - Salin `ular-tangga/` ke repository `games/ular-tangga/`.
   - Commit dan push ke branch `main` (hanya atas instruksi pengguna).
4. **Verifikasi Update PWA**:
   - Buka aplikasi terinstal → masuk ke **Pengaturan → Cek Pembaruan**.
   - Pastikan `version.json` diambil langsung dari jaringan (`network-only`), Service Worker baru terpasang, dan data pengguna (`IndexedDB` & `LocalStorage`) tetap utuh setelah reload.
