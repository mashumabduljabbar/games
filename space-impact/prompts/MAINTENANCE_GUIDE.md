# MAINTENANCE GUIDE
Panduan editorial [REKONSTRUKSI] untuk menjaga aplikasi static/PWA yang telah berkembang hingga v1.2.0. Bukan laporan perubahan repository.

## 1. Sebelum melakukan pekerjaan
- Pastikan cwd dan repo benar (folder space-impact, bukan game lain). Baca AGENTS.md, status git, version.json, game.config.js, sw.js, ROADMAP, CHANGELOG, docs. Audit working tree; jangan reset/hapus perubahan pengguna. Buat backup atau branch sesuai izin.
- Tentukan satu versi dan scope. Cari sumber kebenaran registry/schema actual, jangan copy seluruh prompt historis tanpa verifikasi. Catat mismatch historical target vs code. 
- Backup save melalui UI export bila tersedia; browser storage origin/path perlu diperhatikan, localStorage bukan backup permanen dan private browsing dapat menghapusnya. Jangan menyertakan nama pemain/save pribadi di repo/log publik.

## 2. Menjalankan dan mengecek lokal
Contoh dari root repo (sesuaikan path yang ada):
```sh
git status --short
node --test tests/*.test.mjs
python3 -m http.server 8080
```
Buka http://localhost:8080/space-impact/ bila server dari root games. Jika sedang di folder space-impact, buka root localhost. Jangan menggunakan file:// untuk uji ES Modules/service worker. Gunakan node/Python bila tersedia; pakai script package yang sudah ada bila berbeda. Jangan mengubah dependencies hanya untuk pemeriksaan.
- Test deterministic: delta time, pause/background, movement, collisions, spawn, phase, damage, score/idempotency, unlock, modifiers, cooldown, storage migration.
- Test data: 23 level/boss, 16 unit, 18 mode/difficulty score categories, 40 achievement. Uji map/escape, survival/rush, replay, history name/runId, mobile control, BOM, hero ability, audio/haptic.

## 3. Manual UAT matrix
| Fokus | Pemeriksaan | Bukti |
|---|---|---|
|Desktop Chrome/Firefox/Safari/Edge bila tersedia|menu, keyboard, gameplay, audio unlock, resize|screenshot/log versi browser|
|Android/Chrome fisik|install, multitouch, drag/joystick/D-Pad, fire+BOM+skill, haptic|model/OS, hasil aktual|
|iOS Safari/PWA fisik|safe-area, touch, audio gesture, unsupported vibrate graceful|model/OS, hasil aktual|
|Tablet portrait/landscape|HUD, collision viewport, controls, rotation|screenshot|
|Offline|first-online load, install, close/open offline, play/read score|test kondisi jaringan|
|Update|old version offline→online, status update, apply from menu, current run tidak reload|versi sebelum/sesudah|
|Data|nama, score history, migration, export/import invalid, restore, settings dan progres|backup/hasil|
|Performance|30–60 menit survival, FPS/memory, entity caps|device & method|
|IP/assets|source, ownership, original/permission, no protected reproduction|provenance dan status review|
Isi PASS/FAIL/PENDING/NA per kasus dengan tanggal, tester, build, steps, expected/actual, evidence. Jangan menyebut simulasi viewport sebagai physical UAT.

## 4. Debug umum
| Gejala | Cek |
|---|---|
|Audio hening|AudioContext unlock/resume dalam user gesture; toggles/volume; SW stale; pause/resume|
|Boss tidak muncul|elapsed min/max, kills, state, warningTimer, freeze pause; jangan trigger score|
|Boss/musuh polygon|asset id, manifest, preload, relative path, missing/cache, fallback debug|
|Getar tidak berjalan|feature detect, browser permission/support, enabled, gesture/cooldown; no-op bila unsupported|
|Power-up tidak jelas|registry icon/label, countdown actual, HP/life/bomb, SFX/haptic, expiration|
|Kontrol touch stuck|pointercancel, lost capture, blur, multi-pointer IDs, orientation|
|BOM tidak aktif|ammo=0, disabled and edge-trigger; ultimate consumes same ammo for characters|
|Skor hilang|origin/browser private/quota, storage schema, runId, migration; jangan clear localStorage|
|Unlock salah|campaign completion, final escape, legacy progress, selected ID validity|
|App offline stale|manifest path, SW scope/cache, check update bypass cache, waiting worker, version consistency|

## 5. Versioning dan deployment
Semantic versions: patch bug, minor feature, major breaking change. Update version.json, game.config.js, sw.js namespace/cache key, index.html/version label bila digunakan, README, ROADMAP, CHANGELOG, docs; gunakan satu canonical value bila desain existing memungkinkan. 
GitHub Pages static: https://mashumabduljabbar.github.io/games/space-impact/. Repo https://github.com/mashumabduljabbar/games. Jangan menggunakan root-absolute asset path yang mengabaikan /games/space-impact/. Jangan deploy game lain.
- Pre-deploy review diff, tests, UAT/IP status, asset licenses, save backup; user approval eksplisit; commit/push hanya setelah disetujui.
- SW update metadata network-first/no-cache, precache shell/assets, update saat idle/menu, don't call reload mid-run. Hapus hanya cache prefix milik proyek; preserve data.
- Jika deployment dinyatakan berhasil, cek actual outcome/version + console, offline, reload, assets and save. Jika tidak memiliki access, nyatakan belum diverifikasi.

## 6. Rollback
- Simpan known-good commit/tag dari versi sebelumnya dan backup export sebelum update. Jangan melakukan reset --hard atau force push tanpa persetujuan.
- Jika P0/P1 atau save-loss: halt rollout, dokumentasikan failure, minta user setuju revert/redeploy known-good static assets. Audit compatibility schema; bila downgrade tidak aman, gunakan bridge/migration atau restore backup setelah konfirmasi.
- Untuk v1.2.0 prior known-good rencana v1.1.3, versi sebenarnya periksa history. SW old/new cache prefixes jangan bertabrakan, last-good fallback. Test read-only backup, update after idle, verify offline.
- Jangan menghapus seluruh browser storage sebagai default fix.

## 7. Reporting dan prioritas
P0 data loss/unplayable, P1 major blocker/control/score, P2 significant issue with workaround, P3 minor polish. Laporkan baseline, scope, file changes, output test actual, compatibility, migration, evidence, outstanding risks, IP status, deployment status, next version. STOP. 
User menginginkan GitHub Pages tanpa backend. Keputusan tambahan mengenai server, login, leaderboard global, cloud backup dan monetization tidak masuk roadmap historis. Jangan implementasi tanpa permintaan.
