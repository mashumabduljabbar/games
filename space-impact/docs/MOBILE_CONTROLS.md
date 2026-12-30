# Mobile Controls Guide — Space Impact: Reborn (v0.8.1)

## 1. Tiga Skema Kontrol Mobile (`src/systems/InputSystem.js`)
1. **D-Pad (`dpad` — default Classic Mobile)**: 4 tombol arah dengan normalisasi kecepatan diagonal dan dukungan multitouch.
2. **Virtual Joystick (`joystick`)**: Stick analog dengan dead zone `0.15`, radius maksimum `42px`, skala sensitivitas, dan kembali netral otomatis saat dilepas.
3. **Touch Drag (`drag`)**: Geser jari relatif pada area canvas untuk menggerakkan pesawat tanpa teleportasi, tetap kompatibel dengan tombol `TEMBAK` dan `BOM` secara multitouch.

## 2. Tombol Aksi & Kustomisasi
- **Tombol `BOM` (`#btn-bomb`)**: Menampilkan badge jumlah amunisi aktual (`×3`, `×2`, `×1`, `×0`), otomatis nonaktif & redup saat amunisi `0`, serta *edge-triggered* (menahan tombol hanya mengaktifkan 1 bom).
- **Tembak Otomatis (`Auto-Fire`)**: Aktif hanya selama pertempuran berlangsung (otomatis berhenti saat Intro, Boss Warning, Warp Jump, Level Complete, dan Pause).
- **Kustomisasi di Pengaturan**: Metode Kontrol, Posisi Kontrol (Normal / Tukar Kiri-Kanan), Sensitivitas (`0.5–2.0`), Ukuran Tombol (`Kecil`/`Normal`/`Besar`), Opasitas (`30–100%`), dan `Reset Pengaturan Kontrol` (tanpa menghapus skor atau progres).

---

## Pembaruan v1.2.5 — Floating Analog Joystick & Anti-Accidental Zoom
- **4 Skema Kontrol Mobile:** `D-Pad`, `Fixed Virtual Joystick`, `Floating Analog Joystick (Rekomendasi Modern)`, dan `Touch Drag / Swipe`.
- **Floating Analog Joystick:** Muncul di lokasi sentuhan awal pada area gerak kiri (atau kanan untuk *left-handed*), mendukung pergerakan 360° dengan normalisasi diagonal (`magnitude <= 1.0`), *deadzone* (5%–25%, default 10%), sensitivitas (0.5–2.0), ukuran diameter 100/120/140px, opasitas, dan tombol **👁 Preview Kontrol**.
- **Multitouch Independen:** Pointer ID joystick terpisah dari tombol `TEMBAK`, `BOM`, dan `SKILL`, serta dibersihkan otomatis saat `pointerup`, `pointercancel`, `lostpointercapture`, `blur`, `visibilitychange`, rotasi, dan jeda.
- **Auto Fire:** Tetap independen dan dapat dikombinasikan dengan semua skema kontrol.


---

## Pembaruan v1.12.2 — Immersive Gameplay Root & Full-Viewport Overlay Controls
- **Deteksi Multi-Signal (`syncMobileDeviceClasses`):** Menggabungkan `navigator.maxTouchPoints`, `ontouchstart`, `(pointer: coarse)`, `(hover: none)`, tinggi viewport, dan preferensi pengguna (`touchControls`), tidak lagi hanya bergantung pada `max-width`.
- **Overlay di Dalam Gameplay Root (`100vw × 100dvh`):** Saat `PLAYING`/`PAUSED` di landscape, Circular D-Pad / Virtual Joystick berada di kiri bawah arena, `SKILL`/`BOM`/`TEMBAK` berada di kanan bawah arena, dan toolbar ringkas (`Jeda`, `Fullscreen`, `Orientation Lock`) berada di kanan atas arena tanpa panel terpisah di bawah canvas dan tanpa vertical/horizontal scroll.
