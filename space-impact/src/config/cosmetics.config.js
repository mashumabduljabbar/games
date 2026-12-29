export const COSMETIC_VERSION = 1;
export const MAX_COSMETIC_TX_HISTORY = 120;

export const COSMETIC_CATEGORIES = Object.freeze({
  SKIN: 'skin',
  TRAIL: 'trail',
  PROJECTILE: 'projectile',
  AURA: 'aura',
  EXPLOSION: 'explosion',
  AVATAR: 'avatar',
  FRAME: 'frame',
  TITLE: 'title',
});

// 10 Skin Themes
export const SKIN_THEMES = Object.freeze([
  { id: 'skin_original', category: 'skin', name: 'Original', rarity: 'Common', tint: null, filter: 'none', unlock: { type: 'default' } },
  { id: 'skin_shadow', category: 'skin', name: 'Shadow', rarity: 'Rare', tint: '#475569', filter: 'brightness(0.75) contrast(1.25)', unlock: { type: 'level', value: 10 } },
  { id: 'skin_frost', category: 'skin', name: 'Frost', rarity: 'Rare', tint: '#38bdf8', filter: 'hue-rotate(175deg) saturate(1.2)', unlock: { type: 'modernChapter', value: 1 } },
  { id: 'skin_inferno', category: 'skin', name: 'Inferno', rarity: 'Epic', tint: '#f97316', filter: 'hue-rotate(-25deg) saturate(1.4)', unlock: { type: 'modernChapter', value: 2 } },
  { id: 'skin_cosmic', category: 'skin', name: 'Cosmic', rarity: 'Epic', tint: '#a855f7', filter: 'hue-rotate(250deg) saturate(1.35)', unlock: { type: 'modernChapter', value: 3 } },
  { id: 'skin_emerald', category: 'skin', name: 'Emerald', rarity: 'Rare', tint: '#10b981', filter: 'hue-rotate(110deg) saturate(1.25)', unlock: { type: 'shop', credits: 1800, crystals: 0 } },
  { id: 'skin_golden', category: 'skin', name: 'Golden', rarity: 'Legendary', tint: '#facc15', filter: 'sepia(0.8) saturate(2.2)', unlock: { type: 'level', value: 50 } },
  { id: 'skin_temporal', category: 'skin', name: 'Temporal', rarity: 'Legendary', tint: '#22d3ee', filter: 'hue-rotate(155deg) contrast(1.2)', unlock: { type: 'modernChapter', value: 5 } },
  { id: 'skin_legendary', category: 'skin', name: 'Legendary', rarity: 'Mythic', tint: '#f43f5e', filter: 'hue-rotate(310deg) saturate(1.5)', unlock: { type: 'bossRushComplete', mode: 'modern' } },
  { id: 'skin_divine', category: 'skin', name: 'Divine', rarity: 'Divine', tint: '#fde047', filter: 'brightness(1.18) saturate(1.3)', unlock: { type: 'level', value: 100 } },
]);

// 8 Engine Trails
export const ENGINE_TRAILS = Object.freeze([
  { id: 'trail_default', category: 'trail', name: 'Plasma Standar', rarity: 'Common', color: '#38bdf8', unlock: { type: 'default' } },
  { id: 'trail_ion', category: 'trail', name: 'Ion Biru', rarity: 'Common', color: '#60a5fa', unlock: { type: 'shop', credits: 600, crystals: 0 } },
  { id: 'trail_solar', category: 'trail', name: 'Api Surya', rarity: 'Common', color: '#fb923c', unlock: { type: 'shop', credits: 800, crystals: 0 } },
  { id: 'trail_emerald', category: 'trail', name: 'Jejak Zamrud', rarity: 'Rare', color: '#34d399', unlock: { type: 'shop', credits: 1600, crystals: 0 } },
  { id: 'trail_nebula', category: 'trail', name: 'Debu Nebula', rarity: 'Epic', color: '#c084fc', unlock: { type: 'shop', credits: 3200, crystals: 1 } },
  { id: 'trail_frost', category: 'trail', name: 'Kristal Es', rarity: 'Rare', color: '#7dd3fc', unlock: { type: 'shop', credits: 2000, crystals: 0 } },
  { id: 'trail_temporal', category: 'trail', name: 'Garis Waktu', rarity: 'Legendary', color: '#22d3ee', unlock: { type: 'shop', credits: 5500, crystals: 3 } },
  { id: 'trail_starlight', category: 'trail', name: 'Cahaya Multiverse', rarity: 'Mythic', color: '#facc15', unlock: { type: 'shop', credits: 10000, crystals: 5 } },
]);

