# Unit Upgrade System — Space Impact: Reborn (v1.4.0)

## Aturan Mode
- **Modern Campaign & Modern Survival:** Upgrade permanen aktif (diterapkan di `GameEngine.setSessionOptions()` di atas base stats dan dibatasi `FINAL_STAT_CAPS`).
- **Classic Mode (Campaign, Survival, Boss Rush):** Upgrade permanen **tidak** berlaku.
- **Modern Boss Rush:** Menggunakan base stats sesuai `UnitRegistry`, mempertahankan Independent Unlock per sesi & Pause Menu swap.

## Syarat & Batas Level Pilot
- Unit harus terbuka permanen di Campaign.
- Level Pilot 1–9 → Maks Upgrade Lv 3.
- Level Pilot 10–19 → Maks Upgrade Lv 5.
- Level Pilot 20–39 → Maks Upgrade Lv 7.
- Level Pilot 40+ → Maks Upgrade Lv 10.

## Reset Upgrade
- Refund **75% Galactic Credits** dari biaya aktual yang pernah dibelanjakan pada unit tersebut (`spentCredits`), dan **0% Cosmic Crystal**.
- State upgrade & `spentCredits` di-nolkan sebelum kredit refund ditambahkan untuk mencegah eksploitasi reset ganda.
