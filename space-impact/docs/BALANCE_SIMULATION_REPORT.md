# Balance Simulation Report — Space Impact: Reborn (`v1.1.3`)

**Catatan Metodologi:** Simulasi matematis deterministik berdasarkan konfigurasi aktual `src/config/ships.config.js` dan `src/config/character-combat.config.js` (terpisah dari pengujian gameplay manusia).

## 1. Ringkasan Evaluasi
- **Reborn Fighter (`starfighter_default`) Viability:** Baseline `100 HP`, `260 px/s`, `1.0× ATK/FR/DEF` — terverifikasi melalui automated campaign simulation dapat menyelesaikan level dan mengalahkan boss tanpa memerlukan unit tier tinggi.
- **Trade-off Identitas:**
  - `Titan Gunship` memiliki Max HP tertinggi (`150 HP`, `DEF 125%`) dengan trade-off kecepatan paling rendah (`95%`).
  - `TVA Chrono Craft` & `Captain Marvel` memiliki mobilitas tertinggi (`122%` / `120%`).
  - `God Emperor Doom` memiliki profil all-rounder tertinggi (`145 HP`, `125% ATK`, `130% DEF`), namun tetap menerima `~77%` incoming damage (tidak invincible) dan tidak dapat melewati boss phase secara instan.
- **Guardrail Caps:** Seluruh 16 unit berada di bawah batas aman (`Speed ≤ 1.8×`, `Damage ≤ 2.5×`, `Fire Rate ≤ 2.0×`, `Defense ≤ 1.6×`).
