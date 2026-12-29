export const MISSION_VERSION = 1;
export const MAX_MISSION_HISTORY = 120;
export const DAILY_MISSION_COUNT = 5;
export const WEEKLY_MISSION_COUNT = 7;
export const ACTIVE_CHALLENGE_COUNT = 3;

export const MISSION_STATUS = Object.freeze({
  LOCKED: 'locked',
  ACTIVE: 'active',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CLAIMED: 'claimed',
  EXPIRED: 'expired',
});

export const COMPLETION_BONUSES = Object.freeze({
  dailyAll: Object.freeze({
    id: 'bonus_daily_all',
    name: 'Bonus Selesaikan Semua Misi Harian',
    xp: 300,
    credits: 750,
    crystals: 1,
  }),
  weeklyAll: Object.freeze({
    id: 'bonus_weekly_all',
    name: 'Bonus Selesaikan Semua Misi Mingguan',
    xp: 1500,
    credits: 3000,
    crystals: 5,
  }),
});

export const DAILY_LOGIN_REWARDS = Object.freeze([
  { day: 1, label: 'Hari 1', xp: 0, credits: 250, crystals: 0 },
  { day: 2, label: 'Hari 2', xp: 150, credits: 0, crystals: 0 },
  { day: 3, label: 'Hari 3', xp: 0, credits: 500, crystals: 0 },
  { day: 4, label: 'Hari 4', xp: 0, credits: 0, crystals: 2 },
  { day: 5, label: 'Hari 5', xp: 0, credits: 750, crystals: 0 },
  { day: 6, label: 'Hari 6', xp: 350, credits: 0, crystals: 0 },
  { day: 7, label: 'Hari 7', xp: 0, credits: 1000, crystals: 5 },
]);