// 8 Projectile Effects
export const PROJECTILE_COSMETICS = Object.freeze([
  { id: 'proj_default', category: 'projectile', name: 'Laser Standar', rarity: 'Common', color: '#38bdf8', unlock: { type: 'default' } },
  { id: 'proj_amber', category: 'projectile', name: 'Pulse Amber', rarity: 'Common', color: '#fbbf24', unlock: { type: 'shop', credits: 700, crystals: 0 } },
  { id: 'proj_emerald', category: 'projectile', name: 'Sinar Zamrud', rarity: 'Common', color: '#4ade80', unlock: { type: 'shop', credits: 900, crystals: 0 } },
  { id: 'proj_crimson', category: 'projectile', name: 'Plasma Merah', rarity: 'Rare', color: '#fb7185', unlock: { type: 'shop', credits: 1800, crystals: 0 } },
  { id: 'proj_violet', category: 'projectile', name: 'Energi Kosmik', rarity: 'Epic', color: '#a855f7', unlock: { type: 'shop', credits: 3500, crystals: 1 } },
  { id: 'proj_frost', category: 'projectile', name: 'Pecahan Es', rarity: 'Rare', color: '#bae6fd', unlock: { type: 'shop', credits: 2200, crystals: 0 } },
  { id: 'proj_gold', category: 'projectile', name: 'Bintang Emas', rarity: 'Legendary', color: '#fde047', unlock: { type: 'shop', credits: 6000, crystals: 3 } },
  { id: 'proj_prismatic', category: 'projectile', name: 'Prisma Galaksi', rarity: 'Mythic', color: '#e879f9', unlock: { type: 'shop', credits: 11000, crystals: 6 } },
]);

// 8 Character Auras
export const CHARACTER_AURAS = Object.freeze([
  { id: 'aura_none', category: 'aura', name: 'Tanpa Aura', rarity: 'Common', color: null, unlock: { type: 'default' } },
  { id: 'aura_spark', category: 'aura', name: 'Percikan Petir', rarity: 'Common', color: '#60a5fa', unlock: { type: 'shop', credits: 800, crystals: 0 } },
  { id: 'aura_flame', category: 'aura', name: 'Aura Api', rarity: 'Rare', color: '#f97316', unlock: { type: 'shop', credits: 1800, crystals: 0 } },
  { id: 'aura_frost', category: 'aura', name: 'Kabut Beku', rarity: 'Rare', color: '#38bdf8', unlock: { type: 'shop', credits: 2000, crystals: 0 } },
  { id: 'aura_cosmic', category: 'aura', name: 'Cahaya Kosmik', rarity: 'Epic', color: '#c084fc', unlock: { type: 'shop', credits: 3800, crystals: 2 } },
  { id: 'aura_quantum', category: 'aura', name: 'Medan Kuantum', rarity: 'Epic', color: '#22d3ee', unlock: { type: 'shop', credits: 4200, crystals: 2 } },
  { id: 'aura_royal', category: 'aura', name: 'Aura Emas', rarity: 'Legendary', color: '#facc15', unlock: { type: 'shop', credits: 7000, crystals: 4 } },
  { id: 'aura_multiverse', category: 'aura', name: 'Aura Multiverse', rarity: 'Mythic', color: '#f472b6', unlock: { type: 'shop', credits: 12000, crystals: 6 } },
]);

// 6 Explosion Effects
export const EXPLOSION_COSMETICS = Object.freeze([
  { id: 'exp_default', category: 'explosion', name: 'Ledakan Standar', rarity: 'Common', color: '#f97316', unlock: { type: 'default' } },
  { id: 'exp_blue', category: 'explosion', name: 'Ledakan Ion', rarity: 'Common', color: '#38bdf8', unlock: { type: 'shop', credits: 750, crystals: 0 } },
  { id: 'exp_emerald', category: 'explosion', name: 'Ledakan Zamrud', rarity: 'Rare', color: '#34d399', unlock: { type: 'shop', credits: 1600, crystals: 0 } },
  { id: 'exp_nova', category: 'explosion', name: 'Supernova Ungu', rarity: 'Epic', color: '#a855f7', unlock: { type: 'shop', credits: 3400, crystals: 1 } },
  { id: 'exp_solar', category: 'explosion', name: 'Kilau Emas', rarity: 'Legendary', color: '#facc15', unlock: { type: 'shop', credits: 6500, crystals: 3 } },
  { id: 'exp_void', category: 'explosion', name: 'Rift Kosmik', rarity: 'Mythic', color: '#e879f9', unlock: { type: 'shop', credits: 10500, crystals: 5 } },
]);

