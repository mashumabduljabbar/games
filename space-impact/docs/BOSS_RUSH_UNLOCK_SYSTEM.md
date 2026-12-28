# Boss Rush Independent Unlock System (`v1.2.1`)

Sistem unlock khusus **Modern Boss Rush** yang 100% terpisah dari progres **Campaign** dan **Survival**:

- **Sesi Baru:** Selalu dimulai dengan pesawat default (`starfighter_default`).
- **Urutan Unlock (`BOSS_RUSH_UNLOCK_MAP`):**
  - Boss 1–13 dikalahkan: membuka unit koleksi Modern satu per satu secara berurutan.
  - Boss 14 dikalahkan: membuka `kang-conqueror` dan `god-emperor-doom`.
  - Boss 15 dikalahkan: menyelesaikan Modern Boss Rush.
- **Anti-Exploit & Konversi HP:**
  - Pergantian unit hanya diizinkan pada *safe swap window* (transisi 5 detik setelah boss dikalahkan).
  - HP dikonversi berdasarkan persentase (`Math.round(newMaxHp * (oldHp / oldMaxHp))`).
  - Nyawa, bom/Ultimate, weapon, buff aktif, serta sisa cooldown Special Skill tetap dipertahankan (tidak ter-reset).
- **Classic Boss Rush:** Tidak terpengaruh.
