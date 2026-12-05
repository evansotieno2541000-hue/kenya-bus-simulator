
/**
 * Kenya Bus Simulator
 * Save Manager
 *
 * Handles persistent game saves using browser localStorage.
 * Supports player progress, economy, garage, missions and settings.
 */

export class SaveManager {
  constructor(options = {}) {
    this.options = {
      saveKey: 'kenyaBusSimulator',
      version: 1,
      autoSaveInterval: 60000,
      gameManager: null,
      economyManager: null,
      garageManager: null,
      missionManager: null,
      ...options
    };

    this.gameManager = this.options.gameManager;
    this.economyManager = this.options.economyManager;
    this.garageManager = this.options.garageManager;
    this.missionManager = this.options.missionManager;

    this.settings = {
      masterVolume: 0.8,
      musicVolume: 0.6,
      effectsVolume: 0.8,
      graphicsQuality: 'high',
      shadows: true,
      fullscreen: false,
      steeringSensitivity: 1,
      language: 'en'
    };

    this.autoSaveTimer = null;
    this.listeners = new Map();
    this.disposed = false;

    this.lastSaveTime = null;
    this.lastLoadTime = null;
  }

  /**
   * Collect data from connected game systems.
   */
  collectSaveData() {
    this.ensureAvailable();

    return {
      version: this.options.version,
      savedAt: Date.now(),

      player: this.gameManager
        ? this.gameManager.player
        : null,

      statistics: this.gameManager
        ? this.gameManager.statistics
        : null,

      economy: this.economyManager
        ? {
            balance: this.economyManager.balance,
            fuel: this.economyManager.fuel,
            vehicle: this.economyManager.vehicle,
            ownedVehicles: this.economyManager.ownedVehicles,
            expenses: this.economyManager.expenses,
            income: this.economyManager.income,
            statistics: this.economyManager.statistics
          }
        : null,

      garage: this.garageManager
        ? {
            selectedVehicleId:
              this.garageManager.selectedVehicleId,

            vehicles: this.garageManager.getOwnedVehicles(),

            plateSequence:
              this.garageManager.plateSequence
          }
        : null,

      missions: this.missionManager
        ? {
            missions: this.missionManager.getAllMissions(),
            completed: [
              ...this.missionManager.completedMissions
            ],
            failed: [
              ...this.missionManager.failedMissions
            ]
          }
        : null,

      settings: { ...this.settings }
    };
  }

