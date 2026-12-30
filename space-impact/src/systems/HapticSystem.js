export const HAPTIC_PATTERNS = Object.freeze({
  fire: { pattern: 10, priority: 1, cooldownMs: 90 },
  powerup: { pattern: 35, priority: 2, cooldownMs: 120 },
  health: { pattern: 30, priority: 2, cooldownMs: 180 },
  extraLife: { pattern: [50, 30, 70], priority: 3, cooldownMs: 300 },
  playerDamaged: { pattern: 80, priority: 3, cooldownMs: 180 },
  shieldActivated: { pattern: 40, priority: 2, cooldownMs: 150 },
  shieldHit: { pattern: 25, priority: 2, cooldownMs: 120 },
  shieldBroken: { pattern: [80, 60, 100], priority: 3, cooldownMs: 250 },
  hpCritical: { pattern: [50, 80, 50], priority: 2, cooldownMs: 2500 },
  bossWarning: { pattern: [150, 80, 150], priority: 4, cooldownMs: 600 },
  bossEntrance: { pattern: [150, 80, 150], priority: 4, cooldownMs: 400 },
  bossPhase: { pattern: [80, 60, 120], priority: 4, cooldownMs: 400 },
  megaBomb: { pattern: 150, priority: 4, cooldownMs: 400 },
  skillActivated: { pattern: 40, priority: 3, cooldownMs: 150 },
  skillReady: { pattern: 20, priority: 1, cooldownMs: 300 },
  ultimateActivated: { pattern: [80, 40, 120], priority: 4, cooldownMs: 400 },
  abilityImpact: { pattern: 60, priority: 3, cooldownMs: 150 },
  bossDefeated: { pattern: [100, 50, 100], priority: 5, cooldownMs: 600 },
  gameOver: { pattern: 200, priority: 5, cooldownMs: 600 },
  chapterComplete: { pattern: [60, 40, 60, 40, 140], priority: 5, cooldownMs: 600 },
  levelUp: { pattern: [40, 35, 65], priority: 4, cooldownMs: 400 },
  rankPromotion: { pattern: [60, 40, 60, 40, 120], priority: 5, cooldownMs: 600 },
});

const INTENSITY_SCALES = Object.freeze({
  low: 0.65,
  normal: 1.0,
  high: 1.4,
});

export class HapticSystem {
  constructor({ enabled = true, intensity = 'normal', navigatorObj = null, now = null } = {}) {
    this.navigatorObj = navigatorObj || globalThis.navigator || null;
    this.now = now || (() => Date.now());
    this.enabled = Boolean(enabled);
    this.intensity = INTENSITY_SCALES[intensity] ? intensity : 'normal';
    this.lastEventTime = 0;
    this.lastPriority = 0;
    this.eventCooldowns = new Map();
  }

  isSupported() {
    return Boolean(this.navigatorObj && typeof this.navigatorObj.vibrate === 'function');
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.stop();
    }
  }

  setIntensity(intensity) {
    this.intensity = INTENSITY_SCALES[intensity] ? intensity : 'normal';
  }

  _scalePattern(pattern) {
    const scale = INTENSITY_SCALES[this.intensity] || 1.0;
    if (Array.isArray(pattern)) {
      return pattern.map((ms, idx) => (idx % 2 === 0 ? Math.max(10, Math.round(ms * scale)) : ms));
    }
    return Math.max(10, Math.round(pattern * scale));
  }

  trigger(eventName) {
    if (!this.enabled || !this.isSupported()) return false;
    if (globalThis.document && globalThis.document.hidden) return false;
    const spec = HAPTIC_PATTERNS[eventName];
    if (!spec) return false;

    const t = this.now();
    const lastForEvent = this.eventCooldowns.get(eventName) || 0;
    if (t - lastForEvent < spec.cooldownMs) return false;

    // Prevent lower-priority haptics from overriding a recent higher-priority vibration
    if (t - this.lastEventTime < 120 && spec.priority < this.lastPriority) {
      return false;
    }

    this.eventCooldowns.set(eventName, t);
    this.lastEventTime = t;
    this.lastPriority = spec.priority;

    try {
      return Boolean(this.navigatorObj.vibrate(this._scalePattern(spec.pattern)));
    } catch {
      return false;
    }
  }

  test() {
    if (!this.isSupported()) return false;
    try {
      return Boolean(this.navigatorObj.vibrate(this._scalePattern([45, 40, 70])));
    } catch {
      return false;
    }
  }

  stop() {
    if (!this.isSupported()) return;
    try {
      this.navigatorObj.vibrate(0);
    } catch {
      // ignore
    }
  }
}