// 30 configurable Daily Mission templates
export const DAILY_MISSION_POOL = Object.freeze([
  { id: 'd_kill_50', name: 'Patroli Sektor', desc: 'Hancurkan 50 musuh di mode apa saja.', metric: 'enemiesDestroyed', target: 50, xp: 100, credits: 200, crystals: 0, icon: '🎯' },
  { id: 'd_kill_100', name: 'Pemburu Galaksi', desc: 'Hancurkan 100 musuh.', metric: 'enemiesDestroyed', target: 100, xp: 150, credits: 300, crystals: 0, icon: '🎯' },
  { id: 'd_kill_150', name: 'Pembersihan Orbit', desc: 'Hancurkan 150 musuh.', metric: 'enemiesDestroyed', target: 150, xp: 200, credits: 350, crystals: 0, icon: '💥' },
  { id: 'd_elite_5', name: 'Pemburu Elite', desc: 'Kalahkan 5 musuh elite.', metric: 'elitesDestroyed', target: 5, xp: 150, credits: 300, crystals: 0, icon: '⭐' },
  { id: 'd_boss_1', name: 'Duel Komandan', desc: 'Kalahkan 1 boss.', metric: 'bossesDefeated', target: 1, xp: 120, credits: 250, crystals: 0, icon: '👾' },
  { id: 'd_boss_3', name: 'Penakluk Boss', desc: 'Kalahkan 3 boss.', metric: 'bossesDefeated', target: 3, xp: 200, credits: 400, crystals: 0, icon: '👾' },
  { id: 'd_level_1', name: 'Misi Singkat', desc: 'Selesaikan 1 level Campaign.', metric: 'levelsCompleted', target: 1, xp: 120, credits: 250, crystals: 0, icon: '🚀' },
  { id: 'd_level_2', name: 'Ekspedisi Ganda', desc: 'Selesaikan 2 level Campaign.', metric: 'levelsCompleted', target: 2, xp: 180, credits: 350, crystals: 0, icon: '🚀' },
  { id: 'd_level_3', name: 'Operasi Lanjutan', desc: 'Selesaikan 3 level Campaign.', metric: 'levelsCompleted', target: 3, xp: 220, credits: 450, crystals: 0, icon: '🛸' },
  { id: 'd_bomb_3', name: 'Ledakan Taktis', desc: 'Gunakan 3 Mega Bomb.', metric: 'bombsUsed', target: 3, xp: 100, credits: 200, crystals: 0, icon: '💣' },
  { id: 'd_bomb_5', name: 'Hujan Ledakan', desc: 'Gunakan 5 Mega Bomb.', metric: 'bombsUsed', target: 5, xp: 140, credits: 280, crystals: 0, icon: '💣' },
  { id: 'd_powerup_5', name: 'Kolektor Energi', desc: 'Kumpulkan 5 power-up.', metric: 'powerUpsCollected', target: 5, xp: 100, credits: 200, crystals: 0, icon: '⚡' },
  { id: 'd_powerup_10', name: 'Pasokan Penuh', desc: 'Kumpulkan 10 power-up.', metric: 'powerUpsCollected', target: 10, xp: 150, credits: 300, crystals: 0, icon: '⚡' },
  { id: 'd_skill_5', name: 'Keahlian Khusus', desc: 'Gunakan 5 Special Skill karakter.', metric: 'skillActivations', target: 5, xp: 160, credits: 320, crystals: 0, icon: '✨', requiresCharacter: true },
  { id: 'd_ult_2', name: 'Puncak Kekuatan', desc: 'Gunakan 2 Ultimate karakter.', metric: 'ultimateActivations', target: 2, xp: 180, credits: 350, crystals: 0, icon: '🌟', requiresCharacter: true },
  { id: 'd_surv_5', name: 'Bertahan di Orbit', desc: 'Capai Wave 5 di Survival.', metric: 'survivalWaveReached', target: 5, xp: 130, credits: 260, crystals: 0, icon: '🌊', modeMax: true },
  { id: 'd_surv_10', name: 'Ketahanan Kosmik', desc: 'Capai Wave 10 di Survival.', metric: 'survivalWaveReached', target: 10, xp: 200, credits: 400, crystals: 0, icon: '🌊', modeMax: true },
  { id: 'd_no_life_lost', name: 'Tanpa Cacat', desc: 'Selesaikan 1 level tanpa kehilangan nyawa.', metric: 'noLifeLostClears', target: 1, xp: 200, credits: 400, crystals: 0, icon: '🛡️' },
  { id: 'd_default_win', name: 'Pilot Klasik', desc: 'Menangkan 1 permainan dengan pesawat default.', metric: 'defaultShipWins', target: 1, xp: 160, credits: 320, crystals: 0, icon: '✈️' },
  { id: 'd_hard_play', name: 'Uji Nyali', desc: 'Mainkan 1 sesi pada tingkat kesulitan Sulit.', metric: 'hardGamesPlayed', target: 1, xp: 140, credits: 280, crystals: 0, icon: '🔥' },
  { id: 'd_hard_win', name: 'Penakluk Sulit', desc: 'Menangkan 1 permainan pada kesulitan Sulit.', metric: 'hardWins', target: 1, xp: 220, credits: 450, crystals: 0, icon: '🔥' },
  { id: 'd_classic_play', name: 'Nostalgia 3310', desc: 'Mainkan 2 sesi Mode Klasik.', metric: 'classicGamesPlayed', target: 2, xp: 120, credits: 240, crystals: 0, icon: '📟' },
  { id: 'd_modern_play', name: 'Penjelajah Multiverse', desc: 'Mainkan 2 sesi Mode Modern.', metric: 'modernGamesPlayed', target: 2, xp: 120, credits: 240, crystals: 0, icon: '🌌' },
  { id: 'd_bossrush_play', name: 'Tantangan Beruntun', desc: 'Mainkan 1 sesi Boss Rush.', metric: 'bossRushPlayed', target: 1, xp: 150, credits: 300, crystals: 0, icon: '⚔️' },
  { id: 'd_score_5k', name: 'Pencetak Skor', desc: 'Kumpulkan 5.000 skor dalam 1 sesi.', metric: 'bestRunScore', target: 5000, xp: 130, credits: 260, crystals: 0, icon: '🏆', modeMax: true },
  { id: 'd_score_15k', name: 'Skor Tinggi', desc: 'Kumpulkan 15.000 skor dalam 1 sesi.', metric: 'bestRunScore', target: 15000, xp: 190, credits: 380, crystals: 0, icon: '🏆', modeMax: true },
  { id: 'd_combo_5', name: 'Rantai Serangan', desc: 'Capai kombo ×5.', metric: 'bestCombo', target: 5, xp: 120, credits: 240, crystals: 0, icon: '⚡', modeMax: true },
  { id: 'd_combo_10', name: 'Kombo Sempurna', desc: 'Capai kombo ×10.', metric: 'bestCombo', target: 10, xp: 180, credits: 360, crystals: 0, icon: '⚡', modeMax: true },
  { id: 'd_play_3', name: 'Pilot Aktif', desc: 'Selesaikan 3 sesi permainan.', metric: 'gamesPlayed', target: 3, xp: 120, credits: 250, crystals: 0, icon: '🎮' },
  { id: 'd_win_2', name: 'Kemenangan Ganda', desc: 'Raih 2 kemenangan di mode apa saja.', metric: 'wins', target: 2, xp: 170, credits: 340, crystals: 0, icon: '🎖️' },
]);

