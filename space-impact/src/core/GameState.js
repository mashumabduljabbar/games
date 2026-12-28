export const GAME_STATES = Object.freeze({
  IDLE: 'idle',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAME_OVER: 'gameover',
  VICTORY: 'victory',
});

export class GameState {
  constructor(eventBus = null) {
    this.eventBus = eventBus;
    this.current = GAME_STATES.IDLE;
    this.hits = 0;
    this.elapsedTime = 0;
  }

  setState(nextState) {
    if (this.current === nextState) return false;
    const previous = this.current;
    this.current = nextState;
    if (this.eventBus) {
      this.eventBus.emit('state:change', { previous, current: nextState });
    }
    return true;
  }

  is(state) {
    return this.current === state;
  }

  resetSession() {
    this.hits = 0;
    this.elapsedTime = 0;
  }
}
