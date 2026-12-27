# ONLINE-ROADMAP.md — Rencana Multiplayer Online (Jalur B)

## Status Saat Ini: DEFERRED (Menunggu Persetujuan Layanan Backend)

Aplikasi **Ular Tangga Nusantara** saat ini beroperasi 100% statis pada **GitHub Pages** (Jalur A).
**Multiplayer online penuh memerlukan layanan tambahan dan belum tersedia.**

## Prasyarat Aktivasi Jalur B
1. Persetujuan eksplisit pengguna untuk menggunakan layanan backend (misalnya Supabase PostgreSQL + Realtime + Anonymous Auth + Edge Functions, atau backend milik pengguna).
2. Evaluasi kuota gratis/biaya dan konfigurasi environment server (tanpa menyimpan secret di frontend).
3. Pengujian integrasi server-authoritative end-to-end.

## Cakupan Rencana Jalur B
- **Server-Authoritative Engine**: Backend memvalidasi identitas, giliran, hasil dadu unbiased crypto-secure, Power Up, Team Mode, dan Tournament.
- **Ruangan & Matchmaking**: Private/public room (2–6 pemain), kode ruangan 6 karakter non-ambigu, invite link `#/join/CODE`, Quick Match casual/ranked.
- **Profil & Peringkat Online**: Terpisah dari profil lokal offline; target ekspansi hingga 75 achievement (termasuk 15 achievement cloud yang tidak ditambahkan ke koleksi offline statis sebelum backend aktif).
- **Kontrak Integrasi Siap Pakai**: Interface `OnlineSessionAdapter` sudah disiapkan di `js/multiplayer/session-adapters.js` tanpa memuat SDK eksternal saat startup offline.
