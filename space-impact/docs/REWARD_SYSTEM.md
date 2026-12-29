# Reward Claim System — Space Impact: Reborn (v1.5.0)

- Setiap klaim tervalidasi melalui `claimedKeys` permanen (`<kind>:<periodId>:<missionId>`) dan in-flight lock `_inFlightClaims`.
- Hadiah XP disalurkan melalui `ProgressionSystem.awardXP(..., applyDifficultyMultiplier: false)` dan Credits/Crystal melalui `ResourceSystem.earn(...)` dengan `txId` unik.
- Export & Import JSON membawa `claimedKeys` sehingga hadiah yang sudah diklaim tidak dapat diklaim ulang.
