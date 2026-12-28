# Deployment & Operations Guide — Space Impact: Reborn

## 1. Menjalankan Development Server Lokal

Proyek tidak memerlukan build step atau dependency runtime eksternal.

```bash
cd /home/kanga/PUSDATIN/space-impact
python3 -m http.server 8080
```

Buka `http://localhost:8080/`. Untuk menguji deployment subdirectory (seperti GitHub Pages):

```bash
cd /home/kanga/PUSDATIN
python3 -m http.server 8080
```

Buka `http://localhost:8080/space-impact/`.

## 2. Menjalankan Pengujian

```bash
cd /home/kanga/PUSDATIN/space-impact
node --test tests/*.test.mjs
```

## 3. Target Deployment GitHub Pages

Target subdirectory produksi: `/games/space-impact/`

Ketentuan wajib:
- Seluruh impor ES Module, CSS, ikon, `manifest.webmanifest`, dan registrasi Service Worker menggunakan **relative path (`./`)**.
- `manifest.webmanifest` menggunakan `"start_url": "./"` dan `"scope": "./"`.
- Service Worker diregistrasikan dengan `navigator.serviceWorker.register('./sw.js', { scope: './' })`.

## 4. Service Worker, Versioned Cache & Isolasi Origin

- Prefix cache khusus: `space-impact-cache-` (contoh: `space-impact-cache-v0.5.0`).
- Saat event `activate`, Service Worker **hanya menghapus cache lama yang diawali `space-impact-cache-`**, sehingga tidak mengganggu cache aplikasi lain pada origin GitHub Pages yang sama.
- Request eksternal tidak di-cache.
- Progres pengguna dan skor tertinggi disimpan di `LocalStorage` (key `space_impact_reborn_save`), bukan di Service Worker cache, sehingga aman saat cache diperbarui.

## 5. Mekanisme Update & Instalasi PWA

- Saat versi baru `sw.js` terpasang, banner notifikasi update muncul. Pembaruan hanya aktif saat pengguna menekan `Perbarui` (`SKIP_WAITING`), tidak pernah memutus pertempuran secara paksa.
- **Android / Desktop (Chrome/Edge):** Gunakan menu browser → *Install App / Tambahkan ke Layar Utama*.
- **iOS (Safari):** Ketuk tombol *Bagikan (Share)* → *Tambahkan ke Layar Utama*.
- **Pengujian Offline:** Buka DevTools → Application → Service Workers (pastikan status `activated`), lalu aktifkan `Offline` di tab Network dan muat ulang halaman.

## 6. Release Checklist & Rollback

### Release Checklist
1. Seluruh automated tests (`node --test tests/*.test.mjs`) lulus 100%.
2. Versi konsisten di `version.json`, `src/config/game.config.js`, `sw.js`, `CHANGELOG.md`, dan `ROADMAP.md`.
3. Tidak ada path absolut (`/`) pada HTML, CSS, JS, manifest, atau `sw.js`.
4. Tidak ada perubahan di luar folder `space-impact/`.

### Rollback Procedure
1. Kembalikan commit rilis sebelumnya pada branch deployment.
2. Pastikan `CACHE_NAME` pada `sw.js` dinaikkan atau dibedakan agar klien menarik aset versi stabil kembali tanpa menghapus `LocalStorage`.
