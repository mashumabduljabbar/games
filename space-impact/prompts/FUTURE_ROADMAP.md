# FUTURE ROADMAP — Usulan setelah v1.2.0
Status: **OPSIONAL / BELUM DISETUJUI**. [REKONSTRUKSI] Perincian acceptance berikut editorial; daftar versi adalah rencana lanjutan historis yang diarsipkan. Tidak mengimplementasikan fitur. Jangan otomatis menambah roadmap jika user hanya meminta maintenance.

| Versi | Nama / fokus | Lingkup | Exit gate |
|---|---|---|---|
|v1.2.1|Bug Fix & UAT|Validasi mobile nyata, score persist, boss warning, lock, audio/haptic, IP review status|P0/P1 ditutup dan bukti UAT aktual|
|v1.2.2|Performance Optimization|Frame pacing, object pooling, asset compression, low-end devices, memory stress|ukuran/fps/memory before/after dengan perangkat dan metode|
|v1.2.3|PWA Reliability|Manual check update, offline recovery, version display, save safety, scoped SW, install flow|uji update online→offline dan rollback tanpa kehilangan data|
|v1.3.0|XP & Rank|XP bertahap lokal, rank, milestone, feedback; idempotent|XP/reward tidak ganda, migration test|
|v1.4.0|Unit Upgrade System|upgrade opsional berbasis progression lokal, cap, biaya in-game nonmonetary, reset/compare|semua unit viable, no pay-to-win, balance version|
|v1.5.0|Missions & Challenges|misi harian/mingguan offline, local device time dan rollback guard; tanpa klaim anti-cheat sempurna|reset boundaries, resume, reward once, offline|
|v1.6.0|Advanced Combat|combo, critical, damage budget/telegraph, modifier interactions dan difficulty|simulasi/regresi, no skip boss|
|v1.7.0|Customization|skin/palette/trail/ship cosmetics original, profile, aksesibilitas|visual readability, no unintended stats|
|v1.8.0|Expansion|chapter/level/boss dan unit original baru, lore berbeda, reuse pipeline|scope disetujui, original/authorized assets, full playthrough|
|v1.9.0|2.0 Release Candidate|freeze, cross-device QA, performance, migrations, evidence and rollback|P0/P1=0, test pass, UAT/IP gate yang jelas|
|v2.0.0|Stable Release|release notes, compatibility, PWA, docs, rollback dan tag setelah approval|seluruh gate yang diperlukan terbukti|

## Prioritas yang direkomendasikan
Selesaikan UAT v1.2.0 dulu. Tangani patch v1.2.1–v1.2.3 sesuai temuan sebelum XP. Tidak perlu mengejar versi baru tanpa alasan. GitHub Pages tetap host utama, tidak perlu backend. Leaderboard global, account sync, anti-cheat kuat dan real-time multiplayer tidak dapat dijanjikan dengan storage lokal saja; jika diminta nanti perlu keputusan arsitektur terpisah. Tidak mengubah koleksi/progres lama.
## Template persetujuan tiap versi
- Baseline dan bug/goal yang dikonfirmasi, out-of-scope, desain, migration, asset provenance.
- Acceptance tests serta manual UAT, rollback, changelog, STOP setelah laporan.
- Jangan push/deploy tanpa persetujuan. Jika belum ada hak atas aset pihak ketiga, buat desain original dan nama yang berbeda untuk rilis publik.
