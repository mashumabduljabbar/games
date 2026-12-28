# Kebijakan Privasi — Space Impact: Reborn

**Berlaku sejak:** v1.0.0 (2026-12-28)

## 1. Penyimpanan Lokal 100%
**Space Impact: Reborn** adalah aplikasi web statis (PWA) yang berjalan sepenuhnya di perangkat Anda:
- Tidak ada server backend.
- Tidak ada akun online atau login.
- Tidak ada analitik, telemetri, pelacakan iklan, atau pengiriman data ke pihak ketiga.

## 2. Data yang Disimpan di Perangkat
Seluruh data permainan disimpan secara lokal di browser Anda menggunakan `localStorage` (dengan namespace `space_impact_reborn_v1`) dan Cache Storage API untuk aset offline:
- Pengaturan permainan (audio, grafis, kontrol mobile, tema LCD, aksesibilitas).
- Profil pemain lokal (nama/alias pilihan Anda).
- Progres Campaign, Skor Tertinggi (High Score), Statistik, dan Pencapaian (Achievement).

## 3. Kendali Pengguna atas Data
- Anda dapat mengekspor seluruh data progres ke file JSON kapan saja melalui menu **Pengaturan → Ekspor Save Data**.
- Anda dapat mengimpor kembali data tersebut melalui **Pengaturan → Impor Save Data**.
- Anda dapat menghapus data progres atau cache offline melalui menu **Pengaturan** atau melalui pengaturan penyimpanan browser Anda.

## 4. Pernyataan Non-Afiliasi
Space Impact: Reborn adalah proyek independen non-komersial. Proyek ini tidak berafiliasi dengan, disponsori oleh, atau disahkan oleh Nokia, Marvel, atau Disney. Lihat `docs/ASSET_LICENSES.md` untuk detail lisensi aset.