// 7 Weekly Missions
export const WEEKLY_MISSIONS = Object.freeze([
  { id: 'w_galactic_hunter', name: 'Galactic Hunter', desc: 'Hancurkan 1.000 musuh minggu ini.', metric: 'enemiesDestroyed', target: 1000, xp: 600, credits: 1200, crystals: 1, icon: '🎯' },
  { id: 'w_boss_slayer', name: 'Boss Slayer', desc: 'Kalahkan 15 boss minggu ini.', metric: 'bossesDefeated', target: 15, xp: 750, credits: 1500, crystals: 2, icon: '👾' },
  { id: 'w_campaign_explorer', name: 'Campaign Explorer', desc: 'Selesaikan 10 level Campaign.', metric: 'levelsCompleted', target: 10, xp: 700, credits: 1400, crystals: 2, icon: '🚀' },
  { id: 'w_survival_master', name: 'Survival Master', desc: 'Capai Wave 30 pada Survival.', metric: 'survivalWaveReached', target: 30, xp: 850, credits: 1800, crystals: 2, icon: '🌊', modeMax: true },
  { id: 'w_rush_conqueror', name: 'Rush Conqueror', desc: 'Selesaikan Modern Boss Rush.', metric: 'modernBossRushWins', target: 1, xp: 1000, credits: 2500, crystals: 3, icon: '⚔️' },
  { id: 'w_special_force', name: 'Special Force', desc: 'Gunakan 50 Special Skill (atau 50 Mega Bomb jika belum memiliki karakter).', metric: 'specialOrBombUses', target: 50, xp: 550, credits: 1000, crystals: 1, icon: '✨' },
  { id: 'w_elite_pilot', name: 'Elite Pilot', desc: 'Menangkan 5 misi pada kesulitan Sulit.', metric: 'hardWins', target: 5, xp: 900, credits: 2000, crystals: 3, icon: '🔥' },
]);

