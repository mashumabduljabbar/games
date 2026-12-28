# Final Boss & Battleworld Escape Design (v0.9.0)

## 1. God Emperor Doom (`modern_15` — Level 15 Battleworld)
- **HP:** `3000` | **Skor:** `25000` | **Durasi Perjalanan:** `225s` min / `300s` max
- **5 Fase Pertarungan:**
  1. **Fase 1 (100–80%):** `aimed` cosmic blast, `fireInterval: 1.0s`
  2. **Fase 2 (80–60%):** `spread3` + `gravity_well`, `fireInterval: 0.88s`
  3. **Fase 3 (60–40%):** `wave` + `shadow_portal`, `fireInterval: 0.78s`
  4. **Fase 4 (40–20%):** `burst` + `frost_wave` (temporal slow), `fireInterval: 0.68s`
  5. **Fase 5 (20–0%):** `spread5` maksimum + `gravity_well`, `fireInterval: 0.56s`

## 2. Battleworld Escape Sequence (`ENCOUNTER_STATES.ESCAPE_SEQUENCE`)
- Dimulai otomatis setelah HP Doom mencapai `0` (bukan langsung Victory).
- Durasi: **Mudah `25s`**, **Normal `35s`**, **Sulit `45s`**.
- `GameEngine.escapeSnapshot` menyimpan HP, nyawa, bom, senjata, dan skor saat pelarian dimulai; jika pemain kalah saat pelarian, `GameEngine.retryEscape()` mengulang pelarian dari snapshot tanpa mengulang pertarungan Doom dan tanpa menggandakan skor.
