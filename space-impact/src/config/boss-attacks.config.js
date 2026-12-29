export const ADVANCED_BOSS_RUSH_VERSION = '1.10.6';

export const BOSS_VFX_SPRITES = Object.freeze({
  combat_drone: './assets/modern/vfx/combat_drone.png',
  cosmic_beam: './assets/modern/vfx/cosmic_beam.png',
  cosmic_orb: './assets/modern/vfx/cosmic_orb.png',
  crystal_shard: './assets/modern/vfx/crystal_shard.png',
  dimensional_portal: './assets/modern/vfx/dimensional_portal.png',
  energy_mine: './assets/modern/vfx/energy_mine.png',
  energy_shockwave: './assets/modern/vfx/energy_shockwave.png',
  energy_spear: './assets/modern/vfx/energy_spear.png',
  energy_tentacle: './assets/modern/vfx/energy_tentacle.png',
  fireball: './assets/modern/vfx/fireball.png',
  flaming_meteor: './assets/modern/vfx/flaming_meteor.png',
  flying_sword: './assets/modern/vfx/flying_sword.png',
  gravity_singularity: './assets/modern/vfx/gravity_singularity.png',
  ice_crystal: './assets/modern/vfx/ice_crystal.png',
  lightning_bolt: './assets/modern/vfx/lightning_bolt.png',
  mechanical_missile: './assets/modern/vfx/mechanical_missile.png',
  shadow_blade: './assets/modern/vfx/shadow_blade.png',
  temporal_rift: './assets/modern/vfx/temporal_rift.png',
});

export const ATTACK_TYPE_TO_VFX = Object.freeze({
  lightning_beam: 'lightning_bolt',
  energy_laser: 'cosmic_beam',
  rotating_beam: 'cosmic_beam',
  frost_wave: 'ice_crystal',
  meteor_strike: 'flaming_meteor',
  firestorm: 'fireball',
  shockwave: 'energy_shockwave',
  gravity_singularity: 'gravity_singularity',
  portal_attack: 'dimensional_portal',
  homing_barrage: 'mechanical_missile',
  bullet_wall: 'crystal_shard',
  energy_mine: 'energy_mine',
  temporal_projectile: 'temporal_rift',
  enemy_reinforcement: 'combat_drone',
  arena_hazard: 'energy_tentacle',
});

export function getVfxPathForAttack(spec) {
  const key = spec?.vfxId || ATTACK_TYPE_TO_VFX[spec?.attackType] || 'cosmic_beam';
  return BOSS_VFX_SPRITES[key] || BOSS_VFX_SPRITES.cosmic_beam;
}

export const BOSS_RUSH_VARIANTS = Object.freeze({
  standard_original: {
    id: 'standard_original',
    label: 'Standard — Original (15 Boss)',
    advanced: false,
    expanded: false,
    bossCount: 15,
    scoreCategoryKey: 'bossRush',
  },
  standard_expanded: {
    id: 'standard_expanded',
    label: 'Standard — Expanded (20 Boss)',
    advanced: false,
    expanded: true,
    bossCount: 20,
    scoreCategoryKey: 'bossRush_expanded',
  },
  advanced_original: {
    id: 'advanced_original',
    label: 'Advanced — Original (15 Boss)',
    advanced: true,
    expanded: false,
    bossCount: 15,
    scoreCategoryKey: 'bossRush_advanced_original',
  },
  advanced_expanded: {
    id: 'advanced_expanded',
    label: 'Advanced — Expanded (20 Boss)',
    advanced: true,
    expanded: true,
    bossCount: 20,
    scoreCategoryKey: 'bossRush_advanced_expanded',
  },
});

export const ADVANCED_BOSS_RUSH_MODIFIERS = Object.freeze({
  hpMultiplier: 1.5,
  damageMultiplier: 1.1,
  frequencyMultiplier: 1.15,
  maxConcurrentHazardsByDifficulty: Object.freeze({
    easy: 1,
    normal: 2,
    hard: 2,
  }),
});

export const TELEGRAPH_BY_DIFFICULTY = Object.freeze({
  easy: { min: 1.8, max: 2.5, defaultSec: 2.0 },
  normal: { min: 1.2, max: 1.8, defaultSec: 1.45 },
  hard: { min: 0.9, max: 1.4, defaultSec: 1.1 },
});

export const DYNAMIC_POWERUP_SPAWN_CONFIG = Object.freeze({
  minIntervalSeconds: 12,
  maxIntervalSeconds: 18,
  maxActiveItems: 3,
  weights: Object.freeze({
    health_recovery: 22,
    shield: 16,
    mega_bomb: 12,
    double_shot: 12,
    triple_shot: 10,
    plasma_cannon: 8,
    homing_missile: 8,
    laser_beam: 6,
    rapid_fire: 10,
    speed_boost: 8,
    score_multiplier: 6,
    extra_life: 3, // Rare so 10-life cap remains balanced
  }),
});

