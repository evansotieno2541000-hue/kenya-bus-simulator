
/**
 * Kenya Bus Simulator
 * Voice Manager
 *
 * Handles spoken announcements using the browser's
 * built-in Speech Synthesis API.
 */
export class VoiceManager {
  constructor(options = {}) {
    this.options = {
      enabled: true,
      volume: 0.9,
      rate: 1,
      pitch: 1,
      language: 'en-KE',
      ...options
    };

    this.synthesis = window.speechSynthesis || null;

    this.voices = [];
    this.selectedVoice = null;

    this.queue = [];
    this.isSpeaking = false;
    this.isMuted = false;
    this.isPaused = false;
    this.disposed = false;

    this.currentUtterance = null;
    this.listeners = new Map();

    this.announcements = {
      welcome:
        'Welcome aboard. Karibu ndani. Thank you for travelling with us.',

      boarding:
        'Passengers are welcome to board. Tafadhali panda gari.',

      departure:
        'We are now departing. Please remain seated and enjoy your journey.',

      nextStop:
        'Our next stop is {destination}. Please prepare to alight.',

      destination:
        'We have arrived at {destination}. Thank you for travelling with us.',

      full:
        'This bus is full. Please wait for the next bus.',

      fare:
        'Your fare is {fare} Kenyan shillings. Asante sana.',

      seatbelt:
        'Please remain seated and keep your belongings secure.',

      delay:
        'We apologise for the delay. Thank you for your patience.',

      accident:
        'Please remain calm. The driver is checking the situation.',

      lostItem:
        'Please check that you have all your personal belongings before leaving.',

      stopRequested:
        'A passenger has requested the next stop.'
    };

    this.initialize();
  }

  /**
   * Load available system voices.
   */
  initialize() {
    if (!this.synthesis) {
      console.warn(
        'Speech synthesis is not supported in this browser.'
      );

      return;
    }

    this.loadVoices();

    this.onVoicesChanged = () => {
      this.loadVoices();
    };

    this.synthesis.addEventListener(
      'voiceschanged',
      this.onVoicesChanged
    );
  }

  /**
   * Load and select available voices.
   */
  loadVoices() {
    if (!this.synthesis) {
      return [];
    }

    this.voices = this.synthesis.getVoices();

    const preferredLanguages = [
      'en-KE',
      'en-GB',
      'en-US'
    ];

    this.selectedVoice = null;

    for (const language of preferredLanguages) {
      const match = this.voices.find(
        voice => voice.lang.toLowerCase() === language.toLowerCase()
      );

      if (match) {
        this.selectedVoice = match;
        break;
      }
    }

    if (!this.selectedVoice && this.voices.length > 0) {
      this.selectedVoice = this.voices.find(
        voice => voice.lang.startsWith('en')
      ) || this.voices[0];
    }

    return this.voices;
  }

  /**
   * Speak a custom message.
   */
  speak(message, options = {}) {
    this.ensureAvailable();

    if (!this.options.enabled || this.isMuted) {
      return false;
    }

    if (!this.synthesis || !message) {
      return false;
    }

    const settings = {
      priority: 'normal',
      interrupt: false,
      ...options
    };

    const item = {
      message: String(message),
      options: settings
    };

    if (settings.interrupt) {
      this.stop();

      this.queue.unshift(item);
    } else if (settings.priority === 'high') {
      this.queue.unshift(item);
    } else {
      this.queue.push(item);
    }

    this.processQueue();

    return true;
  }

  /**
   * Process the announcement queue.
   */
  processQueue() {
    if (
      this.isSpeaking ||
      this.isPaused ||
      this.isMuted ||
      !this.options.enabled ||
      this.queue.length === 0 ||
      !this.synthesis
    ) {
      return;
    }

    const item = this.queue.shift();

    if (!item) {
      return;
    }

    const utterance = new SpeechSynthesisUtterance(
      item.message
    );

    const settings = item.options;

    utterance.volume = Math.max(
      0,
      Math.min(1, settings.volume ?? this.options.volume)
    );

    utterance.rate = Math.max(
      0.5,
      Math.min(2, settings.rate ?? this.options.rate)
    );

    utterance.pitch = Math.max(
      0,
      Math.min(2, settings.pitch ?? this.options.pitch)
    );

    utterance.lang =
      settings.language || this.options.language;

    if (this.selectedVoice) {
      utterance.voice = this.selectedVoice;
    }

    this.currentUtterance = utterance;
    this.isSpeaking = true;

    utterance.onstart = () => {
      this.emit('speechStarted', {
        message: item.message
      });
    };

    utterance.onend = () => {
      this.isSpeaking = false;
      this.currentUtterance = null;

      this.emit('speechEnded', {
        message: item.message
      });

      this.processQueue();
    };

    utterance.onerror = event => {
      this.isSpeaking = false;
      this.currentUtterance = null;

      this.emit('speechError', {
        message: item.message,
        error: event.error
      });

      this.processQueue();
    };

    this.synthesis.speak(utterance);
  }

  /**
   * Speak a predefined announcement.
   */
  announce(type, data = {}, options = {}) {
    this.ensureAvailable();

    const template = this.announcements[type];

    if (!template) {
      console.warn(
        `Announcement not found: ${type}`
      );

      return false;
    }

    const message = template.replace(
      /\{(\w+)\}/g,
      (match, key) => {
        return data[key] !== undefined
          ? String(data[key])
          : match;
      }
    );

    return this.speak(message, options);
  }