// 12 Pilot Avatars
export const PILOT_AVATARS = Object.freeze([
  { id: 'avatar_default', category: 'avatar', name: 'Inisial Pilot', icon: '👨‍🚀', rarity: 'Common', unlock: { type: 'default' } },
  { id: 'avatar_star', category: 'avatar', name: 'Penjelajah Bintang', icon: '⭐', rarity: 'Common', unlock: { type: 'shop', credits: 500, crystals: 0 } },
  { id: 'avatar_rocket', category: 'avatar', name: 'Ace Pilot', icon: '🚀', rarity: 'Common', unlock: { type: 'shop', credits: 600, crystals: 0 } },
  { id: 'avatar_retro', category: 'avatar', name: 'Pilot 3310', icon: '📟', rarity: 'Common', unlock: { type: 'shop', credits: 750, crystals: 0 } },
  { id: 'avatar_shield', category: 'avatar', name: 'Penjaga Orbit', icon: '🛡️', rarity: 'Rare', unlock: { type: 'shop', credits: 1500, crystals: 0 } },
  { id: 'avatar_bolt', category: 'avatar', name: 'Petir Kosmik', icon: '⚡', rarity: 'Rare', unlock: { type: 'shop', credits: 1800, crystals: 0 } },
  { id: 'avatar_fire', category: 'avatar', name: 'Api Muspelheim', icon: '🔥', rarity: 'Rare', unlock: { type: 'shop', credits: 2000, crystals: 0 } },
  { id: 'avatar_planet', category: 'avatar', name: 'Penjelajah Planet', icon: '🪐', rarity: 'Epic', unlock: { type: 'shop', credits: 3000, crystals: 1 } },
  { id: 'avatar_galaxy', category: 'avatar', name: 'Inti Galaksi', icon: '🌌', rarity: 'Epic', unlock: { type: 'shop', credits: 3500, crystals: 1 } },
  { id: 'avatar_comet', category: 'avatar', name: 'Komet Legendaris', icon: '☄️', rarity: 'Legendary', unlock: { type: 'shop', credits: 5500, crystals: 3 } },
  { id: 'avatar_crown', category: 'avatar', name: 'Mahkota Multiverse', icon: '👑', rarity: 'Mythic', unlock: { type: 'level', value: 75 } },
  { id: 'avatar_infinity', category: 'avatar', name: 'Abadi Kosmik', icon: '♾️', rarity: 'Divine', unlock: { type: 'level', value: 100 } },
]);

// 10 Profile Frames
export const PROFILE_FRAMES = Object.freeze([
  { id: 'frame_default', category: 'frame', name: 'Bingkai Standar', color: '#94a3b8', rarity: 'Common', unlock: { type: 'default' } },
  { id: 'frame_cyan', category: 'frame', name: 'Bingkai Neon', color: '#38bdf8', rarity: 'Common', unlock: { type: 'shop', credits: 600, crystals: 0 } },
  { id: 'frame_emerald', category: 'frame', name: 'Bingkai Zamrud', color: '#34d399', rarity: 'Common', unlock: { type: 'shop', credits: 800, crystals: 0 } },
  { id: 'frame_amber', category: 'frame', name: 'Bingkai Surya', color: '#fbbf24', rarity: 'Rare', unlock: { type: 'shop', credits: 1600, crystals: 0 } },
  { id: 'frame_crimson', category: 'frame', name: 'Bingkai Crimson', color: '#f43f5e', rarity: 'Rare', unlock: { type: 'shop', credits: 2000, crystals: 0 } },
  { id: 'frame_nebula', category: 'frame', name: 'Bingkai Nebula', color: '#a855f7', rarity: 'Epic', unlock: { type: 'shop', credits: 3200, crystals: 1 } },
  { id: 'frame_temporal', category: 'frame', name: 'Bingkai Temporal', color: '#22d3ee', rarity: 'Epic', unlock: { type: 'shop', credits: 4000, crystals: 2 } },
  { id: 'frame_gold', category: 'frame', name: 'Bingkai Emas', color: '#facc15', rarity: 'Legendary', unlock: { type: 'level', value: 40 } },
  { id: 'frame_mythic', category: 'frame', name: 'Bingkai Multiverse', color: '#e879f9', rarity: 'Mythic', unlock: { type: 'shop', credits: 10000, crystals: 5 } },
  { id: 'frame_divine', category: 'frame', name: 'Bingkai Ilahi', color: '#fde047', rarity: 'Divine', unlock: { type: 'level', value: 100 } },
]);

