import { fairRandomInt } from '../utils/random.js';
import { generateId } from '../utils/helpers.js';

/**
 * Fair & Unpredictable Dice Algorithm (v1.1.0):
 * Combines unbiased uniform Web Crypto random integer (0..5 via rejection sampling)
 * with an interaction offset derived from holdDuration, power, timestamp, and rollId:
 *   diceResult = ((uniformRandom + interactionOffset) % 6) + 1
 * Because uniformRandom is independent and uniform on Z_6, (uniformRandom + k) mod 6
 * is mathematically guaranteed to remain strictly uniform (1/6 each) for ANY k!
 */
export class Dice {
  static computeInteractionOffset({ holdDurationMs = 0, power = 0, timestamp = 0, rollId = '' } = {}) {
    let hash = 2166136261 >>> 0;
    const str = `${Math.round(holdDurationMs)}|${Math.round(power * 10)}|${Math.round(timestamp * 100)}|${rollId}`;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    return hash % 6;
  }

  static rollSingle(meta = null) {
    const uniformRandom = fairRandomInt(0, 5);
    if (!meta) return uniformRandom + 1;
    const offset = Dice.computeInteractionOffset(meta);
    return ((uniformRandom + offset) % 6) + 1;
  }

  static rollDouble(meta = null) {
    const base = meta || { rollId: generateId('roll'), timestamp: Date.now() };
    const d1 = Dice.rollSingle({ ...base, rollId: `${base.rollId || 'r'}_1` });
    const d2 = Dice.rollSingle({ ...base, rollId: `${base.rollId || 'r'}_2` });
    return { dice: [d1, d2], total: d1 + d2, hasSix: d1 === 6 || d2 === 6 };
  }

  static getPowerBand(power) {
    const p = Math.max(0, Math.min(100, Number(power) || 0));
    if (p <= 25) return { id: 'low', label: 'Rendah', color: '#16A34A', animScale: 0.72 };
    if (p <= 50) return { id: 'medium', label: 'Sedang', color: '#EAB308', animScale: 1.0 };
    if (p <= 75) return { id: 'high', label: 'Tinggi', color: '#F97316', animScale: 1.25 };
    return { id: 'max', label: 'Maksimal', color: '#EF4444', animScale: 1.48 };
  }
}
