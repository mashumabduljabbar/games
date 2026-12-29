# Bug Register — v1.10.2

| ID | Severity | Deskripsi | Status |
|---|---|---|---|
| BUG-1101-01 | P0 | Arena gameplay desktop dibatasi `max-width: 960px; max-height: 68dvh;` menyisakan ruang kosong besar | **FIXED** (`main.css` `body.is-playing`) |
| BUG-1101-02 | P0 | Power-up tidak muncul selama Advanced Boss Rush karena `advancedBossAttackSystem.update()` tidak dipanggil di loop | **FIXED** (`GameEngine.js`) |
| BUG-1101-03 | P0 | Serangan khusus boss (Lightning Beam, Warning, Charging) tidak berjalan maupun dirender di `ModernRenderer` | **FIXED** (`GameEngine.js`, `ModernRenderer.js`) |
| — | — | Bug P0/P1 terbuka pada v1.10.2 | **0 terbuka** |
