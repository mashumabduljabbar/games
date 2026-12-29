import { MODERN_CHAPTER1_LEVELS } from './chapter1.levels.js';
import { MODERN_CHAPTER2_LEVELS } from './chapter2.levels.js';
import { MODERN_CHAPTER3_LEVELS } from './chapter3.levels.js';
import { MODERN_CHAPTER4_LEVELS } from './chapter4.levels.js';
import { MODERN_CHAPTER5_LEVELS } from './chapter5.levels.js';
import { MODERN_CHAPTER6_LEVELS } from './chapter6.levels.js';

export const MODERN_LEVELS = Object.freeze([
  ...MODERN_CHAPTER1_LEVELS,
  ...MODERN_CHAPTER2_LEVELS,
  ...MODERN_CHAPTER3_LEVELS,
  ...MODERN_CHAPTER4_LEVELS,
  ...MODERN_CHAPTER5_LEVELS,
  ...MODERN_CHAPTER6_LEVELS,
]);

export function getModernLevel(levelNumber) {
  const index = Math.max(0, Math.min(MODERN_LEVELS.length - 1, (levelNumber || 1) - 1));
  return MODERN_LEVELS[index];
}
