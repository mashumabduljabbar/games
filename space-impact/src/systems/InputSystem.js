const KEY_BINDINGS = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'fire',
  KeyX: 'special',
  KeyQ: 'skill',
};

const PREVENT_DEFAULT_CODES = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

export class InputSystem {
  constructor({ onPauseToggle = null } = {}) {
    this.onPauseToggle = onPauseToggle;

    this.keyboardState = {
      up: false,
      down: false,
      left: false,
      right: false,
      fire: false,
      special: false,
      skill: false,
    };

    // Map<pointerId, actionName> for reliable multitouch tracking
    this.pointerActions = new Map();
    this.sensitivity = 1.0;
    this.deadzone = 0.1;
    this.joystickMaxRadius = 50;
    this.joystickPointerId = null;
    this.joystickVector = { x: 0, y: 0 };
    this.floatingJoystickEnabled = false;
    this.floatingJoystickPointerId = null;
    this.floatingOrigin = null;
    this.floatingVector = { x: 0, y: 0 };
    this._floatingBaseEl = null;
    this._floatingKnobEl = null;
    this.dragPointerId = null;
    this.dragOrigin = null;
    this.dragLastPos = null;
    this.dragVector = { x: 0, y: 0 };
    this.dragEnabled = false;
    this.dragFollowFinger = false;
    this.circularDpadPointerId = null;
    this.circularDpadVector = { x: 0, y: 0 };
    this._circularDpadEl = null;
    this.virtualRotationDegrees = 0;
    this._specialLatch = false;
    this._specialJustPressed = false;
    this._skillLatch = false;
    this._boundCleanups = [];

    this._handleKeyDown = this._handleKeyDown.bind(this);
    this._handleKeyUp = this._handleKeyUp.bind(this);
    this._handleBlur = this._handleBlur.bind(this);
    this._handleVisibilityChange = this._handleVisibilityChange.bind(this);
  }

  attachKeyboard(targetWindow = globalThis.window, targetDocument = globalThis.document) {
    if (!targetWindow) return;
    targetWindow.addEventListener('keydown', this._handleKeyDown);
    targetWindow.addEventListener('keyup', this._handleKeyUp);
    targetWindow.addEventListener('blur', this._handleBlur);
    targetWindow.addEventListener('orientationchange', this._handleBlur);

    if (targetDocument) {
      targetDocument.addEventListener('visibilitychange', this._handleVisibilityChange);
    }

    this._boundCleanups.push(() => {
      targetWindow.removeEventListener('keydown', this._handleKeyDown);
      targetWindow.removeEventListener('keyup', this._handleKeyUp);
      targetWindow.removeEventListener('blur', this._handleBlur);
      targetWindow.removeEventListener('orientationchange', this._handleBlur);
      if (targetDocument) {
        targetDocument.removeEventListener('visibilitychange', this._handleVisibilityChange);
      }
    });
  }

  bindTouchButton(element, action) {
    if (!element) return;

    const onPointerDown = (event) => {
      event.preventDefault();
      if (element.setPointerCapture) {
        try {
          element.setPointerCapture(event.pointerId);
        } catch {
          // Ignore capture errors on synthetic events
        }
      }
      this.pointerActions.set(event.pointerId, action);
      element.classList.add('is-pressed');
    };

    const releasePointer = (event) => {
      if (this.pointerActions.has(event.pointerId)) {
        this.pointerActions.delete(event.pointerId);
      }
      if (!this._hasActionPointer(action)) {
        element.classList.remove('is-pressed');
      }
    };

    element.addEventListener('pointerdown', onPointerDown);
    element.addEventListener('pointerup', releasePointer);
    element.addEventListener('pointercancel', releasePointer);
    element.addEventListener('lostpointercapture', releasePointer);

    this._boundCleanups.push(() => {
      element.removeEventListener('pointerdown', onPointerDown);
      element.removeEventListener('pointerup', releasePointer);
      element.removeEventListener('pointercancel', releasePointer);
      element.removeEventListener('lostpointercapture', releasePointer);
    });
  }

  _hasActionPointer(action) {
    for (const activeAction of this.pointerActions.values()) {
      if (activeAction === action) return true;
    }
    return false;
  }

  _handleKeyDown(event) {
    if (event.code === 'KeyP' || event.code === 'Escape') {
      if (!event.repeat && this.onPauseToggle) {
        this.onPauseToggle();
      }
      return;
    }

    const action = KEY_BINDINGS[event.code];
    if (!action) return;

    if (PREVENT_DEFAULT_CODES.has(event.code)) {
      event.preventDefault();
    }
    this.keyboardState[action] = true;
  }

