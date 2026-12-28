# Mobile Controls Guide — Space Impact: Reborn (v0.8.1)

## 1. Tiga Skema Kontrol Mobile (`src/systems/InputSystem.js`)
1. **D-Pad (`dpad` — default Classic Mobile)**: 4 tombol arah dengan normalisasi kecepatan diagonal dan dukungan multitouch.
2. **Virtual Joystick (`joystick`)**: Stick analog dengan dead zone `0.15`, radius maksimum `42px`, skala sensitivitas, dan kembali netral otomatis saat dilepas.
3. **Touch Drag (`drag`)**: Geser jari relatif pada area canvas untuk menggerakkan pesawat tanpa teleportasi, tetap kompatibel dengan tombol `TEMBAK` dan `BOM` secara multitouch.

## 2. Tombol Aksi & Kustomisasi
- **Tombol `BOM` (`#btn-bomb`)**: Menampilkan badge jumlah amunisi aktual (`×3`, `×2`, `×1`, `×0`), otomatis nonaktif & redup saat amunisi `0`, serta *edge-triggered* (menahan tombol hanya mengaktifkan 1 bom).
- **Tembak Otomatis (`Auto-Fire`)**: Aktif hanya selama pertempuran berlangsung (otomatis berhenti saat Intro, Boss Warning, Warp Jump, Level Complete, dan Pause).
- **Kustomisasi di Pengaturan**: Metode Kontrol, Posisi Kontrol (Normal / Tukar Kiri-Kanan), Sensitivitas (`0.5–2.0`), Ukuran Tombol (`Kecil`/`Normal`/`Besar`), Opasitas (`30–100%`), dan `Reset Pengaturan Kontrol` (tanpa menghapus skor atau progres).
