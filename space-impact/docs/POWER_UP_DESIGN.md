# Power-Up Design Document — Space Impact: Reborn (v0.8.0)

Seluruh power-up didefinisikan secara data-driven di `src/config/weapons.config.js` dan ditampilkan pada panduan dinamis di menu **Cara Bermain**.

| Kode | Nama | Kategori | Efek & Nilai Aktual | Aturan Stacking / Refresh | Aset Modern |
|---|---|---|---|---|---|
| `DS` | Double Shot | Senjata | 2 peluru sejajar | Ganti senjata aktif | `assets/modern/powerups/double-shot.png` |
| `TS` | Triple Shot | Senjata | 3 arah tembakan | Ganti senjata aktif | `assets/modern/powerups/triple-shot.png` |
| `PC` | Plasma Cannon | Senjata | Damage tinggi (28) | Ganti senjata aktif | `assets/modern/powerups/plasma-cannon.png` |
| `HM` | Homing Missile | Senjata | Rudal pelacak target | Ganti senjata aktif | `assets/modern/powerups/homing-missile.png` |
| `LB` | Laser Beam | Senjata | Laser menembus musuh | Ganti senjata aktif | `assets/modern/powerups/laser-beam.png` |
| `MB` | Mega Bomb | Amunisi | +1 bom (maks 3) | Tambah hingga maks | `assets/modern/powerups/mega-bomb.png` |
| `SH` | Energy Shield | Perisai | Serap 1 serangan (12 dtk) | Refresh durasi | `assets/modern/powerups/shield.png` |
| `HP` | Pemulihan HP | Pemulihan | +35 HP (maks 100 HP) | Instan (lapor nilai aktual) | `assets/modern/powerups/health.png` |
| `1UP` | Nyawa Tambahan | Nyawa | +1 nyawa (maks 5) | Instan | `assets/modern/powerups/extra-life.png` |
| `RF` | Rapid Fire | Buff | Cooldown 0.6× (12 dtk) | Refresh durasi | `assets/modern/powerups/rapid-fire.png` |
| `SB` | Speed Boost | Buff | Kecepatan 1.35× (12 dtk) | Refresh durasi | `assets/modern/powerups/speed-boost.png` |
| `X2` | Pengali Skor 2x | Skor | Skor ×2 (15 dtk) | Refresh durasi | `assets/modern/powerups/score-multiplier.png` |
