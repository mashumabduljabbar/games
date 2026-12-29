# Responsive Design & Auto Rotation — Space Impact: Reborn (`v1.2.3`)

- **Logical Resolution:** Tetap `960 × 540` (aspect-ratio preserving, tanpa stretching/clipping, tanpa CSS transform rotate pada canvas).
- **OrientationSystem (`src/systems/OrientationSystem.js`):**
  - Mendeteksi orientasi aktual via `visualViewport` / `innerWidth` & `innerHeight`.
  - Menerapkan class `body.is-portrait`, `body.is-landscape`, `body.is-fullscreen`, `body.is-standalone`.
  - Memanggil `inputSystem.reset()` dan `renderer.resize()` saat orientasi berubah tanpa mereset kondisi permainan.
- **Portrait Mode:** Arena di atas, kontrol sentuh di bawah, rekomendasi putar ke Landscape (`#portrait-rotate-hint`) non-blocking.
- **Landscape Mobile (`max-height: 540px`):** Arena maksimal (`100dvh - 40px`), kontrol overlay kiri/kanan, `overflow: hidden`, dan `env(safe-area-inset-*)`.
- **PWA Manifest:** `"orientation": "any"` agar tidak mengunci orientasi secara paksa.

---

## Pembaruan v1.2.5 — Anti-Zoom, Safe Area & Floating Controls
- `TouchGestureGuard` mencegah pinch-to-zoom, double-tap zoom, scroll/overscroll, seleksi teks, drag gambar, dan context menu di area gameplay tanpa memblokir scroll vertikal pada modal/menu (`.menu-card`, `.ios-install-card`).
- Input teks/select pada layar mobile (`<= 960px`) menggunakan `font-size: 16px` untuk mencegah auto-zoom iOS Safari.
- Mempertahankan uniform scaling aspect ratio `960×540` dari v1.2.4 tanpa stretching dan tanpa reset game state saat orientasi berubah.