// 30 Permanent Career Missions (Combat 8, Campaign 6, Survival 5, Boss Rush 5, Hangar & Progression 6)
export const CAREER_MISSIONS = Object.freeze([
  // Combat (8)
  { id: 'c_combat_kills', category: 'Combat', name: 'Veteran Tempur', desc: 'Kumpulkan total 2.500 kill musuh.', metric: 'totalEnemiesDestroyed', target: 2500, xp: 400, credits: 1000, crystals: 2, icon: '🎯' },
  { id: 'c_combat_elite', category: 'Combat', name: 'Pemburu Elite Sejati', desc: 'Kalahkan 50 musuh elite.', metric: 'totalElitesDestroyed', target: 50, xp: 350, credits: 800, crystals: 1, icon: '⭐' },
  { id: 'c_combat_boss', category: 'Combat', name: 'Penghancur Boss', desc: 'Kalahkan total 50 boss.', metric: 'totalBossesDefeated', target: 50, xp: 500, credits: 1200, crystals: 2, icon: '👾' },
  { id: 'c_combat_bomb', category: 'Combat', name: 'Ahli Peledak', desc: 'Gunakan total 50 Mega Bomb.', metric: 'totalBombsUsed', target: 50, xp: 300, credits: 750, crystals: 1, icon: '💣' },
  { id: 'c_combat_accuracy', category: 'Combat', name: 'Penembak Jitu', desc: 'Selesaikan 1 sesi dengan akurasi ≥ 60%.', metric: 'highAccuracyRuns', target: 1, xp: 350, credits: 800, crystals: 1, icon: '🎯' },
  { id: 'c_combat_nodmg', category: 'Combat', name: 'Tak Tersentuh', desc: 'Selesaikan 1 level tanpa kehilangan nyawa.', metric: 'totalNoLifeLostClears', target: 1, xp: 400, credits: 900, crystals: 2, icon: '🛡️' },
  { id: 'c_combat_skill', category: 'Combat', name: 'Master Skill', desc: 'Gunakan 100 Special Skill karakter.', metric: 'totalSkillActivations', target: 100, xp: 400, credits: 900, crystals: 2, icon: '✨' },
  { id: 'c_combat_ult', category: 'Combat', name: 'Penguasa Ultimate', desc: 'Gunakan 25 Ultimate karakter.', metric: 'totalUltimateActivations', target: 25, xp: 450, credits: 1000, crystals: 2, icon: '🌟' },

  // Campaign (6)
  { id: 'c_camp_classic', category: 'Campaign', name: 'Legenda Nokia 3310', desc: 'Selesaikan seluruh 8 level Classic Campaign.', metric: 'classicCompletedLevels', target: 8, xp: 600, credits: 1200, crystals: 2, icon: '📟' },
  { id: 'c_camp_ch1', category: 'Campaign', name: 'Penjaga Planet', desc: 'Selesaikan Modern Chapter I (Level 1–3).', metric: 'modernCompletedLevels', target: 3, xp: 300, credits: 600, crystals: 1, icon: '🪐' },
  { id: 'c_camp_ch2', category: 'Campaign', name: 'Pahlawan Galaksi', desc: 'Selesaikan Modern Chapter II (Level 1–6).', metric: 'modernCompletedLevels', target: 6, xp: 450, credits: 900, crystals: 2, icon: '🌌' },
  { id: 'c_camp_ch3', category: 'Campaign', name: 'Pelindung Kosmik', desc: 'Selesaikan Modern Chapter III (Level 1–9).', metric: 'modernCompletedLevels', target: 9, xp: 600, credits: 1200, crystals: 2, icon: '🌠' },
  { id: 'c_camp_ch4', category: 'Campaign', name: 'Penakluk Semesta', desc: 'Selesaikan Modern Chapter IV (Level 1–12).', metric: 'modernCompletedLevels', target: 12, xp: 800, credits: 1600, crystals: 3, icon: '✨' },
  { id: 'c_camp_modern', category: 'Campaign', name: 'Penyelamat Multiverse', desc: 'Selesaikan seluruh 15 level Modern Campaign.', metric: 'modernCompletedLevels', target: 15, xp: 1200, credits: 2500, crystals: 5, icon: '👑' },

  // Survival (5)
  { id: 'c_surv_10', category: 'Survival', name: 'Survivor Pemula', desc: 'Capai Wave 10 di Survival.', metric: 'highestSurvivalWave', target: 10, xp: 250, credits: 500, crystals: 1, icon: '🌊' },
  { id: 'c_surv_25', category: 'Survival', name: 'Survivor Tangguh', desc: 'Capai Wave 25 di Survival.', metric: 'highestSurvivalWave', target: 25, xp: 450, credits: 1000, crystals: 2, icon: '🌊' },
  { id: 'c_surv_50', category: 'Survival', name: 'Survivor Elite', desc: 'Capai Wave 50 di Survival.', metric: 'highestSurvivalWave', target: 50, xp: 750, credits: 1600, crystals: 3, icon: '🌊' },
  { id: 'c_surv_75', category: 'Survival', name: 'Survivor Legendaris', desc: 'Capai Wave 75 di Survival.', metric: 'highestSurvivalWave', target: 75, xp: 1000, credits: 2200, crystals: 4, icon: '🌊' },
  { id: 'c_surv_100', category: 'Survival', name: 'Abadi di Multiverse', desc: 'Capai Wave 100 di Survival.', metric: 'highestSurvivalWave', target: 100, xp: 1500, credits: 3000, crystals: 5, icon: '👑' },

  // Boss Rush (5)
  { id: 'c_br_3', category: 'Boss Rush', name: 'Penantang Boss', desc: 'Kalahkan 3 boss dalam satu sesi Boss Rush.', metric: 'bestBossRushDefeated', target: 3, xp: 250, credits: 500, crystals: 1, icon: '⚔️' },
  { id: 'c_br_classic', category: 'Boss Rush', name: 'Juara Classic Boss Rush', desc: 'Selesaikan Classic Boss Rush (8 boss).', metric: 'classicBossRushWins', target: 1, xp: 600, credits: 1200, crystals: 2, icon: '📟' },
  { id: 'c_br_9modern', category: 'Boss Rush', name: 'Penakluk 9 Boss Modern', desc: 'Kalahkan 9 boss dalam Modern Boss Rush.', metric: 'bestModernBossRushDefeated', target: 9, xp: 700, credits: 1500, crystals: 2, icon: '🌌' },
  { id: 'c_br_modern', category: 'Boss Rush', name: 'Juara Modern Boss Rush', desc: 'Selesaikan Modern Boss Rush (15 boss).', metric: 'modernBossRushWins', target: 1, xp: 1200, credits: 2500, crystals: 5, icon: '👑' },
  { id: 'c_br_hard', category: 'Boss Rush', name: 'Boss Rush Tanpa Ampun', desc: 'Selesaikan Boss Rush pada kesulitan Sulit.', metric: 'hardBossRushWins', target: 1, xp: 1000, credits: 2000, crystals: 4, icon: '🔥' },

  // Hangar & Progression (6)
  { id: 'c_hp_units5', category: 'Hangar & Progression', name: 'Kolektor Hangar', desc: 'Buka 5 unit di Hangar Multiverse.', metric: 'unlockedUnitsCount', target: 5, xp: 300, credits: 700, crystals: 1, icon: '🚀' },
  { id: 'c_hp_units10', category: 'Hangar & Progression', name: 'Armada Kosmik', desc: 'Buka 10 unit di Hangar Multiverse.', metric: 'unlockedUnitsCount', target: 10, xp: 600, credits: 1400, crystals: 2, icon: '🚀' },
  { id: 'c_hp_units16', category: 'Hangar & Progression', name: 'Koleksi Multiverse Penuh', desc: 'Buka seluruh 16 unit playable.', metric: 'unlockedUnitsCount', target: 16, xp: 1000, credits: 2500, crystals: 5, icon: '👑' },
  { id: 'c_hp_lvl25', category: 'Hangar & Progression', name: 'Kapten Berpengalaman', desc: 'Capai Player Level 25.', metric: 'playerLevel', target: 25, xp: 400, credits: 1000, crystals: 2, icon: '🎖️' },
  { id: 'c_hp_lvl50', category: 'Hangar & Progression', name: 'Komandan Armada', desc: 'Capai Player Level 50.', metric: 'playerLevel', target: 50, xp: 800, credits: 2000, crystals: 4, icon: '🎖️' },
  { id: 'c_hp_maxupg', category: 'Hangar & Progression', name: 'Rekayasa Sempurna', desc: 'Maksimalkan seluruh 5 atribut upgrade (50/50) pada 1 unit.', metric: 'maxedUnitsCount', target: 1, xp: 1000, credits: 2000, crystals: 5, icon: '🔧' },
]);

