# SPACE IMPACT: REBORN — Ship Asset Completion, Character Rename & Earlier Unlock
## Addendum v1.10.4 atau patch v1.10.5 jika v1.10.4 sudah dirilis

### 1. Baseline dan scope
Baca AGENTS.md, ROADMAP.md, TODO.md, CHANGELOG.md, prompt v1.10.3 dan v1.10.4, dokumentasi aset, Hangar, progression dan testing. Audit versi aktual, registry unit/boss, HangarSystem, StorageSystem, progression, renderer, PWA dan mode selection. Jika v1.10.4 sedang dikerjakan, jadikan addendum ini bagian v1.10.4; jika sudah dirilis, gunakan v1.10.5 atau patch berikutnya. Override aturan unlock lama, tambahkan 3 aset, dan terapkan rename label karakter terbaru sesuai bagian 3A. Jangan rollback atau menghilangkan patch sebelumnya.

### 2. Tiga sprite pesawat
Ekstrak paket ke space-impact/asset-import-ship-unlock/Space_Impact_Ship_Completion_Unlock_Pack/. Baca manifest.json dan PREVIEW.jpg. Gunakan 3 PNG RGBA dalam sprites/ (tidak perlu Nano Banana). Cocokkan ID dan spritePath aktual; jangan membuat unit baru.

| Slot | Aset | Tema | Unlock pesawat tetap (audit aktual) |
|---|---|---|---|
| Nexus Phantom | nexus-phantom.png | Stealth interceptor, ungu/cyan | Selesaikan Modern Lv 16 — The Fractured Nexus |
| Omega Dreadnought | omega-dreadnought.png | Heavy assault, emas/gunmetal | Selesaikan Modern Lv 17 — The Machine Dominion |
| Eternity Interceptor | eternity-interceptor.png | Temporal fighter, teal/silver | Selesaikan Modern Lv 18 — The Eternity Rift |

Validasi dimensi, alpha, hash. Orientasi RIGHT, fit-contain proporsional tanpa stretch di Hangar, gameplay, comparison, pause, workshop dan kosmetik. Locked preview tetap jelas, bukan ikon generik jika file valid. Daftarkan path relatif dan preload/precache. Pertahankan hitbox, statistik, skill dan DPS; sesuaikan muzzle offset visual bila perlu. Jangan mengganti aset pesawat/karakter lain yang sudah sesuai. Jangan gunakan preview sebagai sprite. Paket ini tidak memuat sprite franchise; aset karakter alternatif v1.10.4 hanya digunakan jika sudah disetujui pengguna.

### 3. Aturan unlock karakter lebih awal — OVERRIDE tabel lama
Gunakan stable unit IDs lama; nama tabel adalah identifikasi slot dan target label pengguna. Verifikasi Hela berada pada slot 5 di registry aktual. Usulan urutan progres satu karakter per boss:
| Slot existing | Label target pengguna | Unlock setelah defeat | Dapat dipilih mulai |
|---|---|---|---|
| Thor | Thor | Boss 4 (sebelum Hela) | Boss/Level 5 — Hela |
| Iron Man Mark 85/46 | Iron Man Mark 46 | Boss 5 — Hela | Boss/Level 6 |
| Captain Marvel | Captain Marvel | Boss 6 | Boss/Level 7 |
| Kang the Conqueror | Kang the Conqueror | Boss 7 | Boss/Level 8 |
| God Emperor Doom | God Emperor Doom | Boss 8 | Boss/Level 9 |
| Void Guardian / Sentry | Sentry | Boss 9 | Boss/Level 10 |
| Eternal Ascendant / Stan Lee | Stan Lee | Boss 10 | Boss/Level 11 |

Jika Hela aktual bukan boss ke-5, gunakan fixed boss ID: Thor setelah boss pendahulu Hela, Iron Man setelah Hela, karakter lain secara berturut-turut sesudah boss berikutnya. Label target adalah nama tampilan yang diminta user, bukan klaim kemiripan aset resmi. Terapkan rename bagian 3A. Pertahankan keputusan persetujuan aset pada prompt v1.10.4, jangan mengganti ilustrasi yang disetujui tanpa permintaan. Jangan mengubah roster, tier, statistik, hitbox, skill/ultimate, ekonomi, syarat unlock pesawat ataupun ID internal. Tidak perlu koin atau gem tambahan untuk unlock berdasarkan boss. Audit dampak balancing unit divine tersedia lebih awal; jangan nerf tanpa persetujuan.

