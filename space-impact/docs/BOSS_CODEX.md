# Boss Codex & Enemy Encyclopedia (v1.11.0)

Menu **📖 Ensiklopedia Boss (Boss Codex)** menyediakan katalog terpusat seluruh **28 boss unik** (8 Classic, 15 Modern Original, 5 Modern Expanded Chapter VI).

## Fitur Utama
- **Filter & Pencarian:** Semua Boss, Classic, Modern, Original, Expanded, Sudah/Belum Dikalahkan, Tingkat Ancaman, serta pencarian nama boss/planet.
- **Boss Detail Page:** Menampilkan sprite gameplay aktual (`spritePath`), julukan, deskripsi, HP per difficulty, jumlah fase, tips, reward, dan rekor kemenangan lokal.
- **Phase & Attack Visual Preview:** Mini-arena canvas interaktif (`#codex-preview-canvas`) yang merender sprite boss, aura fase, dan animasi VFX serangan aktual tanpa memengaruhi skor/progres/gameplay utama, serta otomatis menghentikan `requestAnimationFrame` saat ditutup.
- **Dev Asset Verification:** Tombol **Periksa Seluruh Aset** (aktif di mode `?debug=1`) memvalidasi status sprite, portrait, environment, dan VFX seluruh 28 boss melalui `AssetManager` dan `Global DialogSystem`.
