# Boss Phase Design & Transformation Registry (v1.12.0)

## Audit Ringkasan (28 Boss / 75 Fase Modern)
- **8 Classic Bosses:** Mempertahankan gaya visual retro 1-bit LCD dan mekanisme fase Classic.
- **20 Modern Bosses (75 Fase Total):**
  - Level 01–08 (Laufey → Gorr): **3 fase** masing-masing (24 fase).
  - Level 09–14 (Galactus → Kang): **4 fase** masing-masing (24 fase).
  - Level 15 (God Emperor Doom): **5 fase**.
  - Level 16–18 (Nexus Sentinel, Omega Architect, Chronos Prime): **4 fase** masing-masing (12 fase).
  - Level 19–20 (Void Sovereign, The Eternal Origin): **5 fase** masing-masing (10 fase).

## Arsitektur Data-Driven (`src/config/boss-phases.config.js`)
- `BOSS_PHASE_REGISTRY` menyimpan `phaseId`, `phaseName`, `hpThreshold`, `isEnrage`, `visualProfile` (`auraColor`, `auraIntensity`, `crackColor`, `crackIntensity`, `enragePulse`), `combatProfile` (`speedMultiplier`, `fireRateMultiplier`, `projectileSpeedMultiplier`, `damageMultiplier`), dan `transition` (`durationSec: 0.9–1.2s`).
- `Boss.takeDamage()` mencegah *phase skipping* akibat burst damage besar dan memicu `phaseTransitionTimer` singkat yang menjeda tembakan baru selama animasi transformasi.
- `ModernRenderer._drawModernBoss()`, Boss Phase HUD (nama fase + indikator Enrage + tick marker ambang HP), dan **Boss Codex Phase Tabs** menggunakan konfigurasi yang sama.
