import { fairRandomInt } from '../utils/random.js';

export class Dice {
  static rollSingle() {
    return fairRandomInt(1, 6);
  }

  static rollDouble() {
    const d1 = fairRandomInt(1, 6);
    const d2 = fairRandomInt(1, 6);
    return { dice: [d1, d2], total: d1 + d2, hasSix: d1 === 6 || d2 === 6 };
  }
}