  /**
   * Save the complete game.
   */
  save() {
    this.ensureAvailable();

    try {
      const data = this.collectSaveData();

      localStorage.setItem(
        this.options.saveKey,
        JSON.stringify(data)
      );

      this.lastSaveTime = data.savedAt;

      this.emit('saved', {
        savedAt: data.savedAt
      });

      return {
        success: true,
        savedAt: data.savedAt
      };
    } catch (error) {
      console.error('Game save failed:', error);

      this.emit('saveError', error);

      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Restore data into connected systems.
   */
  applySaveData(data) {
    if (!data || typeof data !== 'object') {
      return false;
    }

    if (data.player && this.gameManager) {
      this.gameManager.player = {
        ...this.gameManager.player,
        ...data.player
      };
    }

    if (data.statistics && this.gameManager) {
      this.gameManager.statistics = {
        ...this.gameManager.statistics,
        ...data.statistics
      };
    }

    if (data.economy && this.economyManager) {
      const economy = data.economy;

      if (Number.isFinite(economy.balance)) {
        this.economyManager.balance = economy.balance;
      }

      if (economy.fuel) {
        this.economyManager.fuel = {
          ...this.economyManager.fuel,
          ...economy.fuel
        };
      }

      if (economy.vehicle) {
        this.economyManager.vehicle = {
          ...this.economyManager.vehicle,
          ...economy.vehicle
        };
      }

      if (Array.isArray(economy.ownedVehicles)) {
        this.economyManager.ownedVehicles =
          economy.ownedVehicles;
      }

      if (Array.isArray(economy.expenses)) {
        this.economyManager.expenses = economy.expenses;
      }

      if (Array.isArray(economy.income)) {
        this.economyManager.income = economy.income;
      }

      if (economy.statistics) {
        this.economyManager.statistics = {
          ...this.economyManager.statistics,
          ...economy.statistics
        };
      }
    }

    if (data.garage && this.garageManager) {
      const garage = data.garage;

      if (Array.isArray(garage.vehicles)) {
        this.garageManager.vehicles.clear();
        this.garageManager.plateRegistry.clear();

        garage.vehicles.forEach(vehicle => {
          if (
            vehicle &&
            vehicle.id &&
            vehicle.plate &&
            this.garageManager.isValidKenyanStylePlate(
              vehicle.plate
            )
          ) {
            this.garageManager.vehicles.set(
              vehicle.id,
              vehicle
            );

            this.garageManager.plateRegistry.add(
              vehicle.plate
            );
          }
        });
      }

      if (
        this.garageManager.vehicles.has(
          garage.selectedVehicleId
        )
      ) {
        this.garageManager.selectedVehicleId =
          garage.selectedVehicleId;
      }

      if (Number.isFinite(garage.plateSequence)) {
        this.garageManager.plateSequence =
          garage.plateSequence;
      }
    }

    if (data.missions && this.missionManager) {
      const missionData = data.missions;

      if (Array.isArray(missionData.missions)) {
        missionData.missions.forEach(savedMission => {
          const existing = this.missionManager.missions.get(
            savedMission.id
          );

          if (existing) {
            Object.assign(existing, savedMission);

            if (existing.status === 'active') {
              existing.status = 'available';
            }
          }
        });
      }

      this.missionManager.completedMissions = new Set(
        Array.isArray(missionData.completed)
          ? missionData.completed
          : []
      );

      this.missionManager.failedMissions = new Set(
        Array.isArray(missionData.failed)
          ? missionData.failed
          : []
      );

      this.missionManager.activeMissions.clear();
    }

    if (data.settings) {
      this.settings = {
        ...this.settings,
        ...data.settings
      };
    }

    return true;
  }

  /**
   * Load the saved game.
   */
  load() {
    this.ensureAvailable();

    try {
      const raw = localStorage.getItem(
        this.options.saveKey
      );

      if (!raw) {
        return {
          success: false,
          reason: 'No saved game found.'
        };
      }

      const data = JSON.parse(raw);

      if (
        !data ||
        data.version !== this.options.version
      ) {
        return {
          success: false,
          reason: 'Save version is not supported.'
        };
      }

      const applied = this.applySaveData(data);

      if (!applied) {
        return {
          success: false,
          reason: 'Could not restore saved data.'
        };
      }

      this.lastLoadTime = Date.now();

      this.emit('loaded', {
        savedAt: data.savedAt,
        loadedAt: this.lastLoadTime
      });

      return {
        success: true,
        savedAt: data.savedAt
      };
    } catch (error) {
      console.error('Game load failed:', error);

      this.emit('loadError', error);

      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Check whether a save exists.
   */
  hasSave() {
    this.ensureAvailable();

    try {
      return localStorage.getItem(
        this.options.saveKey
      ) !== null;
    } catch {
      return false;
    }
  }

  /**
   * Get save information without loading it.
   */
  getSaveInfo() {
    this.ensureAvailable();

    try {
      const raw = localStorage.getItem(
        this.options.saveKey
      );

      if (!raw) {
        return null;
      }

      const data = JSON.parse(raw);

      return {
        version: data.version,
        savedAt: data.savedAt,
        playerName: data.player?.name || 'Driver',
        level: data.player?.level || 1,
        money: data.player?.money || 0,
        vehicles: data.garage?.vehicles?.length || 0
      };
    } catch {
      return null;
    }
  }

  /**
   * Update a game setting.
   */
  updateSetting(name, value) {
    this.ensureAvailable();

    if (!Object.prototype.hasOwnProperty.call(
      this.settings,
      name
    )) {
      return false;
    }

    this.settings[name] = value;

    this.emit('settingChanged', {
      name,
      value
    });

    return true;
  }

  /**
   * Get a setting.
   */
  getSetting(name) {
    return this.settings[name];
  }

  /**
   * Start automatic saving.
   */
  startAutoSave() {
    this.ensureAvailable();

    this.stopAutoSave();

    const interval = Number(
      this.options.autoSaveInterval
    );

    if (!Number.isFinite(interval) || interval <= 0) {
      return false;
    }

    this.autoSaveTimer = window.setInterval(() => {
      if (!this.disposed) {
        this.save();
      }
    }, interval);

    return true;
  }

  /**
   * Stop automatic saving.
   */
  stopAutoSave() {
    if (this.autoSaveTimer !== null) {
      window.clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
  }

  /**
   * Delete the saved game.
   */
  deleteSave() {
    this.ensureAvailable();

    try {
      localStorage.removeItem(this.options.saveKey);

      this.emit('saveDeleted');

      return true;
    } catch (error) {
      console.error('Could not delete save:', error);
      return false;
    }
  }

  /**
   * Export save data as JSON.
   */
  exportSave() {
    this.ensureAvailable();

    const data = this.collectSaveData();

    return JSON.stringify(data, null, 2);
  }

  /**
   * Import a previously exported save.
   */
  importSave(json) {
    this.ensureAvailable();

    try {
      const data = JSON.parse(json);

      if (
        !data ||
        data.version !== this.options.version
      ) {
        return {
          success: false,
          reason: 'Invalid or unsupported save file.'
        };
      }

      const applied = this.applySaveData(data);

      if (!applied) {
        return {
          success: false,
          reason: 'Could not import save data.'
        };
      }

      const result = this.save();

      if (!result.success) {
        return result;
      }

      this.emit('saveImported');

      return {
        success: true
      };
    } catch (error) {
      return {
        success: false,
        reason: error.message
      };
    }
  }

  /**
   * Register event listener.
   */
  on(eventName, callback) {
    this.ensureAvailable();

    if (typeof callback !== 'function') {
      throw new Error('Callback must be a function.');
    }

    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName).add(callback);

    return () => this.off(eventName, callback);
  }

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
          `SaveManager event error: ${eventName}`,
          error
        );
      }
    });
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error('SaveManager has been disposed.');
    }
  }

  /**
   * Release timers and listeners.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.stopAutoSave();
    this.listeners.clear();

    this.disposed = true;
  }
}

export default SaveManager;
