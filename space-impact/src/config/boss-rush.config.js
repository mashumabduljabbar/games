import { DEFAULT_SHIP_ID } from './ships.config.js';

export const BOSS_RUSH_TRANSITION_SECONDS = 5;

/**
 * Data-driven Independent Unlock Registry for Modern Boss Rush (v1.10.5 Earlier Character Unlocks).
 * Characters unlock progressively starting after Boss 4 (Thor available for Boss 5 Hela) through Boss 10 (Stan Lee available for Boss 11).
 */
export const BOSS_RUSH_UNLOCK_MAP = Object.freeze({
  0: [DEFAULT_SHIP_ID],
  1: ['milano_vanguard'],
  2: ['sakaar_gladiator'],
  3: ['nova_corps_starblaster'],
  4: ['asgard_valkyrie', 'thor'],
  5: ['muspel_phoenix', 'iron-man-mark-85'],
  6: ['captain-marvel'],
  7: ['celestial_ark', 'kang-conqueror'],
  8: ['god-emperor-doom'],
  9: ['void-guardian'],
  10: ['knowhere_mining_pod', 'eternal-ascendant'],
  11: ['titan_dreadnought'],
  12: ['tva_chronocraft'],
  13: ['multiverse_aegis'],
  14: ['kang-conqueror', 'god-emperor-doom'],
  15: [],
});

/**
 * Expanded Boss Rush (20 Bosses — unlocks after completing Chapter VI Level 20).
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
