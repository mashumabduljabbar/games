# Performance Report — v1.9.0

- **Automated 3000-tick Accelerated Survival Stress Test (`v126-performance.test.mjs`):** PASS (~35 ms untuk 3.000 tick simulasi, entity & particle tetap terikat batas, 0 `NaN`).
- **Optimasi Aktif:** Entity caps (`maxActiveEnemies: 16`, `maxActiveProjectiles: 48`), bounded particle pool, Device Pixel Ratio cap (`maxDevicePixelRatio: 2`), Adaptive Graphics (`Otomatis`), visibility-aware timers (pause otomatis saat tab background).
- **Real-Device FPS Profiling (60 FPS / 30 FPS):** `PENDING USER VERIFICATION` pada perangkat fisik.