  _handleKeyUp(event) {
    const action = KEY_BINDINGS[event.code];
    if (!action) return;
    this.keyboardState[action] = false;
  }

  _handleBlur() {
    this.reset();
  }

  _handleVisibilityChange() {
    if (globalThis.document && globalThis.document.hidden) {
      this.reset();
    }
  }

  setSensitivity(value) {
    this.sensitivity = Math.max(0.5, Math.min(2.0, Number(value) || 1.0));
  }

  setDeadzone(value) {
    this.deadzone = Math.max(0.05, Math.min(0.3, Number(value) || 0.1));
  }

  setJoystickMaxRadius(radiusPx) {
    this.joystickMaxRadius = Math.max(36, Math.min(80, Number(radiusPx) || 50));
  }

  setFloatingJoystickEnabled(enabled) {
    this.floatingJoystickEnabled = Boolean(enabled);
    if (!this.floatingJoystickEnabled) {
      this._resetFloatingJoystick();
    }
  }

  setVirtualRotationDegrees(deg) {
    const norm = ((Number(deg) || 0) % 360 + 360) % 360;
    this.virtualRotationDegrees = norm === 90 ? 90 : 0;
  }

  transformDeltaForRotation(dx, dy) {
    if (this.virtualRotationDegrees === 90) {
      // Container rotated +90deg CW: visual +X is screen +Y, visual +Y is screen -X
      return { dx: dy, dy: -dx };
    }
    return { dx, dy };
  }

  computeAnalogVector(dx, dy, maxRadius = this.joystickMaxRadius) {
    const rot = this.transformDeltaForRotation(dx, dy);
    dx = rot.dx;
    dy = rot.dy;
    const dist = Math.hypot(dx, dy);
    if (dist === 0 || maxRadius <= 0) {
      return { x: 0, y: 0, clampedX: 0, clampedY: 0, magnitude: 0 };
    }

    const clampedDist = Math.min(dist, maxRadius);
    const dirX = dx / dist;
    const dirY = dy / dist;
    const clampedX = dirX * clampedDist;
    const clampedY = dirY * clampedDist;

    const rawMag = clampedDist / maxRadius;
    if (rawMag < this.deadzone) {
      return { x: 0, y: 0, clampedX, clampedY, magnitude: 0 };
    }

    const rescaled = (rawMag - this.deadzone) / (1 - this.deadzone);
    const scaledMag = Math.min(1, rescaled * this.sensitivity);
    return {
      x: dirX * scaledMag,
      y: dirY * scaledMag,
      clampedX,
      clampedY,
      magnitude: scaledMag,
    };
  }

  _resetFloatingJoystick() {
    this.floatingJoystickPointerId = null;
    this.floatingOrigin = null;
    this.floatingVector.x = 0;
    this.floatingVector.y = 0;
    if (this._floatingBaseEl) {
      this._floatingBaseEl.classList.remove('is-active');
    }
    if (this._floatingKnobEl) {
      this._floatingKnobEl.style.transform = 'translate(0px, 0px)';
    }
  }

  bindFloatingJoystick(zoneEl, baseEl, knobEl) {
    if (!zoneEl || !baseEl || !knobEl) return;
    this._floatingBaseEl = baseEl;
    this._floatingKnobEl = knobEl;

    const onDown = (e) => {
      if (!this.floatingJoystickEnabled || this.floatingJoystickPointerId !== null) return;
      e.preventDefault();
      this.floatingJoystickPointerId = e.pointerId;
      try { zoneEl.setPointerCapture?.(e.pointerId); } catch {}

      const zoneRect = zoneEl.getBoundingClientRect();
      const localX = e.clientX - zoneRect.left;
      const localY = e.clientY - zoneRect.top;
      this.floatingOrigin = { x: e.clientX, y: e.clientY };
      this.floatingVector.x = 0;
      this.floatingVector.y = 0;

      baseEl.style.left = `${localX}px`;
      baseEl.style.top = `${localY}px`;
      baseEl.classList.add('is-active');
      knobEl.style.transform = 'translate(0px, 0px)';
    };

    const onMove = (e) => {
      if (!this.floatingJoystickEnabled || e.pointerId !== this.floatingJoystickPointerId || !this.floatingOrigin) {
        return;
      }
      e.preventDefault();
      const dx = e.clientX - this.floatingOrigin.x;
      const dy = e.clientY - this.floatingOrigin.y;
      const vec = this.computeAnalogVector(dx, dy, this.joystickMaxRadius);
      this.floatingVector.x = vec.x;
      this.floatingVector.y = vec.y;
      knobEl.style.transform = `translate(${vec.clampedX}px, ${vec.clampedY}px)`;
    };

    const onUp = (e) => {
      if (e.pointerId !== this.floatingJoystickPointerId) return;
      this._resetFloatingJoystick();
    };

    zoneEl.addEventListener('pointerdown', onDown);
    zoneEl.addEventListener('pointermove', onMove);
    zoneEl.addEventListener('pointerup', onUp);
    zoneEl.addEventListener('pointercancel', onUp);
    zoneEl.addEventListener('lostpointercapture', onUp);

    this._boundCleanups.push(() => {
      zoneEl.removeEventListener('pointerdown', onDown);
      zoneEl.removeEventListener('pointermove', onMove);
      zoneEl.removeEventListener('pointerup', onUp);
      zoneEl.removeEventListener('pointercancel', onUp);
      zoneEl.removeEventListener('lostpointercapture', onUp);
    });
  }