// 8 Special Challenges pool (3 active per week)
export const SPECIAL_CHALLENGES_POOL = Object.freeze([
  { id: 'ch_untouchable', name: 'Untouchable Challenge', desc: 'Selesaikan 1 level Campaign tanpa kehilangan nyawa.', rule: 'Aturan: Selesaikan level dengan nyawa utuh.', metric: 'noLifeLostClears', target: 1, xp: 350, credits: 750, crystals: 1, icon: '🛡️' },
  { id: 'ch_boss_hunter', name: 'Boss Hunter Challenge', desc: 'Kalahkan 5 boss dalam minggu ini.', rule: 'Aturan: Berlaku di Campaign, Survival, atau Boss Rush.', metric: 'bossesDefeated', target: 5, xp: 400, credits: 850, crystals: 1, icon: '👾' },
  { id: 'ch_default_ship', name: 'Default Ship Challenge', desc: 'Menangkan 1 permainan menggunakan Starfighter Mk.I (default).', rule: 'Aturan: Gunakan unit default tanpa berganti pesawat.', metric: 'defaultShipWins', target: 1, xp: 350, credits: 750, crystals: 1, icon: '✈️' },
  { id: 'ch_no_bomb', name: 'No Bomb Challenge', desc: 'Menangkan 1 permainan tanpa menggunakan Mega Bomb.', rule: 'Aturan: Jangan tekan tombol BOM sepanjang sesi.', metric: 'noBombWins', target: 1, xp: 400, credits: 800, crystals: 1, icon: '🚫' },
  { id: 'ch_elite_surv', name: 'Elite Survival Challenge', desc: 'Capai Wave 15 pada Mode Survival.', rule: 'Aturan: Survival Klasik atau Modern.', metric: 'survivalWaveReached', target: 15, xp: 450, credits: 900, crystals: 2, icon: '🌊', modeMax: true },
  { id: 'ch_speed_clear', name: 'Speed Clear Challenge', desc: 'Menangkan 1 level dalam waktu di bawah 120 detik.', rule: 'Aturan: Selesaikan misi dengan cepat.', metric: 'speedClearWins', target: 1, xp: 400, credits: 850, crystals: 1, icon: '⏱️' },
  { id: 'ch_hard_ace', name: 'Last Stand Challenge', desc: 'Menangkan 1 permainan pada tingkat kesulitan Sulit.', rule: 'Aturan: Pilih kesulitan Sulit di menu Mulai Permainan.', metric: 'hardWins', target: 1, xp: 450, credits: 950, crystals: 2, icon: '🔥' },
  { id: 'ch_combo_master', name: 'Combo Mastery Challenge', desc: 'Capai kombo ×15 dalam satu sesi.', rule: 'Aturan: Jaga akurasi & ritme serangan.', metric: 'bestCombo', target: 15, xp: 350, credits: 750, crystals: 1, icon: '⚡', modeMax: true },
]);
