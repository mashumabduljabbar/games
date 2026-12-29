# Economy & Balancing Simulation — Space Impact: Reborn (v1.4.0)

## Ringkasan Simulasi 16 Unit (Base vs Menengah Lv 5 vs Maks Lv 10)
- **Starfighter Mk.I (Baseline 1.00×):**
  - Base: HP 100 (`1.00×`), Attack `1.00×`, Fire Rate `1.00×`, Speed `1.00×`, Defense `1.00×` — tetap layak menyelesaikan Campaign.
  - Upgrade Lv 5: HP 115 (`1.15×`), Attack `1.125×`, Fire Rate `1.10×`, Speed `1.075×`, Defense `1.10×` (+23,75% DPS efektif).
  - Upgrade Lv 10: HP 130 (`1.30×`), Attack `1.25×`, Fire Rate `1.20×`, Speed `1.15×`, Defense `1.20×` (+50% DPS efektif, tetap jauh di bawah `FINAL_STAT_CAPS`).
- **Unit Tier Tertinggi (God Emperor Doom / Cosmic Tier):**
  - Dibatasi secara tegas oleh `FINAL_STAT_CAPS` (`HP ≤ 2.0×`, `Attack ≤ 1.85×`, `FireRate ≤ 1.75×`, `Speed ≤ 1.55×`, `Defense ≤ 1.75×`) sehingga tidak mungkin terjadi instant boss kill, zero fire interval, atau infinite shield.
- **Laju Perolehan Ekonomi:**
  - 1 sesi Modern Campaign rata-rata menghasilkan ~400–900 Credits + 0–2 Crystal; mencapai Lv 10 penuh pada 1 atribut (13.750 Credits, 9 Crystal) membutuhkan ~15–20 sesi aktif atau kombinasi Campaign + Survival + Achievement.
- *Catatan:* Hasil ini adalah simulasi matematis & automated test; validasi rasa permainan nyata tetap memerlukan **Physical Device UAT**.
