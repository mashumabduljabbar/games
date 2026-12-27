# UAT.md — Checklist User Acceptance Testing (v2.0.0-rc.1)

Gunakan daftar centang ini untuk menguji **Ular Tangga Nusantara v2.0.0-rc.1** pada perangkat fisik sebelum menetapkan **v2.0.0 Stable Release**.

## 1. Instalasi PWA & Update (Wajib)
- [ ] Instal PWA di Android (Chrome/Edge) atau iOS (Safari → Bagikan → Tambahkan ke Layar Utama).
- [ ] Uji update dari `v1.5.0` ke `v2.0.0-rc.1` melalui **Pengaturan → Cek Pembaruan** (tanpa uninstall).
- [ ] Pastikan profil, koin, level, statistik, dan pencapaian lama tetap utuh setelah update.
- [ ] Pastikan game lain pada origin yang sama (seperti Cosmic Flipper) tidak terganggu.

## 2. Mode Pesawat / 100% Offline (Wajib)
- [ ] Aktifkan **Mode Pesawat** setelah aplikasi terinstal/ter-cache.
- [ ] Buka aplikasi, mainkan 1 permainan penuh (Lawan Komputer & Multiplayer 2–6 pemain satu perangkat).
- [ ] Uji **Tutorial Interaktif**, **Editor Papan Kustom**, **Tantangan Harian**, dan **Hadiah & Koleksi**.

## 3. Interaksi Dadu, Animasi & Keluar Aman (Wajib)
- [ ] Uji **Press, Hold & Release** (Power Meter naik-turun, auto-release 5 detik) dan **Quick Roll**.
- [ ] Uji **Pop-up Giliran**, animasi meluncur kurva ular, dan memanjat tangga.
- [ ] Pastikan ikon **Keluar Aplikasi** tampil jelas sebagai ikon Power (bukan kotak/silang) di Menu Utama & Menu Jeda.
- [ ] Uji **Simpan & Keluar → Exit Screen → Buka Kembali Game → Lanjutkan Permainan** (posisi & giliran tidak berubah).

## 4. Responsif & Aksesibilitas (Wajib)
- [ ] Uji Portrait & Landscape di HP kecil, HP standar, tablet, dan desktop tanpa horizontal overflow.
- [ ] Uji rotasi layar saat bermain (progres tidak hilang, tidak ada double roll).

## 5. Multiplayer LAN Antarperangkat (Eksperimen / Jaringan Lokal)
- [ ] Hubungkan 2+ perangkat di Wi-Fi/hotspot yang sama via **Multiplayer → Buat Ruangan (Host) & Gabung Ruangan**.
- [ ] Uji sinkronisasi dadu, pergerakan, Quick Chat, dan Mode Penonton.
- [ ] *(Catatan: Multiplayer Online penuh berstatus `DEFERRED` di `ONLINE-ROADMAP.md` dan bukan syarat rilis statis GitHub Pages.)*
