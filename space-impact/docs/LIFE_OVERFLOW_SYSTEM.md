# Life Overflow & Partial Reserve Life System — Space Impact: Reborn (v1.6.0)

- **Nyawa Default:** `5` (1 aktif + 4 cadangan 100%). **Maksimum:** `10` (termasuk nyawa aktif).
- **Rumus Overflow:** `overflowHP = max(0, currentHP + healingAmount - maxHP)`, `reservePercentage = (overflowHP / maxHP) * 100`.
- **Prioritas:** Isi HP aktif → isi cadangan parsial yang ada → bentuk cadangan baru hingga total 10 nyawa.
- **Respawn:** Menggunakan cadangan parsial terlebih dahulu (`hp = round(maxHP * pct / 100)`), mempertahankan nyawa penuh lainnya & invulnerability respawn.
- **Boss Rush Unit Swap:** Karena cadangan disimpan dalam persentase (`0..100`), pergantian dari unit `maxHP 100` ke `maxHP 150` mempertahankan cadangan `30%` (= `45 HP` saat respawn).
