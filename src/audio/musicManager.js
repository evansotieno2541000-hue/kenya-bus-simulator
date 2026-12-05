
/**
 * Kenya Bus Simulator
 * Music Manager
 *
 * Handles background music for:
 * - Main menu
 * - Garage
 * - Driving
 * - Pause menu
 *
 * Uses HTMLAudioElement for music playback.
 */
export class MusicManager {
  constructor(options = {}) {
    this.options = {
      volume: 0.35,
      fadeDuration: 1000,
      defaultLoop: true,
      ...options
    };

    this.tracks = new Map();

    this.currentTrack = null;
    this.currentAudio = null;

    this.previousTrack = null;

    this.volume = this.options.volume;
    this.muted = false;
    this.paused = false;
    this.disposed = false;

    this.fadeInterval = null;
    this.crossfadeAudio = null;

    this.categories = {
      menu: [],
      garage: [],
      driving: [],
      pause: []
    };

    this.listeners = new Map();
  }

  /**
   * Register a music track.
   *
   * Example:
   * addTrack('menu-theme', '/assets/audio/menu-theme.mp3')
   */
  addTrack(id, source, options = {}) {
    this.ensureAvailable();

    if (!id || !source) {
      throw new Error(
        'A track ID and audio source are required.'
      );
    }

    if (this.tracks.has(id)) {
      this.removeTrack(id);
    }

    const audio = new Audio(source);

    audio.loop = options.loop ?? this.options.defaultLoop;
    audio.preload = options.preload ?? 'auto';
    audio.volume = 0;

    const track = {
      id,
      source,
      audio,
      category: options.category || 'menu',
      volume: options.volume ?? 1,
      loop: audio.loop,
      title: options.title || id,
      artist: options.artist || 'Kenya Bus Simulator',
      loaded: false
    };

    audio.addEventListener('canplaythrough', () => {
      track.loaded = true;
      this.emit('trackLoaded', track);
    }, { once: true });

    audio.addEventListener('ended', () => {
      this.emit('trackEnded', track);

      if (!audio.loop && this.currentTrack === id) {
        this.currentTrack = null;
        this.currentAudio = null;
      }
    });

    audio.addEventListener('error', () => {
      this.emit('trackError', {
        id,
        source
      });
    });

    this.tracks.set(id, track);

    if (this.categories[track.category]) {
      this.categories[track.category].push(id);
    }

    return track;
  }

  /**
   * Register multiple tracks.
   */
  addTracks(trackList = []) {
    return trackList.map(track => {
      return this.addTrack(
        track.id,
        track.source,
        track
      );
    });
  }

  /**
   * Remove a registered track.
   */
  removeTrack(id) {
    const track = this.tracks.get(id);

    if (!track) {
      return false;
    }

    if (this.currentTrack === id) {
      this.stop();
    }

    Object.values(this.categories).forEach(category => {
      const index = category.indexOf(id);

      if (index !== -1) {
        category.splice(index, 1);
      }
    });

    track.audio.pause();
    track.audio.removeAttribute('src');
    track.audio.load();

    this.tracks.delete(id);

    return true;
  }

  /**
   * Get a registered track.
   */
  getTrack(id) {
    return this.tracks.get(id) || null;
  }

  /**
   * Play a track.
   *
   * Must normally be triggered by a user interaction
   * because browsers restrict automatic audio playback.
   */
  async play(id, options = {}) {
    this.ensureAvailable();

    const track = this.tracks.get(id);

    if (!track) {
      throw new Error(`Music track not found: ${id}`);
    }

    const fade = options.fade ?? false;

    if (this.currentTrack === id && !this.paused) {
      return true;
    }

    this.previousTrack = this.currentTrack;

    if (this.currentAudio) {
      if (fade) {
        await this.fadeOutCurrent();
      } else {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      }
    }

    this.clearFade();

    this.currentTrack = id;
    this.currentAudio = track.audio;

    track.audio.loop = options.loop ?? track.loop;
    track.audio.volume = 0;

    try {
      await track.audio.play();

      this.paused = false;

      if (fade) {
        await this.fadeIn(track.audio, track.volume);
      } else {
        track.audio.volume = this.getEffectiveVolume(
          track.volume
        );
      }

      this.emit('trackChanged', track);

      return true;
    } catch (error) {
      this.currentTrack = null;
      this.currentAudio = null;

      this.emit('playError', {
        id,
        error
      });

      throw error;
    }
  }

  /**
   * Play a random track from a category.
   */
  async playRandom(category, options = {}) {
    this.ensureAvailable();

    const available = this.categories[category] || [];

    if (available.length === 0) {
      return false;
    }

    const candidates = available.filter(
      id => id !== this.currentTrack
    );

    const pool = candidates.length > 0
      ? candidates
      : available;

    const id = pool[
      Math.floor(Math.random() * pool.length)
    ];

    return this.play(id, options);
  }

  /**
   * Play the first available track in a category.
   */
  async playCategory(category, options = {}) {
    const tracks = this.categories[category] || [];

    if (tracks.length === 0) {
      return false;
    }

    return this.play(tracks[0], options);
  }

