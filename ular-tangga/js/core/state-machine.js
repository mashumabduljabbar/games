export const GAME_STATES = Object.freeze({
  MENU: 'MENU',
  SETUP: 'SETUP',
  LOBBY: 'LOBBY',
  GAME_READY: 'GAME_READY',
  PLAYER_TURN: 'PLAYER_TURN',
  DICE_ROLLING: 'DICE_ROLLING',
  PLAYER_MOVING: 'PLAYER_MOVING',
  LADDER_CLIMBING: 'LADDER_CLIMBING',
  SNAKE_SLIDING: 'SNAKE_SLIDING',
  POWER_UP_SELECTION: 'POWER_UP_SELECTION',
  POWER_UP_ACTIVATION: 'POWER_UP_ACTIVATION',
  EXTRA_TURN: 'EXTRA_TURN',
  NEXT_PLAYER: 'NEXT_PLAYER',
  PLAYER_FINISHED: 'PLAYER_FINISHED',
  GAME_PAUSED: 'GAME_PAUSED',
  GAME_OVER: 'GAME_OVER'
});

const ALLOWED_TRANSITIONS = {
  MENU: ['SETUP', 'LOBBY', 'GAME_READY', 'PLAYER_TURN'],
  SETUP: ['MENU', 'GAME_READY', 'LOBBY'],
  LOBBY: ['MENU', 'GAME_READY'],
  GAME_READY: ['PLAYER_TURN', 'GAME_PAUSED', 'MENU'],
  PLAYER_TURN: ['DICE_ROLLING', 'POWER_UP_SELECTION', 'POWER_UP_ACTIVATION', 'NEXT_PLAYER', 'GAME_PAUSED', 'GAME_OVER'],
  POWER_UP_SELECTION: ['PLAYER_TURN', 'POWER_UP_ACTIVATION', 'GAME_PAUSED'],
  POWER_UP_ACTIVATION: ['PLAYER_TURN', 'DICE_ROLLING', 'PLAYER_MOVING', 'NEXT_PLAYER', 'GAME_PAUSED'],
  DICE_ROLLING: ['PLAYER_MOVING', 'PLAYER_TURN', 'NEXT_PLAYER', 'GAME_PAUSED'],
  PLAYER_MOVING: ['LADDER_CLIMBING', 'SNAKE_SLIDING', 'PLAYER_FINISHED', 'EXTRA_TURN', 'NEXT_PLAYER', 'GAME_OVER', 'GAME_PAUSED'],
  LADDER_CLIMBING: ['PLAYER_FINISHED', 'EXTRA_TURN', 'NEXT_PLAYER', 'GAME_OVER', 'GAME_PAUSED'],
  SNAKE_SLIDING: ['EXTRA_TURN', 'NEXT_PLAYER', 'GAME_PAUSED'],
  PLAYER_FINISHED: ['NEXT_PLAYER', 'GAME_OVER', 'GAME_PAUSED'],
  EXTRA_TURN: ['PLAYER_TURN', 'GAME_PAUSED'],
  NEXT_PLAYER: ['PLAYER_TURN', 'GAME_OVER', 'GAME_PAUSED'],
  GAME_PAUSED: [
    'GAME_READY', 'PLAYER_TURN', 'DICE_ROLLING', 'PLAYER_MOVING',
    'LADDER_CLIMBING', 'SNAKE_SLIDING', 'POWER_UP_SELECTION',
    'POWER_UP_ACTIVATION', 'EXTRA_TURN', 'NEXT_PLAYER', 'PLAYER_FINISHED', 'MENU'
  ],
  GAME_OVER: ['MENU', 'SETUP', 'GAME_READY']
};

export class StateMachine {
  constructor(initialState = GAME_STATES.MENU) {
    this.current = initialState;
    this.previousBeforePause = null;
    this.listeners = new Set();
  }

  canTransition(nextState) {
    const allowed = ALLOWED_TRANSITIONS[this.current];
    return Array.isArray(allowed) && allowed.includes(nextState);
  }

  transition(nextState, payload = null) {
    if (this.current === nextState) return true;
    if (!this.canTransition(nextState)) {
      throw new Error(`Transisi state tidak valid: ${this.current} -> ${nextState}`);
    }
    const prev = this.current;
    if (nextState === GAME_STATES.GAME_PAUSED) {
      this.previousBeforePause = prev;
    }
    this.current = nextState;
    for (const fn of this.listeners) {
      fn(nextState, prev, payload);
    }
    return true;
  }

  forceSet(state) {
    this.current = state;
  }

  pause() {
    if (this.current === GAME_STATES.GAME_PAUSED) return false;
    return this.transition(GAME_STATES.GAME_PAUSED);
  }

  resume() {
    if (this.current !== GAME_STATES.GAME_PAUSED) return false;
    const target = this.previousBeforePause || GAME_STATES.PLAYER_TURN;
    this.previousBeforePause = null;
    return this.transition(target);
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
}