function mk(bossId, suffix, name, attackType, phaseRequirement, damage, opts = {}) {
  return Object.freeze({
    attackId: `${bossId}_${suffix}`,
    bossId,
    name,
    attackType,
    vfxId: opts.vfxId || ATTACK_TYPE_TO_VFX[attackType] || 'cosmic_beam',
    secondaryVfxId: opts.secondaryVfxId || null,
    phaseRequirement,
    damage,
    damageInterval: opts.damageInterval ?? 0.35,
    cooldown: opts.cooldown ?? 4.5,
    prepDuration: opts.prepDuration ?? 0.45,
    telegraphDuration: opts.telegraphDuration ?? 1.4,
    activeDuration: opts.activeDuration ?? 1.6,
    recoveryDuration: opts.recoveryDuration ?? 0.9,
    attackWeight: opts.weight ?? 10,
    hazardHeight: opts.hazardHeight ?? 96,
    targetingMode: opts.targetingMode ?? 'locked_player_y',
    visualEffect: opts.visualEffect ?? attackType,
    soundEffect: opts.soundEffect ?? attackType,
  });
}

// 20 Modern Bosses × 3 Unique Themed Attacks each = 60 Attacks
export const BOSS_ATTACK_REGISTRY = Object.freeze({
  modern_01: [
    mk('modern_01', 'frost_wave', 'Frost Wave', 'frost_wave', 1, 18, { hazardHeight: 110, vfxId: 'ice_crystal' }),
    mk('modern_01', 'ice_spear', 'Ice Crystal Barrage', 'bullet_wall', 2, 16, { hazardHeight: 90, vfxId: 'energy_spear', secondaryVfxId: 'ice_crystal' }),
    mk('modern_01', 'glacial_beam', 'Glacial Beam', 'energy_laser', 3, 22, { damageInterval: 0.35, vfxId: 'cosmic_beam', secondaryVfxId: 'ice_crystal' }),
  ],
  modern_02: [
    mk('modern_02', 'arena_laser', 'Sakaar Arena Laser', 'energy_laser', 1, 18),
    mk('modern_02', 'gladiator_drones', 'Gladiator Reinforcement', 'enemy_reinforcement', 2, 14),
    mk('modern_02', 'shock_ring', 'Champion Shockwave', 'shockwave', 3, 22),
  ],
  modern_03: [
    mk('modern_03', 'bio_pulse', 'Genetic Shockwave', 'shockwave', 1, 18),
    mk('modern_03', 'gravity_lift', 'Gravity Well', 'gravity_singularity', 2, 20),
    mk('modern_03', 'evolution_beam', 'Evolutionary Beam', 'lightning_beam', 3, 24),
  ],
  modern_04: [
    mk('modern_04', 'hammer_shock', 'Universal Hammer Shockwave', 'shockwave', 1, 20),
    mk('modern_04', 'kree_barrage', 'Kree Homing Barrage', 'homing_barrage', 2, 18),
    mk('modern_04', 'power_beam', 'Accuser Energy Beam', 'energy_laser', 3, 26),
  ],
  modern_05: [
    mk('modern_05', 'necrosword_wall', 'Necrosword Barrage', 'bullet_wall', 1, 20, { vfxId: 'flying_sword' }),
    mk('modern_05', 'asgard_mines', 'Necro Sword Rain', 'energy_mine', 2, 22, { vfxId: 'flying_sword', secondaryVfxId: 'shadow_blade' }),
    mk('modern_05', 'death_beam', 'Goddess of Death Beam', 'lightning_beam', 3, 26, { vfxId: 'shadow_blade', secondaryVfxId: 'lightning_bolt' }),
  ],
  modern_06: [
    mk('modern_06', 'meteor_rain', 'Muspelheim Meteor Strike', 'meteor_strike', 1, 22, { vfxId: 'flaming_meteor' }),
    mk('modern_06', 'firestorm', 'Eternal Firestorm', 'firestorm', 2, 24, { vfxId: 'fireball' }),
    mk('modern_06', 'twilight_beam', 'Twilight Sword Beam', 'energy_laser', 3, 28, { vfxId: 'cosmic_beam', secondaryVfxId: 'fireball' }),
  ],
  modern_07: [
    mk('modern_07', 'tendril_wall', 'Celestial Tendril Wall', 'bullet_wall', 1, 20, { vfxId: 'energy_tentacle' }),
    mk('modern_07', 'core_gravity', 'Planetary Gravity Pull', 'gravity_singularity', 2, 22, { vfxId: 'gravity_singularity' }),
    mk('modern_07', 'light_beam', 'Celestial Light Beam', 'rotating_beam', 3, 26, { vfxId: 'energy_shockwave', secondaryVfxId: 'cosmic_orb' }),
  ],
  modern_08: [
    mk('modern_08', 'shadow_portal', 'Shadow Portal Strike', 'portal_attack', 1, 22, { vfxId: 'dimensional_portal', secondaryVfxId: 'shadow_blade' }),
    mk('modern_08', 'shadow_minions', 'Shadow Beasts', 'enemy_reinforcement', 2, 18, { vfxId: 'shadow_blade' }),
    mk('modern_08', 'godbutcher_slash', 'All-Black Lightning Beam', 'lightning_beam', 3, 28, { vfxId: 'lightning_bolt', secondaryVfxId: 'shadow_blade' }),
  ],
  modern_09: [
    mk('modern_09', 'cosmic_devour', 'Gravity Singularity', 'gravity_singularity', 1, 24),
    mk('modern_09', 'world_meteor', 'Planetary Debris Meteor', 'meteor_strike', 2, 24),
    mk('modern_09', 'power_cosmic_beam', 'Power Cosmic Laser', 'energy_laser', 3, 30),
  ],
  modern_10: [
    mk('modern_10', 'judgment_beam', 'Celestial Judgment Beam', 'energy_laser', 1, 24),
    mk('modern_10', 'solar_flare', 'Creation Firestorm', 'firestorm', 2, 26),
    mk('modern_10', 'cosmic_mines', 'Star-Forge Mines', 'energy_mine', 3, 24),
  ],
  modern_11: [
    mk('modern_11', 'titan_meteor', 'Moon-Shatter Meteor Strike', 'meteor_strike', 1, 26),
    mk('modern_11', 'reality_portal', 'Space Stone Portal Attack', 'portal_attack', 2, 24),
    mk('modern_11', 'infinity_beam', 'Six-Stone Energy Beam', 'lightning_beam', 3, 32),
  ],
  modern_12: [
    mk('modern_12', 'dark_portal', 'Dark Dimension Portal', 'portal_attack', 1, 24),
    mk('modern_12', 'mindless_swarm', 'Dark Dimension Minions', 'enemy_reinforcement', 2, 20),
    mk('modern_12', 'dimensional_beam', 'Dormammu Void Laser', 'rotating_beam', 3, 30),
  ],
  modern_13: [
    mk('modern_13', 'ultron_drones', 'Multiverse Sentry Swarm', 'enemy_reinforcement', 1, 20),
    mk('modern_13', 'galaxy_blast', 'Galaxy-Buster Beam', 'energy_laser', 2, 30),
    mk('modern_13', 'shatter_shock', 'Reality Shatter Shockwave', 'shockwave', 3, 28),
  ],
  modern_14: [
    mk('modern_14', 'chrono_proj', 'Temporal Projectile Shift', 'temporal_projectile', 1, 24),
    mk('modern_14', 'time_portal', 'Chrono Portal Ambush', 'portal_attack', 2, 24),
    mk('modern_14', 'dynasty_beam', 'Conqueror Temporal Beam', 'lightning_beam', 3, 30),
  ],
  modern_15: [
    mk('modern_15', 'doom_lightning', 'God Emperor Lightning Beam', 'lightning_beam', 1, 28),
    mk('modern_15', 'battleworld_portal', 'Battleworld Reality Portal', 'portal_attack', 2, 26),
    mk('modern_15', 'divine_singularity', 'Multiverse Singularity', 'gravity_singularity', 3, 32),
  ],
  modern_16: [
    mk('modern_16', 'nexus_portal', 'Fractured Portal Attack', 'portal_attack', 1, 26),
    mk('modern_16', 'crystal_wall', 'Nexus Crystal Wall', 'bullet_wall', 2, 24),
    mk('modern_16', 'nexus_overload', 'Nexus Overload Beam', 'lightning_beam', 3, 30),
  ],
  modern_17: [
    mk('modern_17', 'mech_drones', 'Automaton Reinforcement', 'enemy_reinforcement', 1, 22),
    mk('modern_17', 'orbital_mines', 'Dominion Energy Mines', 'energy_mine', 2, 26),
    mk('modern_17', 'omega_laser', 'Omega Overdrive Laser', 'energy_laser', 3, 32),
  ],
  modern_18: [
    mk('modern_18', 'temporal_volleys', 'Temporal Projectile Volley', 'temporal_projectile', 1, 26),
    mk('modern_18', 'time_echo', 'Time Echo Portal', 'portal_attack', 2, 26),
    mk('modern_18', 'chronos_beam', 'Chronos Collapse Beam', 'rotating_beam', 3, 32),
  ],
  modern_19: [
    mk('modern_19', 'void_pull', 'Void Gravity Singularity', 'gravity_singularity', 1, 28),
    mk('modern_19', 'void_minions', 'Void Wraith Swarm', 'enemy_reinforcement', 2, 22),
    mk('modern_19', 'void_storm', 'Final Void Storm', 'arena_hazard', 3, 32),
  ],
  modern_20: [
    mk('modern_20', 'cosmic_judgment', 'Cosmic Judgment Beam', 'lightning_beam', 1, 30),
    mk('modern_20', 'reality_rift', 'Reality Fragmentation Portal', 'portal_attack', 2, 28),
    mk('modern_20', 'origin_singularity', 'Origin Singularity', 'gravity_singularity', 3, 34),
  ],
});

export function getBossAttacks(bossId) {
  return BOSS_ATTACK_REGISTRY[bossId] || BOSS_ATTACK_REGISTRY.modern_01;
}

export function getBossRushVariant(variantId) {
  return BOSS_RUSH_VARIANTS[variantId] || BOSS_RUSH_VARIANTS.standard_original;
}
