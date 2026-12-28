# MASTER ROADMAP — v0.1.0 hingga v1.2.0
Urutan resmi historis yang disusun menjadi 20 tahap. Status sumber menunjukkan kelengkapan dokumentasi, bukan hasil audit code. Tidak menjalankan versi mana pun.

| No. | Versi | Milestone / prompt | Provenance |
|---:|---|---|---|
| 1 | v0.1.0 | [Core Game Engine](v0.1.0_prompt.md) | [REKONSTRUKSI SEBAGIAN] rencana fondasi awal dan keputusan workflow; teks prompt lengkap tidak tersedia sebagai sumber verbatim. |
| 2 | v0.2.0 | [Combat System](v0.2.0_prompt.md) | [REKONSTRUKSI] tidak ditemukan prompt mandiri utuh; berdasarkan roadmap dan ketentuan combat yang muncul kemudian. |
| 3 | v0.3.0 | [Application Foundation](v0.3.0_prompt.md) | [REKONSTRUKSI] roadmap dan keputusan PWA/lokal; prompt mandiri utuh belum ditemukan. |
| 4 | v0.4.0 | [Classic Visual Engine](v0.4.0_prompt.md) | [REKONSTRUKSI] keputusan gaya nostalgia dan arsitektur dual-renderer; rincian implementasi diisi secara editorial. |
| 5 | v0.5.0 | [Classic Campaign](v0.5.0_prompt.md) | [HISTORIS] 8 level dan 8 boss, penambahan lima dokumen; [REKONSTRUKSI] detail level/pola yang tidak ditemukan. |
| 6 | v0.6.0 | [Classic Complete](v0.6.0_prompt.md) | [HISTORIS] Classic lengkap dan patch audio sebelum v0.7.0; detail tambahan dikonsolidasi. |
| 7 | v0.7.0 | [Modern Planetary Campaign](v0.7.0_prompt.md) | [HISTORIS] ModernRenderer, 3 level, six-layer parallax, hazards, audio theme, progres Modern. |
| 8 | v0.7.1 | [Boss Encounter Improvement](v0.7.1_prompt.md) | [HISTORIS] audit sebelum patch dan keputusan hybrid boss engagement; angka timing merupakan target desain yang perlu diselaraskan dengan actual config. |
| 9 | v0.7.2 | [Modern Character & Boss Visual Enhancement](v0.7.2_prompt.md) | [HISTORIS] pengguna meminta karakter boss bukan bentuk biasa, dan pipeline aset native AI Nano Banana; dikonsolidasi dengan prompt tambahan. |
| 10 | v0.8.0 | [Galactic & Cosmic Campaign](v0.8.0_prompt.md) | [HISTORIS] chapter II–III level 4–9; tambahan haptic dan Power-Up UX digabungkan dari arahan user. |
| 11 | v0.8.1 | [Enemy Visual & Mobile Control Enhancement](v0.8.1_prompt.md) | [HISTORIS] audit user atas musuh poligon, tombol bom, joystick/touch drag; rekomendasi agent diarsipkan. |
| 12 | v0.9.0 | [Universal & Multiverse Campaign](v0.9.0_prompt.md) | [HISTORIS] level 10–15, final lima fase, galaxy map, escape, ending; scope terkonsolidasi. |
| 13 | v0.9.5 | [Release Candidate](v0.9.5_prompt.md) | [HISTORIS] 18 kombinasi, 40 achievement, RC; lingkup QA dan fitur final dikonsolidasikan. |
| 14 | v1.0.0 | [Stable Release](v1.0.0_prompt.md) | [HISTORIS] stabilisasi setelah RC; [REKONSTRUKSI] rincian release gate/branding dijadikan checklist. |
| 15 | v1.0.1 | [Score & History Enhancement](v1.0.1_prompt.md) | [HISTORIS] permintaan simpan skor dengan masukkan nama dan riwayat local browser; agent melaporkan push. |
| 16 | v1.1.0 | [Hangar & Ship Collection](v1.1.0_prompt.md) | [HISTORIS] user meminta pilihan pesawat berdasarkan unlock level; 11 ship dan 5 karakter direncanakan; karakter playable baru versi berikut. |
| 17 | v1.1.1 | [Playable Character Expansion](v1.1.1_prompt.md) | [HISTORIS] 5 karakter, modular combat identity; UAT fisik masih pending. |
| 18 | v1.1.2 | [Character Combat Enhancement](v1.1.2_prompt.md) | [HISTORIS] lima special skill, lima ultimate, tombol/haptic/audio, combat identity dan pengujian. |
| 19 | v1.1.3 | [Progression & Balancing](v1.1.3_prompt.md) | [HISTORIS] 16 unit, 6 tier, comparison, balance version, target parameter dikonsolidasikan; validasi dengan registry actual. |
| 20 | v1.2.0 | [Multiverse Collection Stable](v1.2.0_prompt.md) | [HISTORIS] akhir roadmap, freeze dan dokumentasi final; user melaporkan push. Hasil UAT/IP tidak tersedia. |