  /**
   * Announce a destination.
   */
  announceDestination(destination) {
    return this.announce('destination', {
      destination
    }, {
      priority: 'high'
    });
  }

  /**
   * Announce the next stop.
   */
  announceNextStop(destination) {
    return this.announce('nextStop', {
      destination
    });
  }

  /**
   * Announce the passenger fare.
   */
  announceFare(fare) {
    return this.announce('fare', {
      fare
    });
  }

  /**
   * Announce bus boarding.
   */
  announceBoarding() {
    return this.announce('boarding');
  }

  /**
   * Announce bus departure.
   */
  announceDeparture() {
    return this.announce('departure', {}, {
      priority: 'high'
    });
  }

  /**
   * Announce a passenger stop request.
   */
  announceStopRequest() {
    return this.announce('stopRequested', {}, {
      priority: 'high'
    });
  }

  /**
   * Announce a welcome message.
   */
  announceWelcome() {
    return this.announce('welcome');
  }

  /**
   * Add a custom conductor call.
   */
  conductorCall(destination) {
    const message =
      `Nairobi, Nairobi CBD, ${destination}! ` +
      'Karibu, karibu. Watu wawili mbele!';

    return this.speak(message, {
      priority: 'high',
      rate: 1.1,
      pitch: 1.12
    });
  }

  /**
   * Announce a bus stop in a Kenyan style.
   */
  conductorStopCall(destination) {
    const message =
      `Next stop, ${destination}! ` +
      'Wanaoshuka washuke. Asante!';

    return this.speak(message, {
      priority: 'high',
      rate: 1.05
    });
  }

  /**
   * Announce a delay.
   */
  announceDelay() {
    return this.announce('delay');
  }

  /**
   * Announce safety information.
   */
  announceSafety() {
    return this.announce('seatbelt', {}, {
      priority: 'high'
    });
  }

  /**
   * Pause speech playback.
   */
  pause() {
    if (!this.synthesis) {
      return;
    }

    this.synthesis.pause();
    this.isPaused = true;
  }

  /**
   * Resume speech playback.
   */
  resume() {
    if (!this.synthesis) {
      return;
    }

    this.synthesis.resume();
    this.isPaused = false;

    this.processQueue();
  }

  /**
   * Stop current speech and clear announcements.
   */
  stop() {
    if (!this.synthesis) {
      return;
    }

    this.synthesis.cancel();

    this.queue = [];
    this.currentUtterance = null;
    this.isSpeaking = false;
  }

  /**
   * Mute voice announcements.
   */
  mute() {
    this.isMuted = true;

    this.stop();

    this.emit('muted');
  }

  /**
   * Unmute voice announcements.
   */
  unmute() {
    this.isMuted = false;

    this.emit('unmuted');

    this.processQueue();
  }

  /**
   * Change voice volume.
   */
  setVolume(volume) {
    this.ensureAvailable();

    this.options.volume = Math.max(
      0,
      Math.min(1, volume)
    );
  }

  /**
   * Change speech speed.
   */
  setRate(rate) {
    this.ensureAvailable();

    this.options.rate = Math.max(
      0.5,
      Math.min(2, rate)
    );
  }

  /**
   * Change voice pitch.
   */
  setPitch(pitch) {
    this.ensureAvailable();

    this.options.pitch = Math.max(
      0,
      Math.min(2, pitch)
    );
  }

  /**
   * Select an available voice by name.
   */
  selectVoice(name) {
    this.ensureAvailable();

    const voice = this.voices.find(
      item => item.name === name
    );

    if (!voice) {
      return false;
    }

    this.selectedVoice = voice;

    return true;
  }

  /**
   * Return available voice options.
   */
  getAvailableVoices() {
    return this.voices.map(voice => ({
      name: voice.name,
      language: voice.lang,
      default: voice.default
    }));
  }

  /**
   * Enable or disable announcements.
   */
  setEnabled(enabled) {
    this.options.enabled = Boolean(enabled);

    if (!this.options.enabled) {
      this.stop();
    }
  }

  /**
   * Get current voice system status.
   */
  getState() {
    return {
      supported: Boolean(this.synthesis),
      enabled: this.options.enabled,
      muted: this.isMuted,
      speaking: this.isSpeaking,
      paused: this.isPaused,
      queuedAnnouncements: this.queue.length,
      selectedVoice: this.selectedVoice?.name || null,
      language: this.options.language
    };
  }

  /**
   * Register an event listener.
   */
  on(eventName, callback) {
    this.ensureAvailable();

    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName).add(callback);

    return () => this.off(eventName, callback);
  }

  /**
   * Remove an event listener.
   */
  off(eventName, callback) {
    const listeners = this.listeners.get(eventName);

    if (!listeners) {
      return;
    }

    listeners.delete(callback);

    if (listeners.size === 0) {
      this.listeners.delete(eventName);
    }
  }

  /**
   * Emit events.
   */
  emit(eventName, data = null) {
    const listeners = this.listeners.get(eventName);

    if (!listeners) {
      return;
    }

    listeners.forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(
          `VoiceManager event error: ${eventName}`,
          error
        );
      }
    });
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error(
        'VoiceManager has been disposed.'
      );
    }
  }

  /**
   * Release voice resources.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.stop();

    if (this.synthesis && this.onVoicesChanged) {
      this.synthesis.removeEventListener(
        'voiceschanged',
        this.onVoicesChanged
      );
    }

    this.listeners.clear();
    this.voices = [];
    this.selectedVoice = null;

    this.disposed = true;
  }
}

export default VoiceManager;
