# Character Combat Design — Space Impact: Reborn (v1.1.2)

Arsitektur data-driven untuk 5 karakter playable Mode Modern menggunakan `CharacterCombatSystem` dan `CHARACTER_COMBAT_CONFIG`:

| Karakter | Standard Attack | Special Skill (Q / Tombol Skill) | Ultimate (X / 1 Mega Bomb) | Shield |
|---|---|---|---|---|
| **Thor** | Lightning Blast | Chain Lightning (CD 12d, maks 4 target) | Bifrost Thunderstorm | Lightning Aura |
| **Iron Man Mark 85** | Repulsor Blast | Micro Missile Barrage (CD 10d, maks 6 missile) | Unibeam Overload | Nano Energy Shield |
| **Captain Marvel** | Photon Blast | Binary Charge (CD 18d, 6d, +20% dmg, +15% spd) | Binary Explosion | Cosmic Aura |
| **Kang** | Temporal Blast | Time Distortion (CD 20d, 5d, 60% enemy speed) | Temporal Collapse | Temporal Barrier |
| **God Emperor Doom** | Cosmic Magic Blast | Reality Manipulation (CD 22d, 4d, pull & tick) | Reality Collapse | Divine Barrier |

Seluruh cooldown menggunakan active gameplay `dt` (berhenti saat Pause/Background), menghormati boss phase transition, tidak mengubah global `dt`, dan dibersihkan otomatis saat restart/game over.
