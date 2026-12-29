export const ACHIEVEMENT_TIERS = Object.freeze({
  bronze: { id: 'bronze', label: 'Bronze', color: '#cd7f32', badge: '🥉' },
  silver: { id: 'silver', label: 'Silver', color: '#cbd5e1', badge: '🥈' },
  gold: { id: 'gold', label: 'Gold', color: '#facc15', badge: '🥇' },
  platinum: { id: 'platinum', label: 'Platinum', color: '#38bdf8', badge: '💎' },
  legendary: { id: 'legendary', label: 'Legendary', color: '#c084fc', badge: '👑' },
});

export const ACHIEVEMENTS_CATALOG = Object.freeze([
  // A. Campaign (12)
  { id: 'first_flight', name: 'First Flight', desc: 'Memulai permainan pertama.', category: 'campaign', tier: 'bronze' },
  { id: 'first_blood', name: 'First Blood', desc: 'Mengalahkan boss pertama.', category: 'campaign', tier: 'bronze' },
  { id: 'retro_pilot', name: 'Retro Pilot', desc: 'Menyelesaikan Classic Level 1.', category: 'campaign', tier: 'bronze' },
  { id: 'nokia_legend', name: 'Nokia Legend', desc: 'Menamatkan Classic Campaign.', category: 'campaign', tier: 'gold' },
  { id: 'planetary_defender', name: 'Planetary Defender', desc: 'Menyelesaikan Modern Chapter I.', category: 'campaign', tier: 'bronze' },
  { id: 'galactic_hero', name: 'Galactic Hero', desc: 'Menyelesaikan Modern Chapter II.', category: 'campaign', tier: 'silver' },
  { id: 'cosmic_guardian', name: 'Cosmic Guardian', desc: 'Menyelesaikan Modern Chapter III.', category: 'campaign', tier: 'silver' },
  { id: 'universal_protector', name: 'Universal Protector', desc: 'Menyelesaikan Modern Chapter IV.', category: 'campaign', tier: 'gold' },
  { id: 'multiverse_champion', name: 'Multiverse Champion', desc: 'Menamatkan Modern Campaign.', category: 'campaign', tier: 'platinum' },
  { id: 'master_of_time', name: 'Master of Time', desc: 'Mengalahkan Kang the Conqueror.', category: 'campaign', tier: 'gold' },
  { id: 'god_slayer', name: 'God Slayer', desc: 'Mengalahkan God Emperor Doom.', category: 'campaign', tier: 'platinum' },
  { id: 'escape_battleworld', name: 'Escape from Battleworld', desc: 'Menyelesaikan Battleworld Escape Sequence.', category: 'campaign', tier: 'platinum' },

  // B. Combat (10)
  { id: 'rookie_hunter', name: 'Rookie Hunter', desc: 'Mengalahkan 100 musuh.', category: 'combat', tier: 'bronze', target: 100 },
  { id: 'veteran_hunter', name: 'Veteran Hunter', desc: 'Mengalahkan 1.000 musuh.', category: 'combat', tier: 'silver', target: 1000 },
  { id: 'galactic_hunter', name: 'Galactic Hunter', desc: 'Mengalahkan 10.000 musuh.', category: 'combat', tier: 'gold', target: 10000 },
  { id: 'boss_hunter', name: 'Boss Hunter', desc: 'Mengalahkan 25 boss.', category: 'combat', tier: 'silver', target: 25 },
  { id: 'boss_destroyer', name: 'Boss Destroyer', desc: 'Mengalahkan 100 boss.', category: 'combat', tier: 'gold', target: 100 },
  { id: 'untouchable', name: 'Untouchable', desc: 'Mengalahkan boss tanpa menerima damage.', category: 'combat', tier: 'gold' },
  { id: 'sharpshooter', name: 'Sharpshooter', desc: 'Mencapai akurasi minimal 80% (min. 20 tembakan).', category: 'combat', tier: 'silver' },
  { id: 'bomb_specialist', name: 'Bomb Specialist', desc: 'Menggunakan 25 Mega Bomb.', category: 'combat', tier: 'bronze', target: 25 },
  { id: 'bomb_master', name: 'Bomb Master', desc: 'Menggunakan 100 Mega Bomb.', category: 'combat', tier: 'silver', target: 100 },
  { id: 'power_collector', name: 'Power Collector', desc: 'Mengumpulkan 250 power-up.', category: 'combat', tier: 'silver', target: 250 },

  // C. Survival (7)
  { id: 'first_survivor', name: 'First Survivor', desc: 'Mencapai gelombang 5 Survival.', category: 'survival', tier: 'bronze' },
  { id: 'wave_breaker', name: 'Wave Breaker', desc: 'Mencapai gelombang 10 Survival.', category: 'survival', tier: 'silver' },
  { id: 'survival_expert', name: 'Survival Expert', desc: 'Mencapai gelombang 25 Survival.', category: 'survival', tier: 'gold' },
  { id: 'cosmic_survivor', name: 'Cosmic Survivor', desc: 'Mencapai gelombang 40 Modern Survival.', category: 'survival', tier: 'gold' },
  { id: 'multiverse_survivor', name: 'Multiverse Survivor', desc: 'Mencapai gelombang 50 Modern Survival.', category: 'survival', tier: 'platinum' },
  { id: 'endless_warrior', name: 'Endless Warrior', desc: 'Mencapai gelombang 75 Modern Survival.', category: 'survival', tier: 'platinum' },
  { id: 'immortal_legend', name: 'Immortal Legend', desc: 'Mencapai gelombang 100 Modern Survival.', category: 'survival', tier: 'legendary' },

  // D. Boss Rush (6)
  { id: 'boss_challenger', name: 'Boss Challenger', desc: 'Mengalahkan 3 boss dalam satu Boss Rush.', category: 'bossRush', tier: 'bronze' },
  { id: 'retro_conqueror', name: 'Retro Conqueror', desc: 'Menyelesaikan Classic Boss Rush.', category: 'bossRush', tier: 'gold' },
  { id: 'cosmic_challenger', name: 'Cosmic Challenger', desc: 'Mengalahkan 9 boss dalam satu Modern Boss Rush.', category: 'bossRush', tier: 'silver' },
  { id: 'universal_challenger', name: 'Universal Challenger', desc: 'Mengalahkan 12 boss dalam satu Modern Boss Rush.', category: 'bossRush', tier: 'gold' },
  { id: 'boss_rush_master', name: 'Boss Rush Master', desc: 'Menyelesaikan Modern Boss Rush (15 Boss).', category: 'bossRush', tier: 'platinum' },
  { id: 'ultimate_conqueror', name: 'Ultimate Conqueror', desc: 'Menyelesaikan Modern Boss Rush pada Sulit.', category: 'bossRush', tier: 'legendary' },

  // E. Mastery & Collection (5)
  { id: 'classic_master', name: 'Classic Master', desc: 'Menamatkan Classic Campaign pada Sulit.', category: 'mastery', tier: 'platinum' },
  { id: 'modern_master', name: 'Modern Master', desc: 'Menamatkan Modern Campaign pada Sulit.', category: 'mastery', tier: 'legendary' },
  { id: 'weapon_collector', name: 'Weapon Collector', desc: 'Menggunakan seluruh 6 tipe senjata utama.', category: 'mastery', tier: 'silver' },
  { id: 'multiverse_explorer', name: 'Multiverse Explorer', desc: 'Menyelesaikan 8 level Classic dan 15 level Modern.', category: 'mastery', tier: 'platinum' },
  { id: 'space_impact_legend', name: 'Space Impact Legend', desc: 'Membuka seluruh 39 pencapaian lainnya.', category: 'mastery', tier: 'legendary' },

  // F. Chapter VI — Beyond the Multiverse (5)
  { id: 'nexus_explorer', name: 'Nexus Explorer', desc: 'Menyelesaikan Level 16 — The Fractured Nexus.', category: 'campaign', tier: 'gold' },
  { id: 'machine_breaker', name: 'Machine Breaker', desc: 'Menyelesaikan Level 17 — The Machine Dominion.', category: 'campaign', tier: 'gold' },
  { id: 'beyond_eternity', name: 'Beyond Eternity', desc: 'Menyelesaikan Level 18 — The Eternity Rift.', category: 'campaign', tier: 'platinum' },
  { id: 'void_conqueror', name: 'Void Conqueror', desc: 'Menyelesaikan Level 19 — The Endless Void.', category: 'campaign', tier: 'platinum' },
  { id: 'eternal_champion', name: 'Eternal Champion', desc: 'Menamatkan Chapter VI (Level 20 — The Origin Beyond).', category: 'mastery', tier: 'legendary' },
]);
