# PWA Update Management System — Space Impact: Reborn (v1.7.0)

## Penyebab Bug Sebelumnya
Pada versi sebelumnya, tombol `#btn-check-update` di menu Pengaturan hanya memanggil `registration.update()` dan menampilkan teks status; tombol `#btn-apply-update` hanya ada di banner atas yang muncul bila `registration.waiting` kebetulan aktif saat boot.

## Mekanisme Baru (`src/systems/UpdateSystem.js`)
1. **Check Update:** Fetch `./version.json?t=<timestamp>` dengan `cache: 'no-store'` + perbandingan semantik (`compareSemver`), menangani offline, timeout, HTTP error, dan JSON tidak valid.
2. **Apply Update:** Memastikan gameplay tidak sedang aktif, menyimpan progres (`storage.save()`), memanggil `registration.update()`, mengirim `SKIP_WAITING` ke worker baru, dan melakukan reload tepat **satu kali** (`_reloading` lock mencegah reload loop).
3. **Proteksi Data:** Tidak pernah menghapus `LocalStorage` maupun `IndexedDB`; hanya cache Service Worker usang di namespace `space-impact-cache-*` yang dibersihkan.
