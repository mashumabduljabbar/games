import { DEFAULT_SHIP_ID } from './ships.config.js';

export const BOSS_RUSH_TRANSITION_SECONDS = 5;

/**
 * Data-driven Independent Unlock Registry for Modern Boss Rush.
 * Boss 1-13 unlock 1 unit each in progression order.
 * Boss 14 unlocks both Kang the Conqueror and God Emperor Doom.
 * Boss 15 completes Modern Boss Rush.
 */
export const BOSS_RUSH_UNLOCK_MAP = Object.freeze({
  0: [DEFAULT_SHIP_ID],
  1: ['milano_vanguard'],
  2: ['sakaar_gladiator'],
  3: ['nova_corps_starblaster'],
  4: ['asgard_valkyrie'],
  5: ['muspel_phoenix'],
  6: ['thor'],
  7: ['celestial_ark'],
  8: ['iron-man-mark-85'],
  9: ['captain-marvel'],
  10: ['knowhere_mining_pod'],
  11: ['titan_dreadnought'],
  12: ['tva_chronocraft'],
  13: ['multiverse_aegis'],
  14: ['kang-conqueror', 'god-emperor-doom'],
  15: [],
});

/**
 * Expanded Boss Rush (20 Bosses — unlocks after completing Chapter VI Level 20).
 * Keeps Original 15-boss map untouched.
 */
export const EXPANDED_BOSS_RUSH_UNLOCK_MAP = Object.freeze({
  ...BOSS_RUSH_UNLOCK_MAP,
  15: ['nexus-phantom'],
  16: ['omega-dreadnought'],
  17: ['eternity-interceptor'],
  18: ['void-guardian'],
  19: ['eternal-ascendant'],
  20: [],
});
