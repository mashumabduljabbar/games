# SPACE IMPACT: REBORN

**Subtitle:** The Multiverse War  
**Tagline:** Two Eras. One Galaxy.  
**Versi Aktif:** `v1.2.4` (Mobile Gameplay, Boss Transition & Touch Control Fix)  
**Target Rilis Stabil:** `v1.2.0` (Tercapai)  
**Arsip Prompt Historis:** Lihat folder [`prompts/`](prompts/README.md) (`MASTER_ROADMAP.md`, `FUTURE_ROADMAP.md`, `MAINTENANCE_GUIDE.md`, dan 20 prompt versi `v0.1.0`–`v1.2.0`).

Game 2D horizontal side-scrolling space shooter berbasis HTML5 Canvas, Vanilla JavaScript (ES Modules), dan CSS3. Terinspirasi dari *Space Impact* (Nokia 3310) dengan dua mode visual utama yang direncanakan: **Classic Mode** (nostalgia LCD monokrom) dan **Modern Mode** (arcade kosmik penuh warna).

---

## Cara Menjalankan Proyek

Proyek ini tidak memerlukan proses build atau dependency eksternal. Jalankan melalui local HTTP server (karena menggunakan ES Modules):

```bash
cd /home/kanga/PUSDATIN/space-impact
python3 -m http.server 8080
```

Buka di browser:
- `http://localhost:8080/`

Untuk menguji kompatibilitas subdirectory (seperti GitHub Pages `/games/space-impact/`), jalankan server dari direktori induk:

```bash
cd /home/kanga/PUSDATIN
python3 -m http.server 8080
```

Lalu buka `http://localhost:8080/space-impact/`.

---

## Cara Menjalankan Pengujian

Jalankan unit & simulation test (menggunakan `node:test` bawaan Node.js v20+):

```bash
cd /home/kanga/PUSDATIN/space-impact
node --test tests/*.test.mjs
```

Lihat detail pengujian lengkap di [docs/TESTING.md](docs/TESTING.md).

---

## Struktur Folder (v0.1.0)

```text
space-impact/
├── index.html
├── version.json
├── README.md
├── AGENTS.md
├── ROADMAP.md
├── TODO.md
├── CHANGELOG.md
├── .gitignore
├── docs/
│   ├── ARCHITECTURE.md
│   └── TESTING.md
├── src/
│   ├── main.js
│   ├── config/
│   │   └── game.config.js
│   ├── core/
│   │   ├── EventBus.js
│   │   ├── GameState.js
│   │   ├── GameLoop.js
│   │   ├── EntityManager.js
│   │   └── GameEngine.js
│   ├── entities/
│   │   ├── Player.js
│   │   ├── Enemy.js
│   │   └── Projectile.js
│   ├── systems/
│   │   ├── InputSystem.js
│   │   └── CollisionSystem.js
│   ├── renderers/
│   │   └── BaseRenderer.js
│   └── styles/
│       └── main.css
└── tests/
    └── engine.test.mjs
```

---

## Fitur yang Sudah Tersedia (v0.1.0)

- Core game loop (`requestAnimationFrame`, delta time clamping, proteksi double loop, auto-pause saat tab tidak aktif).
- Logical resolution `960 × 540` dengan responsive scaling, letterboxing, dan penanganan `devicePixelRatio`.
- Pesawat pemain placeholder original dengan pergerakan 8 arah ternormalisasi, batas area permainan, dan Blaster standar dengan cooldown berbasis waktu.
- Musuh dasar dengan spawner otomatis, pergerakan kanan-ke-kiri, dan pembersihan entity di luar viewport.
- Deteksi kolisi AABB (proyektil vs musuh, pemain vs musuh).
- Input keyboard (Arrow / WASD / Space / P / Escape) serta kontrol sentuh mobile (virtual D-pad & tombol tembak dengan dukungan multitouch dan reset saat kehilangan fokus).
- Halaman preview pengembangan berbahasa Indonesia (Mulai, Ulangi, Jeda, indikator FPS & jumlah entity).

## Fitur yang Belum Tersedia

Seluruh fitur v0.2.0 ke atas (sistem nyawa/HP, senjata lanjutan, power-up, boss, menu utama final, LocalStorage/IndexedDB, PWA/Service Worker, Classic Renderer & Campaign, Modern Renderer & Campaign) belum diimplementasikan. Lihat [ROADMAP.md](ROADMAP.md).

---

## v1.2.5 — iOS Installation, Anti-Zoom & Floating Analog Joystick
- **Universal PWA Install:** Native `beforeinstallprompt` (Android/Desktop) & modal panduan visual interaktif 4 langkah (iPhone/iPad).
- **Anti-Accidental Zoom:** Perlindungan pinch, double-tap, scroll, dan auto-zoom input di Safari mobile.
- **Floating Analog Joystick:** Kontrol analog 360° dengan normalisasi diagonal, deadzone, sensitivitas, ukuran, opasitas, dan preview kontrol.
