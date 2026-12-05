
/**
 * Kenya Bus Simulator
 * Sound Manager
 *
 * Procedural audio using the Web Audio API.
 * No external audio files required.
 */
export class SoundManager {
  constructor(options = {}) {
    this.options = {
      masterVolume: 0.65,
      engineVolume: 0.35,
      effectsVolume: 0.8,
      ambienceVolume: 0.3,
      ...options
    };

    this.context = null;
    this.masterGain = null;
    this.engineGain = null;
    this.effectsGain = null;
    this.ambienceGain = null;

    this.engineOscillators = [];
    this.engineFilter = null;
    this.engineActive = false;

    this.indicatorTimer = null;
    this.indicatorEnabled = false;
    this.indicatorSide = null;

    this.ambienceNodes = [];
    this.initialized = false;
    this.muted = false;
    this.disposed = false;
  }

  /**
   * Create the audio context after a user interaction.
   * Browsers generally block autoplay audio.
   */
  async initialize() {
    this.ensureAvailable();

    if (this.initialized) {
      if (this.context.state === 'suspended') {
        await this.context.resume();
      }

      return true;
    }

    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
      console.warn('Web Audio API is not supported.');
      return false;
    }

    this.context = new AudioContextClass();

    this.masterGain = this.context.createGain();
    this.engineGain = this.context.createGain();
    this.effectsGain = this.context.createGain();
    this.ambienceGain = this.context.createGain();

    this.masterGain.gain.value = this.options.masterVolume;
    this.engineGain.gain.value = this.options.engineVolume;
    this.effectsGain.gain.value = this.options.effectsVolume;
    this.ambienceGain.gain.value = this.options.ambienceVolume;

    this.engineGain.connect(this.masterGain);
    this.effectsGain.connect(this.masterGain);
    this.ambienceGain.connect(this.masterGain);

    this.masterGain.connect(this.context.destination);

    this.initialized = true;

