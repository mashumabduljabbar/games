# Mission System — Space Impact: Reborn (v1.5.0)

- **Arsitektur:** `CalendarSystem` (periode & seeded PRNG) + `missions.config.js` (registry) + `MissionSystem` (progres, klaim, inbox, login, riwayat) + `StorageSystem.data.missions`.
- **Lifecycle:** `active` → `in_progress` → `completed` → `claimed` (atau `expired` dengan arsip otomatis ke `unclaimedInbox` bila sudah selesai namun belum diklaim).
- **Kompatibilitas Progres:** Misi harian yang membutuhkan Special Skill / Ultimate karakter hanya dipilih apabila pemain sudah membuka minimal 1 karakter di Hangar.
