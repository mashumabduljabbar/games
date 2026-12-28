# Responsive Design & Auto Rotation — Space Impact: Reborn (`v1.2.3`)

- **Logical Resolution:** Tetap `960 × 540` (aspect-ratio preserving, tanpa stretching/clipping, tanpa CSS transform rotate pada canvas).
- **OrientationSystem (`src/systems/OrientationSystem.js`):**
  - Mendeteksi orientasi aktual via `visualViewport` / `innerWidth` & `innerHeight`.
  - Menerapkan class `body.is-portrait`, `body.is-landscape`, `body.is-fullscreen`, `body.is-standalone`.
  - Memanggil `inputSystem.reset()` dan `renderer.resize()` saat orientasi berubah tanpa mereset kondisi permainan.
- **Portrait Mode:** Arena di atas, kontrol sentuh di bawah, rekomendasi putar ke Landscape (`#portrait-rotate-hint`) non-blocking.
- **Landscape Mobile (`max-height: 540px`):** Arena maksimal (`100dvh - 40px`), kontrol overlay kiri/kanan, `overflow: hidden`, dan `env(safe-area-inset-*)`.
- **PWA Manifest:** `"orientation": "any"` agar tidak mengunci orientasi secara paksa.
