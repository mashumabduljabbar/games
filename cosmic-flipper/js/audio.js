(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.musicVolume = 0.35;
      this.sfxVolume = 0.7;
      this.muted = false;
      this.vibration = true;
      this.unlocked = false;
      this.musicTimer = null;
      this.musicStep = 0;
      this.musicPlaying = false;
      this.lastRollSound = 0;
    }

    init() {
      if (this.ctx) return;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        this.applyVolumes();
      } catch (e) {
        this.ctx = null;
      }
    }

    unlock() {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.unlocked = true;
    }

    suspend() {
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    }

    resume() {
      if (this.ctx && this.ctx.state === 'suspended' && !this.muted) {
        this.ctx.resume().catch(() => {});
      }
    }

    applyVolumes() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.02);
      this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.45, now, 0.03);
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.02);
    }

    setSettings(opts) {
      if (typeof opts.musicVolume === 'number') this.musicVolume = opts.musicVolume;
      if (typeof opts.sfxVolume === 'number') this.sfxVolume = opts.sfxVolume;
      if (typeof opts.muted === 'boolean') this.muted = opts.muted;
      if (typeof opts.vibration === 'boolean') this.vibration = opts.vibration;
      this.applyVolumes();
    }

    vibrate(pattern) {
      if (!this.vibration || this.muted) return;
      if (navigator && typeof navigator.vibrate === 'function') {
        try { navigator.vibrate(pattern); } catch (e) {}
      }
    }

    tone(freq, dur, type, vol, slideTo, dest) {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol || 0.2, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(dest || this.sfxGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    noise(dur, vol, filterFreq) {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      const sampleRate = this.ctx.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * dur));
      const buf = this.ctx.createBuffer(1, length, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq || 900;
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;
      gain.gain.setValueAtTime(vol || 0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
    }

    startMusic() {
      if (this.musicPlaying) return;
      this.musicPlaying = true;
      const bass = [73.42, 73.42, 87.31, 98.0, 110.0, 98.0, 87.31, 65.41];
      const arp = [293.66, 349.23, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0,
                   329.63, 392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0];
      this.musicTimer = global.setInterval(() => {
        if (!this.ctx || this.muted || this.ctx.state !== 'running' || this.musicVolume <= 0.01) return;
        const step = this.musicStep++;
        const bNote = bass[Math.floor(step / 2) % bass.length];
        if (step % 2 === 0) {
          this.tone(bNote, 0.22, 'sawtooth', 0.16, bNote * 0.98, this.musicGain);
        }
        const aNote = arp[step % arp.length];
        this.tone(aNote, 0.12, 'triangle', 0.11, null, this.musicGain);
        if (step % 4 === 2) {
          this.tone(aNote * 2, 0.08, 'sine', 0.06, null, this.musicGain);
        }
      }, 175);
    }

    stopMusic() {
      this.musicPlaying = false;
      if (this.musicTimer) {
        global.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }

    play(name, intensity) {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      const p = Math.min(1, Math.max(0.2, intensity || 0.7));
      switch (name) {
        case 'flipper':
          this.tone(190, 0.07, 'triangle', 0.25, 95);
          this.noise(0.03, 0.08, 1200);
          this.vibrate(12);
          break;
        case 'launch':
          this.tone(130, 0.3, 'sawtooth', 0.28 * p, 560 + 260 * p);
          this.noise(0.22, 0.18 * p, 1100);
          this.vibrate(25);
          break;
        case 'bumper':
          this.tone(420, 0.11, 'square', 0.24, 880);
          this.tone(210, 0.09, 'sine', 0.22, 110);
          this.vibrate(18);
          break;
        case 'slingshot':
          this.tone(310, 0.09, 'sawtooth', 0.22, 640);
          this.vibrate(15);
          break;
        case 'target':
          this.tone(587, 0.08, 'triangle', 0.22, 880);
          break;
        case 'lockHit':
          [440, 659].forEach((f, i) => global.setTimeout(() => this.tone(f, 0.12, 'square', 0.2), i * 60));
          this.vibrate(20);
          break;
        case 'rollover':
          this.tone(740, 0.07, 'sine', 0.16, 980);
          break;
        case 'spinner':
          this.tone(920, 0.04, 'square', 0.12, 1250);
          break;
        case 'ramp':
          [440, 554, 659, 880].forEach((f, i) => global.setTimeout(() => this.tone(f, 0.12, 'triangle', 0.22), i * 55));
          this.vibrate([15, 30, 20]);
          break;
        case 'skillShot':
          [523, 784, 1046, 1318].forEach((f, i) => global.setTimeout(() => this.tone(f, 0.14, 'triangle', 0.25), i * 50));
          this.vibrate([20, 20, 30]);
          break;
        case 'combo':
          this.tone(660, 0.1, 'triangle', 0.2, 990);
          break;
        case 'ballSaved':
          [330, 494, 659].forEach((f, i) => global.setTimeout(() => this.tone(f, 0.14, 'sine', 0.24), i * 60));
          this.vibrate([20, 25, 20]);
          break;
        case 'bonusCount':
          this.tone(520, 0.1, 'triangle', 0.18, 780);
          break;
        case 'collision':
          this.tone(160 + p * 180, 0.045, 'sine', 0.12 * p, 90);
          break;
        case 'rolling': {
          const now = performance.now();
          if (now - this.lastRollSound > 130) {
            this.lastRollSound = now;
            this.tone(110 + p * 70, 0.04, 'sine', 0.03 * p, 95);
          }
          break;
        }
        case 'missionStart':
          [330, 440, 659].forEach((f, i) => global.setTimeout(() => this.tone(f, 0.14, 'sawtooth', 0.2), i * 80));
          break;
        case 'missionComplete':
          [523, 659, 784, 1046].forEach((f, i) => global.setTimeout(() => this.tone(f, 0.18, 'triangle', 0.28), i * 85));
          this.vibrate([25, 40, 35]);
          break;
        case 'promotion':
          [392, 494, 587, 784, 988].forEach((f, i) => global.setTimeout(() => this.tone(f, 0.2, 'square', 0.2), i * 75));
          this.vibrate([30, 30, 50]);
          break;
        case 'jackpot':
          [587, 740, 880, 1175, 1480].forEach((f, i) => global.setTimeout(() => this.tone(f, 0.22, 'sawtooth', 0.26), i * 70));
          this.vibrate([40, 30, 40, 30, 60]);
          break;
        case 'superJackpot':
          [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => global.setTimeout(() => this.tone(f, 0.24, 'sawtooth', 0.3), i * 65));
          this.vibrate([50, 30, 50, 30, 80]);
          break;
        case 'multiball':
          [262, 330, 392, 523, 659, 784].forEach((f, i) => global.setTimeout(() => this.tone(f, 0.16, 'sawtooth', 0.25), i * 65));
          this.vibrate([40, 40, 60]);
          break;
        case 'extraBall':
          [440, 554, 659, 880, 1108].forEach((f, i) => global.setTimeout(() => this.tone(f, 0.19, 'triangle', 0.28), i * 70));
          this.vibrate([30, 30, 50]);
          break;
        case 'nudge':
          this.noise(0.08, 0.22, 320);
          this.vibrate(25);
          break;
        case 'tilt':
          this.tone(180, 0.35, 'sawtooth', 0.3, 65);
          this.vibrate([60, 40, 80]);
          break;
        case 'drain':
          this.tone(320, 0.35, 'sawtooth', 0.22, 90);
          break;
        case 'gameOver':
          [392, 349, 311, 261].forEach((f, i) => global.setTimeout(() => this.tone(f, 0.26, 'sawtooth', 0.24), i * 140));
          break;
      }
    }
  }

  global.CosmicAudio = new SoundEngine();
})(window);
