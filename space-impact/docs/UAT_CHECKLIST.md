# User Acceptance Testing (UAT) Checklist — v1.0.0

Gunakan daftar periksa ini untuk verifikasi manual di perangkat fisik (Android, iOS, Desktop) sebelum publikasi ke GitHub Pages.

## 1. Instalasi & PWA
- [ ] Buka aplikasi melalui HTTPS atau `http://localhost:<port>/space-impact/`.
- [ ] Manifest terbaca tanpa error di DevTools → Application → Manifest.
- [ ] Ikon aplikasi (`192×192`, `512×512`, dan maskable) tampil jelas di Home Screen Android / iOS / Desktop.
- [ ] Service Worker (`space-impact-cache-v1.0.0`) aktif dan seluruh aset ter-cache.
- [ ] Aktifkan Mode Pesawat (Offline) → muat ulang aplikasi → game tetap berjalan normal.

## 2. Mode Klasik
- [ ] Mulai Classic Campaign Level 1–8 → background LCD, sprite monokrom, dan 8 boss berfungsi.
- [ ] Uji 3 tema LCD (Hijau, Hitam Putih, Biru) di Pengaturan.
- [ ] Uji Classic Survival & Classic Boss Rush.
- [ ] Audio 8-bit (BGM & SFX) berbunyi setelah interaksi pertama dan berhenti saat Pause / Game Over.

## 3. Mode Modern
- [ ] Buka Galaxy Map → pilih Level 01 (Jotunheim) hingga Level 15 (Battleworld).
- [ ] Verifikasi tampilan Starfighter, musuh tematik, boss portrait saat warning countdown, dan boss sprite.
- [ ] Uji Final Boss (God Emperor Doom 5 fase) → Battleworld Escape Sequence → Cinematic Ending.
- [ ] Uji Modern Survival (*Multiverse Survivor*) dan Modern Boss Rush (*Multiverse Conqueror*).

## 4. Kontrol Mobile & Responsivitas
- [ ] Uji di Portrait dan Landscape pada smartphone Android & iPhone.
- [ ] Uji 3 skema kontrol: *D-Pad*, *Virtual Joystick*, dan *Touch Drag*.
- [ ] Verifikasi multitouch (bergerak + menembak bersamaan).
- [ ] Verifikasi tombol `BOM` menampilkan jumlah amunisi dan nonaktif saat amunisi 0.
- [ ] Verifikasi Haptic Feedback (getaran) pada Android saat terkena damage / mengaktifkan Mega Bomb.

## 5. Save Data & Stabilitas
- [ ] Tutup dan buka kembali browser → High Score, Statistik, Profil, dan Pencapaian tetap tersimpan.
- [ ] Ekspor Save Data → pastikan file `space-impact-backup-YYYY-MM-DD.json` terunduh.
- [ ] Impor file JSON tidak valid → pastikan aplikasi menolak dengan aman tanpa merusak data lama.