    return true;
  }

  /**
   * Resume audio after a pause or browser suspension.
   */
  async resume() {
    if (!this.initialized) {
      return this.initialize();
    }

    if (this.context.state === 'suspended') {
      await this.context.resume();
    }

    return true;
  }

  /**
   * Create an oscillator.
   */
  createOscillator(frequency, type = 'sawtooth', destination) {
    const oscillator = this.context.createOscillator();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    oscillator.connect(destination);

    return oscillator;
  }

  /**
   * Start a procedural bus engine sound.
   */
  startEngine() {
    this.ensureInitialized();

    if (this.engineActive) {
      return;
    }

    this.engineFilter = this.context.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 450;
    this.engineFilter.Q.value = 1.2;

    this.engineFilter.connect(this.engineGain);

    const lowEngine = this.createOscillator(
      38,
      'sawtooth',
      this.engineFilter
    );

    const midEngine = this.createOscillator(
      76,
      'triangle',
      this.engineFilter
    );

    const vibration = this.createOscillator(
      19,
      'sine',
      this.engineFilter
    );

    const now = this.context.currentTime;

    lowEngine.start(now);
    midEngine.start(now);
    vibration.start(now);

    this.engineOscillators = [
      lowEngine,
      midEngine,
      vibration
    ];

    this.engineActive = true;

    this.updateEngineRPM(0);
  }

  /**
   * Change engine sound according to vehicle speed.
   *
   * speedKmh is the vehicle speed in kilometres per hour.
   */
  updateEngineRPM(speedKmh = 0, throttle = 0) {
    if (!this.engineActive || !this.initialized) {
      return;
    }

    const speed = Math.max(0, Math.min(speedKmh, 140));
    const acceleration = Math.max(0, Math.min(throttle, 1));

    const baseFrequency = 32 + speed * 1.15;
    const engineLoad = acceleration * 22;

    const frequencies = [
      baseFrequency,
      baseFrequency * 2,
      baseFrequency * 0.5
    ];

    const now = this.context.currentTime;

    this.engineOscillators.forEach((oscillator, index) => {
      oscillator.frequency.setTargetAtTime(
        frequencies[index] + engineLoad,
        now,
        0.12
      );
    });

    if (this.engineFilter) {
      this.engineFilter.frequency.setTargetAtTime(
        350 + speed * 8 + acceleration * 450,
        now,
        0.15
      );
    }
  }

  /**
   * Stop the engine sound.
   */
  stopEngine() {
    if (!this.engineActive) {
      return;
    }

    const now = this.context.currentTime;

    this.engineOscillators.forEach(oscillator => {
      try {
        oscillator.stop(now + 0.05);
      } catch {
        // Oscillator may already have stopped.
      }

      oscillator.disconnect();
    });

    this.engineOscillators = [];

    if (this.engineFilter) {
      this.engineFilter.disconnect();
      this.engineFilter = null;
    }

    this.engineActive = false;
  }

  /**
   * Play a short horn.
   */
  playHorn(duration = 0.55) {
    this.ensureInitialized();

    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(420, now);
    oscillator.frequency.setValueAtTime(510, now + 0.08);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.35, now + 0.04);
    gain.gain.setValueAtTime(0.35, now + duration * 0.7);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      now + duration
    );

    oscillator.connect(gain);
    gain.connect(this.effectsGain);

    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);

    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  }

  /**
   * Play a deeper double-tone air-horn effect.
   */
  playAirHorn(duration = 1.2) {
    this.ensureInitialized();

    const now = this.context.currentTime;
    const oscillators = [440, 554].map(frequency => {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();

      oscillator.type = 'sawtooth';
      oscillator.frequency.value = frequency;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(
        0.22,
        now + 0.08
      );

      gain.gain.setValueAtTime(
        0.22,
        now + duration * 0.75
      );

      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + duration
      );

      oscillator.connect(gain);
      gain.connect(this.effectsGain);

      oscillator.start(now);
      oscillator.stop(now + duration + 0.02);

      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };

      return oscillator;
    });

    return oscillators;
  }

  /**
   * Play a braking sound.
   */
  playBrake() {
    this.ensureInitialized();

    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    oscillator.type = 'triangle';

    oscillator.frequency.setValueAtTime(190, now);
    oscillator.frequency.exponentialRampToValueAtTime(
      65,
      now + 0.35
    );

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      now + 0.4
    );

    oscillator.connect(gain);
    gain.connect(this.effectsGain);

    oscillator.start(now);
    oscillator.stop(now + 0.42);

    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  }

  /**
   * Play a door opening or closing sound.
   */
  playDoor() {
    this.ensureInitialized();

    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    oscillator.type = 'sine';

    oscillator.frequency.setValueAtTime(180, now);
    oscillator.frequency.linearRampToValueAtTime(
      420,
      now + 0.4
    );

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(
      0.16,
      now + 0.06
    );

    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      now + 0.5
    );

    oscillator.connect(gain);
    gain.connect(this.effectsGain);

    oscillator.start(now);
    oscillator.stop(now + 0.52);

    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  }

  /**
   * Start left or right indicator.
   */
  startIndicator(side = 'left') {
    this.ensureInitialized();

    this.stopIndicator();

    if (!['left', 'right'].includes(side)) {
      throw new Error('Indicator side must be left or right.');
    }

    this.indicatorEnabled = true;
    this.indicatorSide = side;

    const beep = () => {
      if (!this.indicatorEnabled || !this.initialized) {
        return;
      }

      this.playIndicatorClick();
    };

    beep();

    this.indicatorTimer = window.setInterval(beep, 650);
  }

  /**
   * Indicator clicking sound.
   */
  playIndicatorClick() {
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    oscillator.type = 'square';
    oscillator.frequency.value = 900;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(
      0.11,
      now + 0.01
    );

    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      now + 0.12
    );

    oscillator.connect(gain);
    gain.connect(this.effectsGain);

    oscillator.start(now);
    oscillator.stop(now + 0.14);

    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  }

  /**
   * Stop indicators.
   */
  stopIndicator() {
    if (this.indicatorTimer !== null) {
      window.clearInterval(this.indicatorTimer);
      this.indicatorTimer = null;
    }

    this.indicatorEnabled = false;
    this.indicatorSide = null;
  }

  /**
   * Generate light rain ambience.
   */
  startRain() {
    this.ensureInitialized();

    this.stopRain();

    const bufferSize = this.context.sampleRate * 2;
    const buffer = this.context.createBuffer(
      1,
      bufferSize,
      this.context.sampleRate
    );

    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();

    noise.buffer = buffer;
    noise.loop = true;

    filter.type = 'lowpass';
    filter.frequency.value = 1100;

    gain.gain.value = 0.09;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceGain);

    noise.start();

    this.ambienceNodes = [noise, filter, gain];
  }

  /**
   * Stop rain ambience.
   */
  stopRain() {
    const [noise, filter, gain] = this.ambienceNodes;

    if (noise) {
      try {
        noise.stop();
      } catch {
        // Already stopped.
      }

      noise.disconnect();
    }

    filter?.disconnect();
    gain?.disconnect();

    this.ambienceNodes = [];
  }

  /**
   * Play a short notification sound.
   */
  playNotification() {
    this.ensureInitialized();

    const notes = [660, 880];

    notes.forEach((frequency, index) => {
      const now = this.context.currentTime + index * 0.13;

      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();

      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(
        0.16,
        now + 0.025
      );

      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + 0.18
      );

      oscillator.connect(gain);
      gain.connect(this.effectsGain);

      oscillator.start(now);
      oscillator.stop(now + 0.2);

      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
    });
  }

  /**
   * Set master volume from 0 to 1.
   */
  setMasterVolume(volume) {
    this.ensureInitialized();

    this.options.masterVolume = Math.max(
      0,
      Math.min(1, volume)
    );

    this.masterGain.gain.setTargetAtTime(
      this.muted ? 0 : this.options.masterVolume,
      this.context.currentTime,
      0.05
    );
  }

  setEngineVolume(volume) {
    this.ensureInitialized();

    this.options.engineVolume = Math.max(
      0,
      Math.min(1, volume)
    );

    this.engineGain.gain.setTargetAtTime(
      this.options.engineVolume,
      this.context.currentTime,
      0.05
    );
  }

  setEffectsVolume(volume) {
    this.ensureInitialized();

    this.options.effectsVolume = Math.max(
      0,
      Math.min(1, volume)
    );

    this.effectsGain.gain.setTargetAtTime(
      this.options.effectsVolume,
      this.context.currentTime,
      0.05
    );
  }

  /**
   * Mute all game audio.
   */
  mute() {
    if (!this.initialized) {
      return;
    }

    this.muted = true;

    this.masterGain.gain.setTargetAtTime(
      0,
      this.context.currentTime,
      0.05
    );
  }

  /**
   * Restore game audio.
   */
  unmute() {
    if (!this.initialized) {
      return;
    }

    this.muted = false;

    this.masterGain.gain.setTargetAtTime(
      this.options.masterVolume,
      this.context.currentTime,
      0.05
    );
  }

  ensureInitialized() {
    this.ensureAvailable();

    if (!this.initialized) {
      throw new Error(
        'Initialize SoundManager after a user interaction first.'
      );
    }
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error('SoundManager has been disposed.');
    }
  }

  /**
   * Release audio resources.
   */
  async dispose() {
    if (this.disposed) {
      return;
    }

    this.stopIndicator();
    this.stopRain();
    this.stopEngine();

    if (this.context) {
      await this.context.close();
    }

    this.initialized = false;
    this.disposed = true;

    this.context = null;
  }
}

export default SoundManager;
