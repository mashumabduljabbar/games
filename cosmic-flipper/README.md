# Cosmic Flipper – Galactic Mission

Gim pinball arkade antariksa retro-futuristik berbasis HTML5 Canvas 2D & Web Audio API yang sepenuhnya orisinal, responsif, dan dapat dimainkan secara offline tanpa framework atau aset eksternal.

## 1. Mainkan Langsung Offline (Mode `file://`)
1. Buka `CosmicFlipper/index.html` langsung di browser modern (Chrome, Edge, Firefox, Safari).
2. Seluruh fitur fisika, audio sintetis, misi, pangkat, pencapaian, dan rekor lokal berjalan penuh.

## 2. Deployment PWA (Localhost / HTTPS / GitHub Pages)
```bash
cd CosmicFlipper
python3 -m http.server 8080
```
Buka `http://localhost:8080/` atau akses langsung via GitHub Pages:
- **Live Demo:** https://mashumabduljabbar.github.io/games/cosmic-flipper/

Setelah Service Worker selesai menyimpan aset, status akan berubah menjadi **Siap Offline**.

## 3. Instalasi Aplikasi (PWA)
- **Android (Chrome / Edge):** Ketuk **Instal Aplikasi** di menu utama/dek komando, atau menu browser → *Instal aplikasi*.
- **iOS / iPadOS (Safari):** Ketuk **Bagikan (Share)** → **Tambahkan ke Layar Utama (Add to Home Screen)**.
- **Desktop (Chrome / Edge):** Klik **Instal Aplikasi** di menu atau ikon instal di bilah alamat.

## 4. Kontrol
### Desktop
| Tombol | Fungsi |
| --- | --- |
| `Z` / `←` | Flipper Kiri |
| `/` / `→` | Flipper Kanan |
| `Spasi` (Tahan & Lepas) | Isi Daya & Luncurkan Bola |
| `X` / `C` | Guncang Meja Kiri / Kanan |
| `P` / `Esc` | Jeda / Lanjutkan |
| `M` | Bisu / Nyalakan Suara |
| `F` | Layar Penuh |

### HP & Tablet
- Tombol besar **KIRI** & **KANAN** mendukung sentuhan bersamaan (multitouch).
- Tombol tahan & lepas **🚀 LUNCUR** dan tombol **GUNCANG**.
- Opsi **Zona Sentuh Arena** tersedia di menu **Pengaturan**.

## 5. Catatan Rilis

### v2.0.0
- **Lokalisasi Penuh Bahasa Indonesia:** Seluruh menu, HUD, 9 pangkat (*Kadet Antariksa* s.d. *Legenda Galaksi*), 8 misi (*Peluncuran Roket* s.d. *Penaklukan Galaksi*), pencapaian, notifikasi, panduan *Cara Bermain*, dan layar *Permainan Berakhir* menggunakan Bahasa Indonesia dengan format angka/tanggal `id-ID`.
- **Peningkatan Visual Antariksa:** Latar galaksi, nebula, planet bercincin, asteroid, stasiun antariksa, dan ilustrasi roket semi-3D terhubung ke landasan peluncuran dengan layer cache offscreen serta animasi asap/percikan api peluncuran.
- **Penyimpanan Persisten (Perbaikan Bug Rekor Tertinggi):** Migrasi penyimpanan utama ke **IndexedDB** (`CosmicFlipperDB`) dengan cadangan `localStorage`, penyimpanan otomatis saat Game Over dengan deduplikasi `sessionId`, serta fitur **Ekspor/Impor Cadangan JSON** dan **Reset Data** terkonfirmasi.
- **Siklus Permainan & Hadiah Baru:** State `READY` s.d. `GAME_OVER`, 3 kesempatan bola terpisah dari bola fisik aktif, **Bola Tambahan** (500.000, 2.000.000, dan 3 misi berbeda), **Multi Bola** (3 target kunci kiri + Ramp/Warp = 3 bola), **Pelindung Bola** (15d / diperpanjang 30d), **Jackpot** (100.000), **Super Jackpot** (500.000), **Tembakan Tepat** (25.000), dan **Kombo** (5 detik).
- **Notifikasi & Layar Permainan Berakhir:** Sistem notifikasi antrean prioritas, indikator hitung mundur persisten, dan layar hasil lengkap 8 statistik.
- **Service Worker v2.0.0:** Precache seluruh aset termasuk `js/storage.js` tanpa menghapus data pemain.

### v1.0.0
- Rilis perdana **Cosmic Flipper – Galactic Mission**.
- Mesin fisika pinball 6x substep (anti-tunneling), flipper responsif, peluncur pegas, bumper, slingshot, target jatuh, spinner, ramp, warp kicker, dan rollovers.
- Musik dan efek suara arkade sintetis orisinal berbasis Web Audio API.
- Tata letak responsif mobile-first (320px hingga 4K), dukungan multitouch, mode mandiri `file://`, dan PWA offline.