  /**
   * Fade in a track.
   */
  fadeIn(audio, targetVolume = 1) {
    return new Promise(resolve => {
      this.clearFade();

      const duration = this.options.fadeDuration;
      const steps = 20;
      const interval = duration / steps;

      let step = 0;

      const target = this.getEffectiveVolume(targetVolume);

      audio.volume = 0;

      this.fadeInterval = window.setInterval(() => {
        step++;

        audio.volume = Math.min(
          target,
          target * (step / steps)
        );

        if (step >= steps) {
          this.clearFade();
          resolve();
        }
      }, interval);
    });
  }

  /**
   * Fade out the currently playing track.
   */
  fadeOutCurrent() {
    if (!this.currentAudio) {
      return Promise.resolve();
    }

    const audio = this.currentAudio;

    return new Promise(resolve => {
      this.clearFade();

      const startingVolume = audio.volume;
      const steps = 20;
      const interval = this.options.fadeDuration / steps;

      let step = 0;

      this.fadeInterval = window.setInterval(() => {
        step++;

        audio.volume = Math.max(
          0,
          startingVolume * (1 - step / steps)
        );

        if (step >= steps) {
          this.clearFade();

          audio.pause();
          audio.currentTime = 0;

          resolve();
        }
      }, interval);
    });
  }

  /**
   * Stop music.
   */
  stop() {
    this.ensureAvailable();

    this.clearFade();

    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio.volume = 0;
    }

    this.currentTrack = null;
    this.currentAudio = null;
    this.paused = false;

    this.emit('stopped');
  }

  /**
   * Pause current music.
   */
  pause() {
    this.ensureAvailable();

    if (!this.currentAudio) {
      return;
    }

    this.currentAudio.pause();
    this.paused = true;

    this.emit('paused');
  }

  /**
   * Resume current music.
   */
  async resume() {
    this.ensureAvailable();

    if (!this.currentAudio || !this.paused) {
      return false;
    }

    try {
      await this.currentAudio.play();

      this.paused = false;

      this.emit('resumed');

      return true;
    } catch (error) {
      this.emit('playError', {
        id: this.currentTrack,
        error
      });

      throw error;
    }
  }

  /**
   * Set global music volume.
   */
  setVolume(volume) {
    this.ensureAvailable();

    this.volume = Math.max(
      0,
      Math.min(1, volume)
    );

    if (this.currentAudio && !this.muted) {
      const track = this.tracks.get(this.currentTrack);

      this.currentAudio.volume = this.getEffectiveVolume(
        track?.volume ?? 1
      );
    }

    this.emit('volumeChanged', this.volume);
  }

  /**
   * Calculate the actual playback volume.
   */
  getEffectiveVolume(trackVolume = 1) {
    if (this.muted) {
      return 0;
    }

    return Math.max(
      0,
      Math.min(1, this.volume * trackVolume)
    );
  }

  /**
   * Mute music.
   */
  mute() {
    this.ensureAvailable();

    this.muted = true;

    if (this.currentAudio) {
      this.currentAudio.volume = 0;
    }

    this.emit('muted');
  }

  /**
   * Unmute music.
   */
  unmute() {
    this.ensureAvailable();

    this.muted = false;

    if (this.currentAudio) {
      const track = this.tracks.get(this.currentTrack);

      this.currentAudio.volume = this.getEffectiveVolume(
        track?.volume ?? 1
      );
    }

    this.emit('unmuted');
  }

  /**
   * Toggle mute.
   */
  toggleMute() {
    if (this.muted) {
      this.unmute();
    } else {
      this.mute();
    }

    return this.muted;
  }

  /**
   * Change an individual track's volume.
   */
  setTrackVolume(id, volume) {
    this.ensureAvailable();

    const track = this.tracks.get(id);

    if (!track) {
      return false;
    }

    track.volume = Math.max(
      0,
      Math.min(1, volume)
    );

    if (this.currentTrack === id && !this.muted) {
      track.audio.volume = this.getEffectiveVolume(
        track.volume
      );
    }

    return true;
  }

  /**
   * Get current playback information.
   */
  getState() {
    return {
      currentTrack: this.currentTrack,
      previousTrack: this.previousTrack,
      volume: this.volume,
      muted: this.muted,
      paused: this.paused,
      playing: Boolean(
        this.currentAudio &&
        !this.currentAudio.paused
      ),
      registeredTracks: this.tracks.size
    };
  }

  /**
   * Listen for music events.
   */
  on(eventName, callback) {
    this.ensureAvailable();

    if (typeof callback !== 'function') {
      throw new Error('Event listener must be a function.');
    }

    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName).add(callback);

    return () => {
      this.off(eventName, callback);
    };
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
   * Emit a music event.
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
          `MusicManager listener error: ${eventName}`,
          error
        );
      }
    });
  }

  /**
   * Cancel an active fade.
   */
  clearFade() {
    if (this.fadeInterval !== null) {
      window.clearInterval(this.fadeInterval);
      this.fadeInterval = null;
    }
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error('MusicManager has been disposed.');
    }
  }

  /**
   * Release all audio resources.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.clearFade();

    this.tracks.forEach(track => {
      track.audio.pause();
      track.audio.removeAttribute('src');
      track.audio.load();
    });

    this.tracks.clear();

    Object.values(this.categories).forEach(
      category => category.length = 0
    );

    this.listeners.clear();

    this.currentAudio = null;
    this.currentTrack = null;

    this.disposed = true;
  }
}

export default MusicManager;
