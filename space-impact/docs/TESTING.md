# Pengujian — Space Impact: Reborn (v1.0.0 — Stable Release)

Lihat catatan rilis di [docs/RELEASE_NOTES_v1.0.0.md](RELEASE_NOTES_v1.0.0.md), laporan RC di [docs/RC_TEST_REPORT.md](RC_TEST_REPORT.md), daftar keterbatasan di [docs/KNOWN_ISSUES.md](KNOWN_ISSUES.md), dan panduan UAT perangkat fisik di [docs/UAT_CHECKLIST.md](UAT_CHECKLIST.md).

- **Automated Tests (`node --test tests/*.test.mjs`)**: **56/56 lulus (`0 fail`)** dalam `~465 ms`.
- **HTTP Subdirectory Check (`/space-impact/`)**: `index.html`, `manifest.webmanifest`, `sw.js`, `version.json`, `icon-192.png`, `icon-512.png` → seluruhnya `HTTP 200`.
- **Bug P0 / P1:** **0**.
- **Physical Device UAT (Android / iOS / Desktop PWA):** `PENDING USER VERIFICATION`.

---

## Hasil Pengujian v1.2.5 (2026-12-29)
- **Automated Test Suites:** **29/29 test suites LULUS** (termasuk 3 suite baru v1.2.5):
  - `tests/v125-pwa-installation.test.mjs` — 3/3 LULUS (Android/Desktop `beforeinstallprompt`, iOS visual guide modal, standalone detection & manifest audit).
  - `tests/v125-touch-gestures.test.mjs` — 2/2 LULUS (anti-pinch, anti-double-tap, anti-contextmenu, CSS `touch-action` & 16px input).
  - `tests/v125-floating-joystick.test.mjs` — 2/2 LULUS (360° normalized vector, deadzone, diagonal cap, multitouch fire/bomb/skill, pointer cancel cleanup).
- **UAT Perangkat Fisik iPhone / iPad:** **PENDING UAT** (belum diuji langsung pada perangkat fisik iOS).
