# Browser Compatibility — Space Impact: Reborn `v1.2.0`

| Platform / Browser | Status | Catatan Feature Detection |
|---|---|---|
| **Chrome / Edge Desktop** | Supported (Automated / Static Verified) | Canvas 2D, ES Modules, Web Audio, Service Worker, PWA Install. |
| **Firefox Desktop** | Supported (Graceful Fallback) | Tidak memiliki native PWA install prompt; offline & Web Audio berjalan. |
| **Chrome Android** | Pending Physical UAT | Mendukung Pointer Events, Multitouch, Vibration API (Haptic), PWA Install. |
| **Safari iOS / iPadOS** | Pending Physical UAT | Add to Home Screen manual; Vibration API tidak didukung (otomatis fallback visual/audio). |

---

## Pembaruan v1.2.5 — Kompatibilitas iOS/iPadOS & PWA
- **Android Chrome & Desktop Chromium:** Mendukung `beforeinstallprompt` native dan event `appinstalled`.
- **iPhone & iPad Safari:** Tidak mendukung `beforeinstallprompt`; aplikasi menampilkan modal panduan visual 4 langkah (`#ios-install-modal`) dengan ilustrasi ikon Bagikan & Tambah ke Layar Utama.
- **Keterbatasan iOS:** Instalasi PWA di iOS hanya dapat diselesaikan secara manual oleh pengguna melalui menu Bagikan Safari. Pengujian pada perangkat iPhone fisik tercatat sebagai **PENDING UAT**.