### 3A. Rename nama karakter — WAJIB, bukan sekadar rekomendasi
- Void Guardian → **Sentry**.
- Eternal Ascendant → **Stan Lee** (nama tampil utama tepat seperti ini; jika dibutuhkan, Spider Suit dapat berupa subtitle/deskripsi terpisah).
- Iron Man Mark 85 → **Iron Man Mark 46** jika registry masih menggunakan label lama.
- Pertahankan Thor, Captain Marvel, Kang the Conqueror dan God Emperor Doom. Nama target adalah label yang diminta pemilik proyek; tidak menyatakan bahwa sprite alternatif adalah potret atau kostum resmi/berizin.
- Perubahan HARUS terlihat segera pada semua UI aktif: Hangar Multiverse, kartu locked/unlocked, menu pilih unit dan pause Boss Rush, popup unlock/reward, daftar progres, unit comparison, workshop/upgrade, kosmetik, HUD, riwayat skor bila menampilkan unit, achievement dan tooltip. Gunakan unit registry sebagai single source of truth dan lokalisasi yang konsisten. Jangan biarkan label lama muncul sebagai nama tampilan aktif dari fallback atau hardcoded mapping.
- Pertahankan stable unitId, spritePath yang telah diintegrasikan/disetujui, stats, tier, ability ID, cooldown, kosmetik, purchase history, ownership, unlock dan selectedUnitId lama. Nama lama boleh tetap sebagai alias internal/migrasi, bukan label UI. Jangan membuat entitas duplikat, jangan reset localStorage, jangan memaksa unlock ulang. Simpan riwayat historis tanpa kehilangan data; resolve nama tampil baru melalui ID saat render (fallback untuk record legacy).
- Nama skill/ultimate tidak wajib diubah; jika label mengetengahkan identitas lama secara eksplisit, sesuaikan label saja tanpa perubahan mekanisme. Update cache/locale agar nama tidak kembali karena PWA stale. Test save lama, locked preview, unlocked, menu pause, skor dan UI secara langsung. Nama tampilan baru wajib tampil walaupun unit masih terkunci.

### 4. Progres per mode dan pergantian aman
- Modern Campaign: unlock permanen berdasarkan completion valid, diturunkan dari save existing. Migrasikan save lama secara idempotent, tanpa mencabut unlock lama, reset data, atau mengganti unit aktif. Pemain tidak perlu mengulang boss yang sudah diselesaikan.
- Standard dan Advanced Boss Rush (Original/Expanded jika tersedia): progres terpisah dari Campaign dan tetap mengikuti scope sesi/mode baseline. Jangan menggabungkan progres antar mode jika sebelumnya terpisah.
- Setelah Boss 4 kalah, Thor eligible sebelum Hela; setelah Hela kalah, Iron Man eligible sebelum boss berikutnya. Notifikasi singkat 'Karakter terbuka: [label]' nonblocking. Jangan auto pause atau auto switch; transisi boss tetap berjalan. Jeda → Tukar Pesawat/Karakter langsung menampilkan hasil unlock. Campaign: dukung pemilihan di awal level berikutnya atau jeda aman tanpa reset.
- Saat switch pertahankan HP ternormalisasi, nyawa, bom, timer power-up, skor, elapsed, boss HP/fase, scheduler, cooldown dan charge; tidak ada healing gratis, duplikasi reward, freeze atau restart. Jangan switch saat gameover atau defeat pipeline belum final; queue hingga safe point bila diperlukan. Satu game loop, release input yang benar.
- Tooltip locked sesuai aturan baru dan mode aktif. Unit lama yang sudah terbuka tetap terbuka dalam scope asal. Tab count otomatis dari registry. Classic/Survival mengikuti aturan existing.

### 5. Uji dan acceptance
Automated test 3 PNG valid, registry resolve, path semua layar, alpha, ratio, precache dan offline, unlock pesawat tetap. Test label Sentry, Stan Lee, Iron Man Mark 46 pada semua menu, tidak ada label Void Guardian atau Eternal Ascendant pada UI aktif, stable ID dan save lama tetap kompatibel. Test batas completion 3/4 (Thor), 4/5 (Iron), 6/7/8/9/10, repeated defeat, save migration, session reset, mode isolation, old unlock retention, stable ID, tooltip, tab count, gameover, switch, transition. Uji actual browser gameplay atau fixture QA terpisah berlabel: Thor sebelum Hela dan Iron setelah Hela; pergantian boss tidak freeze. Test Standard/Advanced Original/Expanded dan Campaign, regression suite, portrait/landscape, desktop, PWA offline dan update button. Jangan klaim visual/physical UAT tanpa pelaksanaan.

### 6. Dokumentasi dan rilis
Update prompt versi aktif, ROADMAP, CHANGELOG, TODO, README, docs Hangar/Progression/Assets/Testing/ASSET_LICENSES. Sinkronkan file versi dan cache namespace. Tambah 3 sprite ke preload/precache, preserve save. Laporkan paths dan hash, tabel unlock sebelum/sesudah, daftar rename lama/baru dan ID stabil, screenshot hangar, migration, mode isolation, screenshot actual, test counts, physical UAT pending dan review IP aset existing. Tidak ada backend, level/boss baru, atau unit baru. STOP setelah scope. Jangan push/deploy sebelum persetujuan user.
