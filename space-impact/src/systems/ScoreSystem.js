export class ScoreSystem {
  constructor({ comboTimeout = 3.5, maxCombo = 20, baseMultiplier = 1 } = {}) {
    this.comboTimeout = comboTimeout;
    this.maxCombo = maxCombo;
    this.baseMultiplier = baseMultiplier;
    this.reset();
  }

  reset() {
    this.score = 0;
    this.combo = 0;
    this.maxComboReached = 0;
    this.comboTimer = 0;
    this.multiplierTimer = 0;
    this.scoreMultiplier = 1;
  }

  activateMultiplier(multiplier = 2, duration = 10.0) {
    this.scoreMultiplier = multiplier;
    this.multiplierTimer = Math.max(this.multiplierTimer, duration);
  }

  addKill(basePoints) {
    this.combo = Math.min(this.maxCombo, this.combo + 1);
    if (this.combo > this.maxComboReached) {
      this.maxComboReached = this.combo;
    }
    this.comboTimer = this.comboTimeout;

    const comboBonus = 1 + (this.combo - 1) * 0.1;
    const earned = Math.round(
      basePoints * comboBonus * this.baseMultiplier * this.scoreMultiplier
    );
    this.score += earned;
    return earned;
  }

  resetCombo() {
    this.combo = 0;
    this.comboTimer = 0;
  }

  update(dt) {
    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.resetCombo();
      }
    }

    if (this.multiplierTimer > 0) {
      this.multiplierTimer -= dt;
      if (this.multiplierTimer <= 0) {
        this.multiplierTimer = 0;
        this.scoreMultiplier = 1;
      }
    }
  }
}