## Fase dan batas
- Foundation (v0.1.0–v0.4.0): engine, combat, app/persistensi, ClassicRenderer.
- Classic (v0.5.0–v0.6.0): 8 stage/boss, campaign/survival/rush, audio dan highscore.
- Modern (v0.7.0–v0.9.0): chapter I–V, hybrid boss trigger, aset original tematik, haptic/power-up/mobile dan map/escape.
- Release (v0.9.5–v1.0.0): 23 stage/boss, 18 kombinasi, 40 achievement, RC/stable.
- Collection (v1.0.1–v1.2.0): history nama/score, 11 ship + 5 character, 5 skill + 5 ultimate, 6 tier, comparison, balance version, freeze dan stable.

## Arsitektur dan prinsip lintas milestone
Satu engine; dua renderer, data-driven registries, logical canvas 960×540. Static HTML/CSS/JS ES Modules, WebAudio, localStorage/IndexedDB, no backend/CDN/runtime external AI, relative paths, scoped service worker. Mode/difficulty/progres terpisah; ID stabil; pause/background freeze, mobile multitouch, tombol BOM dan aksesibilitas.
- Campaign: 8 Classic + 15 Modern stage. Setiap mode visual punya Campaign, Survival, Boss Rush dan 3 difficulty → 18 score groups.
- Modern chapter I level 1–3, II 4–6, III 7–9, IV 10–12, V 13–15. Final 5-phase, escape, cinematic, galaxy map. Urutan ancaman meningkat.
- Timeline patch: v0.6.0 audio unlock; v0.7.1 hybrid spawn; v0.7.2 aset boss; v0.8.0 level/haptics/power-up; v0.8.1 musuh/controls; v1.0.1 score and history.
- Collection unlock hanya completion campaign, any difficulty, retroaktif; final memerlukan escape clear. Stable IDs, selectedUnitId/run snapshot, balanceVersion.

## Laporan pengujian terdahulu (tidak diverifikasi)
| Milestone | Laporan agent |
|---|---|
|v0.6.0/patch audio|25/25|
|v0.9.5|53/53|
|v1.0.1|60/60, 3 baru, commit e0cceb9|
|v1.1.0|63/63, 3 baru|
|v1.1.1|66/66, 3 baru; 490 ms|
|v1.1.2|72/72, 6 baru; 511 ms|
|v1.1.3|75/75, 3 baru; 532 ms|
|v1.2.0|dokumen dan tes v120 dilaporkan dibuat, jumlah pass tidak tersedia; user melaporkan push|
Milestone lain tidak memiliki jumlah pengujian yang cukup dalam sumber arsip. Jangan interpolasi angka.

## Keputusan release
1. Technical automated check — PASS hanya dengan output actual.
2. Manual browser, physical mobile/PWA/offline — PENDING bila belum diuji.
3. Asset rights review — PENDING bila belum dinilai; referensi pihak ketiga bukan izin reproduksi/distribusi.
4. Production push hanya user approve. User melaporkan v1.2.0 telah dipush; **akhir roadmap historis**. Future roadmap terpisah dan tidak disetujui otomatis.
