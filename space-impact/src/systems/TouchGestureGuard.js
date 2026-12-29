export class TouchGestureGuard {
  constructor({
    gameplayElements = [],
    doubleTapThresholdMs = 300,
    isGameplayActive = () => true,
  } = {}) {
    this.gameplayElements = gameplayElements.filter(Boolean);
    this.doubleTapThresholdMs = doubleTapThresholdMs;
    this.isGameplayActive = isGameplayActive;
    this._lastTouchEndMs = 0;
    this._cleanups = [];
  }

  attach() {
    for (const el of this.gameplayElements) {
      this._attachToElement(el);
    }
  }

  _attachToElement(el) {
    const onTouchStart = (event) => {
      if (!this.isGameplayActive()) return;
      // Block multi-finger pinch zoom inside gameplay elements
      if (event.touches && event.touches.length > 1) {
        event.preventDefault();
      }
    };

    const onTouchMove = (event) => {
      if (!this.isGameplayActive()) return;
      // Prevent browser scroll / pull-to-refresh / pinch inside gameplay canvas & controls
      event.preventDefault();
    };

    const onTouchEnd = (event) => {
      if (!this.isGameplayActive()) return;
      const now = event.timeStamp || Date.now();
      if (now - this._lastTouchEndMs <= this.doubleTapThresholdMs) {
        event.preventDefault();
      }
      this._lastTouchEndMs = now;
    };

    const onGesture = (event) => {
      if (!this.isGameplayActive()) return;
      event.preventDefault();
    };

    const onContextMenu = (event) => {
      event.preventDefault();
    };

    const onDragStart = (event) => {
      event.preventDefault();
    };

    const onSelectStart = (event) => {
      event.preventDefault();
    };

    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: false });
    el.addEventListener('gesturestart', onGesture, { passive: false });
    el.addEventListener('gesturechange', onGesture, { passive: false });
    el.addEventListener('contextmenu', onContextMenu);
    el.addEventListener('dragstart', onDragStart);
    el.addEventListener('selectstart', onSelectStart);

    this._cleanups.push(() => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('gesturestart', onGesture);
      el.removeEventListener('gesturechange', onGesture);
      el.removeEventListener('contextmenu', onContextMenu);
      el.removeEventListener('dragstart', onDragStart);
      el.removeEventListener('selectstart', onSelectStart);
    });
  }

  destroy() {
    for (const fn of this._cleanups) fn();
    this._cleanups = [];
  }
}
