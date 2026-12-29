# Player Profile & XP History — Space Impact: Reborn (v1.3.0)

Menu **🎖️ Profil Pilot** (`data-panel="profile"`) menampilkan:
- Avatar inisial & Nama Pilot.
- Level saat ini, Badge Pangkat SVG, dan Nama Pangkat.
- Total XP, XP menuju level berikutnya, dan XP Progress Bar.
- Statistik seumur hidup (diambil langsung dari `StorageSystem.getStats()` tanpa duplikasi): Total Permainan (Menang/Kalah), Total Kill & Boss, Total Skor, Waktu Bermain, Progres Campaign Classic & Modern, Survival Wave Tertinggi, Boss Rush Tercepat, Koleksi Unit, Pencapaian, dan Tanggal Pertama Bermain.
- **Riwayat XP Terbaru** (`xpHistory`, kapasitas maksimum 100 sesi, kompatibel dengan Export/Import JSON).
