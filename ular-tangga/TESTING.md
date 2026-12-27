# TESTING.md — Laporan Pengujian Ular Tangga Nusantara

| Test ID | Versi | Modul | Skenario | Expected Result | Actual Result | Status | Lingkungan | Catatan |
|---|---|---|---|---|---|---|---|---|
| T-001 | v1.0.0 | Board Generator | Papan tetap 36, 64, 100, 144 & acak ber-seed | Valid, deterministik, zig-zag akurat | Lulus 3/3 test | PASS | Automated (Node v20) | Regresi v1.1.0 lulus |
| T-002 | v1.0.0 | Game Engine | Dadu 1–6, bounce/exact/direct, tangga, ular, angka 6, Power Up perisai | Seluruh aturan konsisten | Lulus 4/4 test | PASS | Automated (Node v20) | Regresi v1.1.0 lulus |
| T-003 | v1.0.0 | Tournament & MP | Poin turnamen, tie-breaker, validasi pesan MP, validasi backup JSON | Akurat & tolak data rusak | Lulus 3/3 test | PASS | Automated (Node v20) | Regresi v1.1.0 lulus |
| T-004 | v1.1.0 | Dice Fairness | Simulasi 100.000 lemparan + Chi-Square overall & per band power (0-25, 26-50, 51-75, 76-100) | Distribusi seragam ~16,67%, Chi-Square < 20.515 | Lulus (lihat output `npm test`) | PASS | Automated (Node v20) | Algoritma production `Dice.rollSingle` |
| T-005 | v1.1.0 | Power Meter | Pola segitiga 0→100→0, anti double-release, cancel aman | Release hanya 1x, cancel membatalkan roll | Lulus | PASS | Automated (Node v20) | `PowerMeterController` |
| T-006 | v1.1.0 | PWA Precache | Verifikasi seluruh file pada `PRECACHE_URLS` di `service-worker.js` | 0 file hilang | 64/64 file tersedia | PASS | Automated (Node v20) | Cache `ular-tangga-nusantara-v1.1.0` |
| T-007 | v1.1.0 | Physical Device | Uji perangkat fisik Android/iOS & WebRTC 2 perangkat | Berjalan normal | Belum diuji di container | NOT TESTED | Physical Device | Perlu UAT pada perangkat fisik |
