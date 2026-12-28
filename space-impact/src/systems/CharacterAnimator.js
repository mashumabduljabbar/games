export const ANIMATION_STATES = Object.freeze({
  IDLE: 'idle',
  ENTRANCE: 'entrance',
  ATTACK: 'attack',
  DAMAGE: 'damage',
  PHASE_TRANSITION: 'phase_transition',
  DEFEAT: 'defeat',
});

export class CharacterAnimator {
  constructor(config = {}) {
    this.bobAmplitude = config.bobAmplitude ?? 6;
    this.bobSpeed = config.bobSpeed ?? 3.2;
    this.reset();
  }

  reset() {
    this.state = ANIMATION_STATES.ENTRANCE;
    this.elapsed = 0;
    this.stateTimer = 0;
    this.damageFlashTimer = 0;
    this.attackTimer = 0;
    this.phaseTimer = 0;
  }

  setState(nextState, duration = 0) {
    this.state = nextState;
    this.stateTimer = duration;
    if (nextState === ANIMATION_STATES.ATTACK) {
      this.attackTimer = duration || 0.35;
    } else if (nextState === ANIMATION_STATES.DAMAGE) {
      this.damageFlashTimer = duration || 0.14;
    } else if (nextState === ANIMATION_STATES.PHASE_TRANSITION) {
      this.phaseTimer = duration || 0.8;
    }
  }

  triggerAttack() {
    this.attackTimer = 0.32;
    if (this.state === ANIMATION_STATES.IDLE) {
      this.state = ANIMATION_STATES.ATTACK;
    }
  }

  triggerDamage() {
    this.damageFlashTimer = 0.14;
  }

  triggerPhaseTransition() {
    this.phaseTimer = 0.85;
    this.state = ANIMATION_STATES.PHASE_TRANSITION;
  }

  update(dt, { entered = true, active = true } = {}) {
    this.elapsed += dt;

    if (!active) {
      this.state = ANIMATION_STATES.DEFEAT;
      return;
    }

    if (!entered) {
      this.state = ANIMATION_STATES.ENTRANCE;
      return;
    }

    if (this.damageFlashTimer > 0) {
      this.damageFlashTimer = Math.max(0, this.damageFlashTimer - dt);
    }

    if (this.phaseTimer > 0) {
      this.phaseTimer = Math.max(0, this.phaseTimer - dt);
      this.state = ANIMATION_STATES.PHASE_TRANSITION;
      return;
    }

    if (this.attackTimer > 0) {
      this.attackTimer = Math.max(0, this.attackTimer - dt);
      this.state = ANIMATION_STATES.ATTACK;
      return;
    }

    this.state = ANIMATION_STATES.IDLE;
  }

  getTransform(phaseIndex = 0) {
    const bobY = Math.sin(this.elapsed * this.bobSpeed) * this.bobAmplitude;
    let offsetX = 0;
    let offsetY = bobY;
    let scale = 1.0;
    let rotation = 0;

    if (this.state === ANIMATION_STATES.ATTACK) {
      const t = this.attackTimer / 0.32;
      offsetX = -Math.sin(t * Math.PI) * 14;
      scale = 1 + Math.sin(t * Math.PI) * 0.05;
    } else if (this.state === ANIMATION_STATES.PHASE_TRANSITION) {
      offsetX = Math.sin(this.elapsed * 45) * 6;
      scale = 1.08;
    } else if (this.state === ANIMATION_STATES.ENTRANCE) {
      rotation = -0.04;
    }

    return {
      offsetX,
      offsetY,
      scale,
      rotation,
      damageFlash: this.damageFlashTimer > 0,
      phasePulse: this.phaseTimer > 0,
      auraIntensity: 0.35 + phaseIndex * 0.25,
    };
  }
}
