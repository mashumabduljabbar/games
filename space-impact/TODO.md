# TODO — v1.0.0 (Stable Release)

## Checkpoint A — Final Bug Audit & Feature Freeze
- [x] Verifikasi baseline `v0.9.5` (53/53 tests) dan audit bug P0/P1/P2
- [x] Terapkan feature freeze tanpa menambah fitur di luar roadmap

## Checkpoint B — Branding, PWA Icon Suite & Manifest
- [x] Generate 12 ukuran ikon PWA (`16`–`512` px + maskable safe zone) di `assets/icons/`
- [x] Perbarui `manifest.webmanifest` (`id: "./"`, relative paths) & favicon/apple-touch-icon di `index.html`

## Checkpoint C — Hardening, UI Polish & Version Sync
- [x] Hardening `StorageSystem.importJSON()` dengan validasi ukuran/tipe & rollback otomatis
- [x] Sanitasi XSS (`escapeHtml`) pada nama pemain & nama file ekspor bertanggal (`space-impact-backup-YYYY-MM-DD.json`)
- [x] Tambahkan `🚪 Keluar Aplikasi` & info Privasi/Non-Afiliasi di halaman *Tentang Game*
- [x] Sinkronisasi `1.0.0` pada `version.json`, `src/config/game.config.js`, dan `sw.js` (`space-impact-cache-v1.0.0`)

## Checkpoint D — Final Testing & Release Documentation
- [x] Tambah `tests/v100-release.test.mjs` dan verifikasi **56/56 automated tests lulus**
- [x] Verifikasi HTTP subdirectory (`/space-impact/`) → semua aset inti `HTTP 200`
- [x] Buat `docs/RELEASE_NOTES_v1.0.0.md`, `docs/PRIVACY.md`, `docs/UAT_CHECKLIST.md`, `docs/MAINTENANCE_GUIDE.md` dan perbarui `ROADMAP.md`, `CHANGELOG.md`, `docs/TESTING.md`, `README.md`

---

## v1.2.5 — iOS Installation, Anti-Zoom & Floating Analog Joystick
- [x] Universal PWA Install Button & iOS/iPadOS Interactive Visual Guide
- [x] Anti-Accidental Zoom (`TouchGestureGuard` + CSS `touch-action` + input `16px`)
- [x] Floating Analog Joystick 360° + Deadzone + Preview Kontrol
- [x] Automated Tests (`v125-pwa-installation`, `v125-touch-gestures`, `v125-floating-joystick`) — 29/29 suites lulus
- [ ] UAT Fisik iPhone / iPad (**PENDING UAT**)