// 15 Player Titles
export const PLAYER_TITLES = Object.freeze([
  { id: 'title_rookie', category: 'title', name: 'Rookie Pilot', rarity: 'Common', unlock: { type: 'default' } },
  { id: 'title_retro_vet', category: 'title', name: 'Retro Veteran', rarity: 'Rare', unlock: { type: 'classicComplete' } },
  { id: 'title_galactic_hunter', category: 'title', name: 'Galactic Hunter', rarity: 'Common', unlock: { type: 'shop', credits: 750, crystals: 0 } },
  { id: 'title_boss_destroyer', category: 'title', name: 'Boss Destroyer', rarity: 'Rare', unlock: { type: 'achievement', id: 'first_blood' } },
  { id: 'title_cosmic_guardian', category: 'title', name: 'Cosmic Guardian', rarity: 'Epic', unlock: { type: 'modernChapter', value: 3 } },
  { id: 'title_survival_master', category: 'title', name: 'Survival Master', rarity: 'Epic', unlock: { type: 'shop', credits: 3500, crystals: 1 } },
  { id: 'title_master_of_time', category: 'title', name: 'Master of Time', rarity: 'Legendary', unlock: { type: 'achievement', id: 'master_of_time' } },
  { id: 'title_god_slayer', category: 'title', name: 'God Slayer', rarity: 'Mythic', unlock: { type: 'achievement', id: 'god_slayer' } },
  { id: 'title_frost_breaker', category: 'title', name: 'Frost Breaker', rarity: 'Common', unlock: { type: 'modernChapter', value: 1 } },
  { id: 'title_asgard_ally', category: 'title', name: 'Asgard Ally', rarity: 'Rare', unlock: { type: 'modernChapter', value: 2 } },
  { id: 'title_celestial_foe', category: 'title', name: 'Celestial Challenger', rarity: 'Epic', unlock: { type: 'modernChapter', value: 4 } },
  { id: 'title_rush_ace', category: 'title', name: 'Boss Rush Ace', rarity: 'Legendary', unlock: { type: 'bossRushComplete', mode: 'modern' } },
  { id: 'title_fleet_admiral', category: 'title', name: 'Fleet Admiral', rarity: 'Legendary', unlock: { type: 'level', value: 70 } },
  { id: 'title_supreme_cmdr', category: 'title', name: 'Supreme Commander', rarity: 'Mythic', unlock: { type: 'level', value: 90 } },
  { id: 'title_multiverse_legend', category: 'title', name: 'Multiverse Legend', rarity: 'Divine', unlock: { type: 'level', value: 100 } },
]);

export const ALL_COSMETICS = Object.freeze([
  ...SKIN_THEMES,
  ...ENGINE_TRAILS,
  ...PROJECTILE_COSMETICS,
  ...CHARACTER_AURAS,
  ...EXPLOSION_COSMETICS,
  ...PILOT_AVATARS,
  ...PROFILE_FRAMES,
  ...PLAYER_TITLES,
]);

export const COSMETICS_BY_ID = Object.freeze(
  Object.fromEntries(ALL_COSMETICS.map((c) => [c.id, c]))
);

export const DEFAULT_OWNED_COSMETIC_IDS = Object.freeze(
  ALL_COSMETICS.filter((c) => c.unlock?.type === 'default').map((c) => c.id)
);

export function getCosmeticById(id) {
  return COSMETICS_BY_ID[id] || null;
}

export function formatUnlockRequirement(item) {
  const u = item?.unlock;
  if (!u || u.type === 'default') return 'Tersedia otomatis';
  if (u.type === 'level') return `Capai Level Pilot ${u.value}`;
  if (u.type === 'modernChapter') return `Selesaikan Modern Chapter ${u.value}`;
  if (u.type === 'classicComplete') return 'Selesaikan Classic Campaign';
  if (u.type === 'bossRushComplete') return 'Selesaikan Modern Boss Rush';
  if (u.type === 'achievement') return `Buka Pencapaian (${u.id})`;
  if (u.type === 'shop') {
    return `🪙 ${u.credits.toLocaleString('id-ID')}${u.crystals > 0 ? ` + 💎 ${u.crystals}` : ''}`;
  }
  return 'Terkunci';
}
