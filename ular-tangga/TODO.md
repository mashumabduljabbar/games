# TODO — Ular Tangga Nusantara v1.1.0 (Interactive Gameplay Update)

## Completed
- [x] Audit baseline v1.0.0 (seluruh fitur v1.0.0 berjalan, 10/10 unit tests lulus, 61 precache assets valid)
- [x] Pembaruan `VERSION` (`1.1.0`), `package.json`, `ROADMAP.md`, `FEATURES.md`, `AGENTS.md`
- [x] Interactive Dice (Press, Hold & Release), Dynamic Power Meter (0–100%, 650–900ms, max hold 5s), Fair Dice Algorithm
- [x] Quick Roll Accessibility & Bot Interactive Dice
- [x] Player Turn Popup, Active Player Indicator & Notification Queue berprioritas
- [x] Animasi Ular (kurva), Tangga (jalur), dan Token yang ditingkatkan
- [x] Haptic Feedback (Vibration API) & Audio Enhancement
- [x] Interactive Tutorial 10 tahap (offline, terisolasi dari statistik)
- [x] Exit Application (Main Menu, Pause Menu, Konfirmasi, Safe Exit & Autosave, Exit Screen, Safe Resume)
- [x] Dice Interaction Statistics (bar chart 1–6, rata-rata power & durasi hold)
- [x] Service Worker `v1.1.0` & precache 64 aset (0 missing)
- [x] Pengujian 100.000 simulasi keadilan dadu (Chi-Square = 7.9586, 12/12 unit & integration tests lulus)
- [x] Pembaruan `TESTING.md`, `CHANGELOG.md`, dan `README.md`

## In Progress
- (Tidak ada — seluruh cakupan v1.1.0 selesai)

## Blocked / Known Issues
- Pengujian perangkat fisik & koneksi WebRTC dua perangkat nyata belum dilakukan di lingkungan container (terdokumentasi di `TESTING.md`).