  setDragEnabled(enabled) {
    this.dragEnabled = Boolean(enabled);
    if (!this.dragEnabled) {
      this.dragPointerId = null;
      this.dragLastPos = null;
      this.dragVector.x = 0;
      this.dragVector.y = 0;
    }
  }

  bindJoystick(baseEl, knobEl) {
    if (!baseEl || !knobEl) return;

    const updateKnob = (clientX, clientY) => {
      const rect = baseEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const radius = Math.max(36, Math.min(this.joystickMaxRadius, rect.width * 0.42 || this.joystickMaxRadius));
      const vec = this.computeAnalogVector(dx, dy, radius);
      this.joystickVector.x = vec.x;
      this.joystickVector.y = vec.y;
      knobEl.style.transform = `translate(${vec.clampedX}px, ${vec.clampedY}px)`;
    };

    const onDown = (e) => {
      e.preventDefault();
      if (this.joystickPointerId !== null) return;
      this.joystickPointerId = e.pointerId;
      try { baseEl.setPointerCapture?.(e.pointerId); } catch {}
      updateKnob(e.clientX, e.clientY);
    };

    const onMove = (e) => {
      if (e.pointerId !== this.joystickPointerId) return;
      e.preventDefault();
      updateKnob(e.clientX, e.clientY);
    };

    const onUp = (e) => {
      if (e.pointerId !== this.joystickPointerId) return;
      this.joystickPointerId = null;
      this.joystickVector.x = 0;
      this.joystickVector.y = 0;
      knobEl.style.transform = 'translate(0px, 0px)';
    };

    baseEl.addEventListener('pointerdown', onDown);
    baseEl.addEventListener('pointermove', onMove);
    baseEl.addEventListener('pointerup', onUp);
    baseEl.addEventListener('pointercancel', onUp);
    baseEl.addEventListener('lostpointercapture', onUp);
    this._boundCleanups.push(() => {
      baseEl.removeEventListener('pointerdown', onDown);
      baseEl.removeEventListener('pointermove', onMove);
      baseEl.removeEventListener('pointerup', onUp);
      baseEl.removeEventListener('pointercancel', onUp);
      baseEl.removeEventListener('lostpointercapture', onUp);
    });
  }

