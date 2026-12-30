# Shield VFX Design & Combat Balancing (v1.12.3)

## 12 Aset PNG Shield VFX (`assets/modern/vfx/shields/`)
Seluruh 12 aset PNG RGBA transparan dari paket `Space_Impact_v1.12.3_Shield_VFX_Pack` telah diintegrasikan ke `MODERN_ASSETS_MANIFEST.shields`, `AssetPreloader`, `sw.js` (`space-impact-cache-v1.12.3`), dan `ShieldVfxSystem`:
- **Player Shield (6 PNG):** `shield_energy_surface.png`, `shield_hex_pattern.png`, `shield_activation.png`, `shield_impact.png`, `shield_break.png`, `shield_regeneration.png`.
- **Thematic Boss Shield (6 PNG):** `shield_ice.png`, `shield_fire.png`, `shield_cosmic.png`, `shield_mechanical.png`, `shield_temporal.png`, `shield_reality.png`.

## Mekanisme & UX
- **Proporsi Per-Unit:** Pesawat menggunakan perisai horizontal (`rx > ry`), karakter humanoid menggunakan perisai vertikal (`ry > rx`).
- **Durasi & HUD:** Indikator `🛡️ SHIELD Xs` dengan progress bar durasi dan peringatan `≤ 3 dtk` dipindahkan ke kiri atas di bawah HP bar agar tidak tertutup Circular D-Pad / Joystick / TEMBAK / BOM.
- **Boss Shield:** Hanya aktif dan memblokir damage ketika `boss.isShieldActive()` eksplisit bernilai `true` (terpisah dari aura dekoratif boss).
