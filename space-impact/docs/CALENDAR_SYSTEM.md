# Calendar & Period System — Space Impact: Reborn (v1.5.0)

- Berjalan sepenuhnya offline menggunakan waktu lokal perangkat.
- **Daily Period:** `YYYY-MM-DD`, berganti pada pukul `00:00` waktu lokal.
- **Weekly Period:** `YYYY-Www` (ISO week), berganti setiap Senin pukul `00:00` waktu lokal.
- **Clock Rollback:** Menyimpan `lastObservedTimestamp`; bila jam perangkat mundur lebih dari 5 menit, klaim harian ditahan secara aman tanpa menghapus progres pemain. Tidak mengklaim keamanan anti-cheat waktu setara server.
