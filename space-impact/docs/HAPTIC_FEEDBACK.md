# Haptic Feedback System — Space Impact: Reborn (v0.8.0)

Implementasi berada di `src/systems/HapticSystem.js` menggunakan Web **Vibration API** (`typeof navigator.vibrate === 'function'`).

## 1. Pola Getaran & Prioritas
- `powerup`: `35ms`
- `health`: `[30, 40, 30]`
- `extraLife`: `[40, 50, 40, 50, 60]`
- `playerDamaged`: `80ms`
- `shieldHit`: `25ms`
- `shieldBroken`: `[80, 60, 100]`
- `hpCritical`: `[50, 80, 50]` (cooldown 2.5 dtk, tidak bergetar setiap frame)
- `bossWarning`: `[100, 100, 100, 100, 150]`
- `bossEntrance`: `180ms`
- `bossPhase`: `[80, 60, 120]`
- `megaBomb`: `200ms`
- `bossDefeated`: `[80, 50, 80, 50, 150]`
- `gameOver`: `[150, 100, 150]`

## 2. Pengaturan & Kompatibilitas
- Tersedia toggle **Getaran Perangkat**, **Intensitas Getaran** (`Rendah` 0.65×, `Normal` 1.0×, `Tinggi` 1.4×), dan tombol **Uji Getaran** di menu Pengaturan.
- Otomatis berhenti (`navigator.vibrate(0)`) saat pause, tab background, atau dinonaktifkan.
- Pada perangkat/browser tanpa Vibration API (mis. desktop/iOS Safari), tombol uji otomatis nonaktif dengan pesan status, sementara Screen Shake dan Audio tetap aktif sebagai fallback.
