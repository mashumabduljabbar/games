# Life Overflow System — Space Impact: Reborn (v1.8.0 P0 Correction)

- **Nyawa Default:** `5`. **Maksimum:** `10` (termasuk nyawa aktif).
- **Rumus Conservation of Health:**
  ```javascript
  let totalHP = currentHP + healingAmount;
  while (totalHP > maxHP && lives < 10) {
    totalHP -= maxHP;
    lives++;
  }
  currentHP = Math.min(totalHP, maxHP);
  ```
- **Invariant:** `totalHealthCapacity = currentHP + (lives - 1) * maxHP` selalu bertambah tepat sebesar `healingAmount` selama belum mencapai batas 10 nyawa penuh.
- **1UP:** Menambah `+1` nyawa penuh tanpa mengubah HP aktif (maks 10).
