# Arsitektur — Space Impact: Reborn

## Prinsip Utama

1. **Single Shared Engine, Dual Renderer**
   - Seluruh logika simulasi (game loop, delta time, input, movement, collision, spawning, state) berada di `src/core/`, `src/entities/`, dan `src/systems/`.
   - Renderer (`BaseRenderer` di v0.1.0; nantinya diperluas menjadi `ClassicRenderer` di v0.4.0 dan `ModernRenderer` di v0.7.0) hanya bertanggung jawab atas visualisasi.
2. **Data-Driven Configuration**
   - Parameter resolusi, kecepatan, cooldown, dan ukuran entitas disimpan di `src/config/game.config.js` agar mudah disesuaikan tanpa mengubah logika inti.
3. **Logical Resolution & Responsive Scaling**
   - Simulasi berjalan pada koordinat logis tetap `960 × 540` (rasio 16:9).
   - Canvas menyesuaikan ukuran kontainer secara proporsional dengan `devicePixelRatio` dibatasi (maksimal 2) untuk menjaga performa 60 FPS.
4. **Relative Paths**
   - Seluruh impor ES Module dan aset menggunakan relative path (`./`) agar proyek dapat dipindahkan ke subdirectory GitHub Pages (`/games/space-impact/`).

## Struktur Target Masa Depan

Modul tambahan yang akan dibuat secara bertahap pada versi berikutnya:
- `v0.2.0`: `CombatSystem.js`, `Boss.js`, `PowerUp.js`, `weapons.config.js`, `enemies.config.js`, `bosses.config.js`.
- `v0.3.0`: `StorageSystem.js`, `ScoreSystem.js`, `manifest.webmanifest`, `sw.js`, `src/ui/`.
- `v0.4.0+`: `ClassicRenderer.js`, `AudioSystem.js`, `LevelSystem.js`, `src/levels/classic/`.
- `v0.7.0+`: `ModernRenderer.js`, `Camera.js`, `src/levels/modern/`.