  /**
   * Circular D-Pad (v1.11.3):
   * Single circular touch area with neutral center zone, 8-way sector detection
   * (including diagonals at sector boundaries), continuous slide without lifting finger,
   * and independent pointerId for multi-touch with FIRE/BOMB/SKILL.
   */
  bindCircularDPad(padEl) {
    if (!padEl) return;
    this._circularDpadEl = padEl;

    const clearVisual = () => {
      padEl.classList.remove('is-pressed', 'is-up', 'is-down', 'is-left', 'is-right');
    };

    const updateFromPoint = (clientX, clientY) => {
      const rect = padEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const radius = Math.max(40, Math.min(rect.width, rect.height) / 2 || 64);
      const dist = Math.hypot(dx, dy);
      const neutralRadius = radius * Math.max(0.18, this.deadzone);

      clearVisual();
      padEl.classList.add('is-pressed');

      if (dist < neutralRadius) {
        this.circularDpadVector.x = 0;
        this.circularDpadVector.y = 0;
        return;
      }

      // 8-direction sector snapping with 22.5-degree boundaries
      const angle = Math.atan2(dy, dx); // -PI..PI
      const octant = Math.round(angle / (Math.PI / 4));
      const snapAngle = octant * (Math.PI / 4);
      const mag = Math.min(1, this.sensitivity);
      const vx = Math.cos(snapAngle) * mag;
      const vy = Math.sin(snapAngle) * mag;

      this.circularDpadVector.x = Math.abs(vx) < 0.01 ? 0 : Math.max(-1, Math.min(1, vx));
      this.circularDpadVector.y = Math.abs(vy) < 0.01 ? 0 : Math.max(-1, Math.min(1, vy));

      if (this.circularDpadVector.y < -0.2) padEl.classList.add('is-up');
      if (this.circularDpadVector.y > 0.2) padEl.classList.add('is-down');
      if (this.circularDpadVector.x < -0.2) padEl.classList.add('is-left');
      if (this.circularDpadVector.x > 0.2) padEl.classList.add('is-right');
    };

    const onDown = (e) => {
      if (this.circularDpadPointerId !== null) return;
      e.preventDefault();
      this.circularDpadPointerId = e.pointerId;
      try { padEl.setPointerCapture?.(e.pointerId); } catch {}
      updateFromPoint(e.clientX, e.clientY);
    };

    const onMove = (e) => {
      if (e.pointerId !== this.circularDpadPointerId) return;
      e.preventDefault();
      updateFromPoint(e.clientX, e.clientY);
    };

    const onUp = (e) => {
      if (e.pointerId !== this.circularDpadPointerId) return;
      this.circularDpadPointerId = null;
      this.circularDpadVector.x = 0;
      this.circularDpadVector.y = 0;
      clearVisual();
    };

    padEl.addEventListener('pointerdown', onDown);
    padEl.addEventListener('pointermove', onMove);
    padEl.addEventListener('pointerup', onUp);
    padEl.addEventListener('pointercancel', onUp);
    padEl.addEventListener('lostpointercapture', onUp);
    this._boundCleanups.push(() => {
      padEl.removeEventListener('pointerdown', onDown);
      padEl.removeEventListener('pointermove', onMove);
      padEl.removeEventListener('pointerup', onUp);
      padEl.removeEventListener('pointercancel', onUp);
      padEl.removeEventListener('lostpointercapture', onUp);
    });
  }

  bindTouchDrag(canvasEl) {
    if (!canvasEl) return;

    const onDown = (e) => {
      if (!this.dragEnabled || this.dragPointerId !== null) return;
      e.preventDefault();
      this.dragPointerId = e.pointerId;
      this.dragOrigin = { x: e.clientX, y: e.clientY };
      this.dragLastPos = { x: e.clientX, y: e.clientY };
      this.dragVector.x = 0;
      this.dragVector.y = 0;
      try { canvasEl.setPointerCapture?.(e.pointerId); } catch {}
    };

    const onMove = (e) => {
      if (!this.dragEnabled || e.pointerId !== this.dragPointerId || !this.dragOrigin) return;
      e.preventDefault();
      const dxAnchor = e.clientX - this.dragOrigin.x;
      const dyAnchor = e.clientY - this.dragOrigin.y;
      const rect = canvasEl.getBoundingClientRect ? canvasEl.getBoundingClientRect() : { width: 360, height: 640 };
      const refRadius = Math.max(36, Math.min(80, Math.min(rect.width || 360, rect.height || 640) * 0.16));

      // Continuous 8-way / 360-degree relative drag vector (works smoothly for vertical & diagonal swipes)
      const vec = this.computeAnalogVector(dxAnchor, dyAnchor, refRadius);
      this.dragVector.x = vec.x;
      this.dragVector.y = vec.y;
      this.dragLastPos = { x: e.clientX, y: e.clientY };

      // Optional follow-finger anchor recentering when dragged far beyond refRadius
      if (this.dragFollowFinger && Math.hypot(dxAnchor, dyAnchor) > refRadius * 1.4) {
        this.dragOrigin = {
          x: e.clientX - vec.clampedX,
          y: e.clientY - vec.clampedY,
        };
      }
    };

    const onUp = (e) => {
      if (e.pointerId !== this.dragPointerId) return;
      this.dragPointerId = null;
      this.dragOrigin = null;
      this.dragLastPos = null;
      this.dragVector.x = 0;
      this.dragVector.y = 0;
    };

    canvasEl.addEventListener('pointerdown', onDown);
    canvasEl.addEventListener('pointermove', onMove);
    canvasEl.addEventListener('pointerup', onUp);
    canvasEl.addEventListener('pointercancel', onUp);
    canvasEl.addEventListener('lostpointercapture', onUp);
    this._boundCleanups.push(() => {
      canvasEl.removeEventListener('pointerdown', onDown);
      canvasEl.removeEventListener('pointermove', onMove);
      canvasEl.removeEventListener('pointerup', onUp);
      canvasEl.removeEventListener('pointercancel', onUp);
      canvasEl.removeEventListener('lostpointercapture', onUp);
    });
  }

