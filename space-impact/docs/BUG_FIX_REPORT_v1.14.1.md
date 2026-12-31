# Bug Fix Report — v1.14.1 (Character Combat Stability & Universal Gameplay Integration)

## 1. Akar Penyebab Freeze saat Skill & Ultimate (Khususnya Thor)

- **Lokasi:** `src/core/GameEngine.js` (`onAbilityBossDamaged`) dan `src/systems/CombatSystem.js` (`handleProjectileHitBoss`).
- **Penyebab Teknis:** `Boss.takeDamage(dmg)` mengembalikan `boolean` (`true` jika boss kalah, `false` jika masih hidup) dan menandai perubahan fase melalui `boss._lastPhaseChanged`. Namun `onAbilityBossDamaged` di `GameEngine.js` memperlakukan hasil `boss.takeDamage(dmg)` sebagai objek `{ phaseChanged, defeated }`.
- **Dampak:** Ketika Skill atau Ultimate (misalnya Chain Lightning / Bifrost Thunderstorm Thor) mengalahkan boss, `res.defeated` bernilai `undefined` (falsy). Boss dihapus oleh `entities.cleanup()`, tetapi `boss:defeated` tidak pernah diterbitkan, `levelSystem.markBossDefeated()` tidak dipanggil, dan permainan soft-lock/freeze.
- **Perbaikan:**
  1. Menggunakan `const defeated = boss.takeDamage(dmg);` dan memeriksa `boss._lastPhaseChanged`.
  2. Menambahkan guard idempotent `boss._defeatedHandled = true` baik di `GameEngine.onAbilityBossDamaged` maupun `CombatSystem.handleProjectileHitBoss` untuk mencegah duplikasi event `boss:defeated`, XP, skor, atau unlock ketika Skill/Ultimate dan proyektil mengenai boss di tick yang sama.

## 2. Integrasi Universal v1.14.1

- **Universal Mid-Game Unit Selection:** `GameEngine.swapUnitUniversal()` + menu Jeda aktif di semua mode dengan isolasi aturan unlock (Campaign/Survival = koleksi permanen; Boss Rush = unlock sesi).
- **Universal Character Combat:** Seluruh 7 karakter aktif di semua mode dengan preservasi cooldown saat ganti unit.
- **Universal Boss Attack System:** `AdvancedBossAttackSystem` aktif pada semua mode Modern dengan cadence yang dibedakan (`8.0s` Standard/Campaign/Survival vs `5.0s` Advanced Boss Rush).
