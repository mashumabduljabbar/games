# Unit Balancing & Tier System — Space Impact: Reborn (`v1.1.3`)

**Balance Version:** `1.1.3`  
**Baseline Unit:** `Starfighter Mk.I` (`starfighter_default`) — seluruh 5 atribut `1.00` (100%).

## 1. Attribute Formula & Caps (`ATTRIBUTE_CAPS`)
- **Max HP:** `Math.max(1, Math.round(baseMaxHp * maxHpMultiplier))`
- **Movement Speed:** `Math.round(baseSpeed * Math.min(1.8, movementSpeedMultiplier))`
- **Attack Damage:** `baseDamage * Math.min(2.5, damageMultiplier)`
- **Fire Rate:** `Math.min(2.0, fireRateMultiplier)`
- **Defense (Incoming Damage):** `Math.max(1, Math.round(rawDamage / Math.min(1.6, defenseMultiplier)))` — tidak pernah menghasilkan damage nol atau negatif.
- **Classic Mode Protection:** Mode Klasik selalu menggunakan baseline `1.0` untuk seluruh atribut.

## 2. Tabel Atribut & Tier 16 Unit
- **Common (`◆`):** `Starfighter Mk.I` (100% / 100% / 100% / 100% / 100%)
- **Rare (`◈`):** `Vanguard Milano`, `Sakaar Striker`, `Nova Starblaster`, `Valkyrie Skiff`, `Muspelheim Fury`
- **Epic (`★`):** `Celestial Ark`, `Thor` (Area Damage), `Iron Man Mark 85` (Rapid Attacker)
- **Legendary (`✦`):** `Knowhere Harvester`, `Titan Gunship` (HP 150%, Heavy Tank), `TVA Chrono Craft`, `Multiverse Aegis`, `Captain Marvel` (Cosmic Striker)
- **Mythic (`❖`):** `Kang the Conqueror` (Crowd Control, DEF 125%)
- **Divine (`👑`):** `God Emperor Doom` (Ultimate All-Rounder, HP 145%, ATK 125%, DEF 130%)