  reset() {
    this.keyboardState.up = false;
    this.keyboardState.down = false;
    this.keyboardState.left = false;
    this.keyboardState.right = false;
    this.keyboardState.fire = false;
    this.keyboardState.special = false;
    this.keyboardState.skill = false;
    this.pointerActions.clear();
    this.joystickPointerId = null;
    this.joystickVector.x = 0;
    this.joystickVector.y = 0;
    this._resetFloatingJoystick();
    this.dragPointerId = null;
    this.dragOrigin = null;
    this.dragLastPos = null;
    this.dragVector.x = 0;
    this.dragVector.y = 0;
    this.circularDpadPointerId = null;
    this.circularDpadVector.x = 0;
    this.circularDpadVector.y = 0;
    if (this._circularDpadEl) {
      this._circularDpadEl.classList.remove('is-pressed', 'is-up', 'is-down', 'is-left', 'is-right');
    }
    this._specialLatch = false;
    this._specialJustPressed = false;
    this._skillLatch = false;

    if (globalThis.document) {
      const pressed = globalThis.document.querySelectorAll('.touch-btn.is-pressed');
      pressed.forEach((el) => el.classList.remove('is-pressed'));
      const knob = globalThis.document.getElementById('joystick-knob');
      if (knob) knob.style.transform = 'translate(0px, 0px)';
    }
  }

  consumeSpecialPress() {
    const specialHeld = this.keyboardState.special || this._hasActionPointer('special');
    if (specialHeld && !this._specialLatch) {
      this._specialLatch = true;
      return true;
    }
    if (!specialHeld) {
      this._specialLatch = false;
    }
    return false;
  }

  consumeSkillPress() {
    const skillHeld = this.keyboardState.skill || this._hasActionPointer('skill');
    if (skillHeld && !this._skillLatch) {
      this._skillLatch = true;
      return true;
    }
    if (!skillHeld) {
      this._skillLatch = false;
    }
    return false;
  }

  getState() {
    const up = this.keyboardState.up || this._hasActionPointer('up');
    const down = this.keyboardState.down || this._hasActionPointer('down');
    const left = this.keyboardState.left || this._hasActionPointer('left');
    const right = this.keyboardState.right || this._hasActionPointer('right');
    const fire = this.keyboardState.fire || this._hasActionPointer('fire');
    const special = this.keyboardState.special || this._hasActionPointer('special');

    let moveX = (right ? 1 : 0) - (left ? 1 : 0);
    let moveY = (down ? 1 : 0) - (up ? 1 : 0);

    if (moveX === 0 && moveY === 0) {
      if (this.circularDpadVector.x !== 0 || this.circularDpadVector.y !== 0) {
        moveX = this.circularDpadVector.x;
        moveY = this.circularDpadVector.y;
      } else if (this.floatingJoystickEnabled && (this.floatingVector.x !== 0 || this.floatingVector.y !== 0)) {
        moveX = this.floatingVector.x;
        moveY = this.floatingVector.y;
      } else if (this.joystickVector.x !== 0 || this.joystickVector.y !== 0) {
        moveX = this.joystickVector.x;
        moveY = this.joystickVector.y;
      } else if (this.dragEnabled && (this.dragVector.x !== 0 || this.dragVector.y !== 0)) {
        moveX = this.dragVector.x;
        moveY = this.dragVector.y;
        if (this.dragPointerId === null) {
          this.dragVector.x = Math.abs(this.dragVector.x) < 0.005 ? 0 : this.dragVector.x * 0.82;
          this.dragVector.y = Math.abs(this.dragVector.y) < 0.005 ? 0 : this.dragVector.y * 0.82;
        }
      }
    }

    return {
      moveX,
      moveY,
      fire,
      special,
    };
  }

  destroy() {
    this.reset();
    for (const cleanup of this._boundCleanups) {
      cleanup();
    }
    this._boundCleanups = [];
  }
}
