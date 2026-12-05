
/**
 * Kenya Bus Simulator
 * Main Game Manager
 *
 * Controls game state, player progress, money,
 * missions, driving sessions and game statistics.
 */

export class GameManager {
  constructor(options = {}) {
    this.options = {
      startingMoney: 50000,
      startingLevel: 1,
      autosaveInterval: 30000,
      ...options
    };

    this.state = 'loading';

    this.player = {
      name: options.playerName || 'Kenyan Driver',
      money: this.options.startingMoney,
      level: this.options.startingLevel,
      experience: 0,
      reputation: 100,
      totalDistance: 0,
      totalTrips: 0,
      totalPassengers: 0,
      totalEarnings: 0,
      totalExpenses: 0
    };

    this.session = {
      startedAt: null,
      elapsedTime: 0,
      distance: 0,
      earnings: 0,
      passengers: 0,
      currentRoute: null,
      currentVehicle: null,
      isActive: false
    };

    this.statistics = {
      completedMissions: 0,
      failedMissions: 0,
      accidents: 0,
      trafficViolations: 0,
      passengersServed: 0,
      fuelUsed: 0,
      totalDrivingTime: 0
    };

    this.missions = [];
    this.activeMission = null;
    this.completedMissionIds = new Set();

    this.listeners = new Map();

    this.autosaveTimer = null;
    this.disposed = false;

    this.startAutosave();
  }

  /**
   * Start a new game session.
   */
  startGame() {
    this.ensureAvailable();

    if (this.state === 'playing') {
      return false;
    }

    this.state = 'playing';

    this.session.startedAt = Date.now();
    this.session.isActive = true;

    this.emit('gameStarted', this.getGameState());

    return true;
  }

  /**
   * Pause the game.
   */
  pauseGame() {
    this.ensureAvailable();

    if (this.state !== 'playing') {
      return false;
    }

    this.state = 'paused';

    this.emit('gamePaused');

    return true;
  }

  /**
   * Resume a paused game.
   */
  resumeGame() {
    this.ensureAvailable();

    if (this.state !== 'paused') {
      return false;
    }

    this.state = 'playing';

    this.emit('gameResumed');

    return true;
  }

  /**
   * End the current driving session.
   */
  endGame() {
    this.ensureAvailable();

    if (!this.session.isActive) {
      return false;
    }

    this.session.isActive = false;

    this.player.totalTrips++;

    this.statistics.totalDrivingTime +=
      this.session.elapsedTime;

    this.state = 'menu';

    this.emit('gameEnded', this.getSessionSummary());

    this.saveGame();

    return true;
  }

  /**
   * Return to the main menu.
   */
  returnToMenu() {
    this.ensureAvailable();

    if (this.session.isActive) {
      this.session.isActive = false;
    }

    this.state = 'menu';

    this.emit('returnedToMenu');

    return true;
  }

  /**
   * Update game time.
   * Call from the main animation loop.
   */
  update(deltaTime) {
    if (this.disposed || this.state !== 'playing') {
      return;
    }

    const dt = Math.max(0, Math.min(deltaTime, 0.1));

    this.session.elapsedTime += dt;

    this.emit('gameUpdated', {
      deltaTime: dt,
      elapsedTime: this.session.elapsedTime
    });
  }

  /**
   * Set the current route.
   */
  setCurrentRoute(route) {
    this.ensureAvailable();

    this.session.currentRoute = route;

    this.emit('routeChanged', route);
  }

  /**
   * Set the current vehicle.
   */
  setCurrentVehicle(vehicle) {
    this.ensureAvailable();

    this.session.currentVehicle = vehicle;

    this.emit('vehicleChanged', vehicle);
  }

  /**
   * Add money to the player's wallet.
   */
  addMoney(amount, reason = 'Earnings') {
    this.ensureAvailable();

    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0) {
      return false;
    }

    this.player.money += value;
    this.player.totalEarnings += value;

    this.session.earnings += value;

    this.emit('moneyChanged', {
      amount: value,
      balance: this.player.money,
      reason
    });

    return true;
  }

  /**
   * Deduct money from the player's wallet.
   */
  spendMoney(amount, reason = 'Expense') {
    this.ensureAvailable();

    const value = Number(amount);

    if (
      !Number.isFinite(value) ||
      value <= 0 ||
      value > this.player.money
    ) {
      return false;
    }

    this.player.money -= value;
    this.player.totalExpenses += value;

    this.emit('moneySpent', {
      amount: value,
      balance: this.player.money,
      reason
    });

    return true;
  }

  /**
   * Record passenger fares.
   */
  collectFare(amount, passengerCount = 1) {
    this.ensureAvailable();

    const fare = Number(amount);
    const count = Math.max(
      0,
      Math.floor(Number(passengerCount))
    );

    if (!Number.isFinite(fare) || fare <= 0 || count <= 0) {
      return false;
    }

    this.addMoney(fare, 'Passenger fares');

    this.session.passengers += count;
    this.player.totalPassengers += count;
    this.statistics.passengersServed += count;

    this.emit('passengersServed', {
      count,
      fare
    });

    return true;
  }

  /**
   * Record driving distance.
   * Distance must be supplied in kilometres.
   */
  addDistance(kilometres) {
    this.ensureAvailable();

    const distance = Number(kilometres);

    if (!Number.isFinite(distance) || distance <= 0) {
      return false;
    }

    this.session.distance += distance;
    this.player.totalDistance += distance;

    this.emit('distanceUpdated', {
      sessionDistance: this.session.distance,
      totalDistance: this.player.totalDistance
    });

    return true;
  }

  /**
   * Record fuel usage in litres.
   */
  addFuelUsage(litres) {
    this.ensureAvailable();

    const amount = Number(litres);

    if (!Number.isFinite(amount) || amount <= 0) {
      return false;
    }

    this.statistics.fuelUsed += amount;

    this.emit('fuelUsed', amount);

    return true;
  }

  /**
   * Record an accident.
   */
  recordAccident() {
    this.ensureAvailable();

    this.statistics.accidents++;

    this.player.reputation = Math.max(
      0,
      this.player.reputation - 5
    );

    this.emit('accidentRecorded', {
      total: this.statistics.accidents,
      reputation: this.player.reputation
    });
  }

  /**
   * Record a traffic violation.
   */
  recordTrafficViolation(fine = 500) {
    this.ensureAvailable();

    this.statistics.trafficViolations++;

    const paid = this.spendMoney(
      fine,
      'Traffic violation fine'
    );

    this.player.reputation = Math.max(
      0,
      this.player.reputation - 2
    );

    this.emit('trafficViolation', {
      fine: paid ? fine : 0,
      paid,
      reputation: this.player.reputation
    });

    return paid;
  }

  /**
   * Add experience points.
   */
  addExperience(amount) {
    this.ensureAvailable();

    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0) {
      return false;
    }

    this.player.experience += value;

    this.checkLevelUp();

    this.emit('experienceChanged', {
      experience: this.player.experience,
      level: this.player.level
    });

    return true;
  }

  /**
   * Calculate experience required for the next level.
   */
  getExperienceForNextLevel() {
    return this.player.level * 500;
  }

  /**
   * Level up when enough experience is earned.
   */
  checkLevelUp() {
    while (
      this.player.experience >=
      this.getExperienceForNextLevel()
    ) {
      this.player.experience -=
        this.getExperienceForNextLevel();

      this.player.level++;

      const reward = this.player.level * 1000;

      this.addMoney(reward, 'Level-up reward');

      this.emit('levelUp', {
        level: this.player.level,
        reward
      });
    }
  }

  /**
   * Register a mission.
   */
  addMission(mission) {
    this.ensureAvailable();

    if (!mission || !mission.id || !mission.title) {
      throw new Error(
        'A mission requires an ID and title.'
      );
    }

    if (this.missions.some(item => item.id === mission.id)) {
      return false;
    }

    this.missions.push({
      reward: 0,
      experience: 0,
      status: 'available',
      ...mission
    });

    this.emit('missionAdded', mission);

    return true;
  }

  /**
   * Start a mission.
   */
  startMission(missionId) {
    this.ensureAvailable();

    if (this.activeMission) {
      return false;
    }

    const mission = this.missions.find(
      item => item.id === missionId
    );

    if (
      !mission ||
      mission.status !== 'available' ||
      this.completedMissionIds.has(missionId)
    ) {
      return false;
    }

    mission.status = 'active';
    this.activeMission = mission;

    this.emit('missionStarted', mission);

    return true;
  }

  /**
   * Complete the active mission.
   */
  completeMission() {
    this.ensureAvailable();

    if (!this.activeMission) {
      return false;
    }

    const mission = this.activeMission;

    mission.status = 'completed';

    this.completedMissionIds.add(mission.id);

    this.addMoney(
      mission.reward,
      `Mission reward: ${mission.title}`
    );

    this.addExperience(mission.experience);

    this.statistics.completedMissions++;

    this.activeMission = null;

    this.emit('missionCompleted', mission);

    return true;
  }

  /**
   * Fail the active mission.
   */
  failMission(reason = 'Mission failed') {
    this.ensureAvailable();

    if (!this.activeMission) {
      return false;
    }

    const mission = this.activeMission;

    mission.status = 'failed';
    mission.failureReason = reason;

    this.statistics.failedMissions++;

    this.activeMission = null;

    this.emit('missionFailed', {
      mission,
      reason
    });

    return true;
  }

  /**
   * Get all missions.
   */
  getMissions() {
    return this.missions.map(mission => ({
      ...mission
    }));
  }

  /**
   * Get the current game state.
   */
  getGameState() {
    return {
      state: this.state,
      player: { ...this.player },
      session: { ...this.session },
      statistics: { ...this.statistics },
      activeMission: this.activeMission
        ? { ...this.activeMission }
        : null
    };
  }

  /**
   * Return a completed trip summary.
   */
  getSessionSummary() {
    return {
      distance: this.session.distance,
      duration: this.session.elapsedTime,
      earnings: this.session.earnings,
      passengers: this.session.passengers,
      route: this.session.currentRoute,
      vehicle: this.session.currentVehicle
    };
  }

  /**
   * Save game progress.
   */
  saveGame() {
    this.ensureAvailable();

    const saveData = {
      version: 1,
      savedAt: Date.now(),
      player: this.player,
      statistics: this.statistics,
      missions: this.missions,
      completedMissionIds: [
        ...this.completedMissionIds
      ]
    };

    try {
      localStorage.setItem(
        'kenyaBusSimulatorSave',
        JSON.stringify(saveData)
      );

      this.emit('gameSaved', {
        savedAt: saveData.savedAt
      });

      return true;
    } catch (error) {
      console.error('Could not save game:', error);

      this.emit('saveError', error);

      return false;
    }
  }

  /**
   * Load saved game progress.
   */
  loadGame() {
    this.ensureAvailable();

    try {
      const raw = localStorage.getItem(
        'kenyaBusSimulatorSave'
      );

      if (!raw) {
        return false;
      }

      const data = JSON.parse(raw);

      if (
        !data ||
        data.version !== 1 ||
        !data.player ||
        !data.statistics
      ) {
        return false;
      }

      this.player = {
        ...this.player,
        ...data.player
      };

      this.statistics = {
        ...this.statistics,
        ...data.statistics
      };

      this.missions = Array.isArray(data.missions)
        ? data.missions
        : [];

      this.completedMissionIds = new Set(
        Array.isArray(data.completedMissionIds)
          ? data.completedMissionIds
          : []
      );

      this.activeMission = null;

      this.missions.forEach(mission => {
        if (mission.status === 'active') {
          mission.status = 'available';
        }
      });

      this.emit('gameLoaded', this.getGameState());

      return true;
    } catch (error) {
      console.error('Could not load saved game:', error);

      this.emit('loadError', error);

      return false;
    }
  }

  /**
   * Start automatic saving.
   */
  startAutosave() {
    this.stopAutosave();

    if (
      !Number.isFinite(this.options.autosaveInterval) ||
      this.options.autosaveInterval <= 0
    ) {
      return;
    }

    this.autosaveTimer = window.setInterval(() => {
      if (!this.disposed) {
        this.saveGame();
      }
    }, this.options.autosaveInterval);
  }

  /**
   * Stop automatic saving.
   */
  stopAutosave() {
    if (this.autosaveTimer !== null) {
      window.clearInterval(this.autosaveTimer);
      this.autosaveTimer = null;
    }
  }

  /**
   * Reset the player progress.
   */
  resetProgress() {
    this.ensureAvailable();

    this.stopAutosave();

    this.player = {
      name: this.player.name,
      money: this.options.startingMoney,
      level: this.options.startingLevel,
      experience: 0,
      reputation: 100,
      totalDistance: 0,
      totalTrips: 0,
      totalPassengers: 0,
      totalEarnings: 0,
      totalExpenses: 0
    };

    this.statistics = {
      completedMissions: 0,
      failedMissions: 0,
      accidents: 0,
      trafficViolations: 0,
      passengersServed: 0,
      fuelUsed: 0,
      totalDrivingTime: 0
    };

    this.missions = [];
    this.activeMission = null;
    this.completedMissionIds.clear();

    this.session = {
      startedAt: null,
      elapsedTime: 0,
      distance: 0,
      earnings: 0,
      passengers: 0,
      currentRoute: null,
      currentVehicle: null,
      isActive: false
    };

    this.state = 'menu';

    localStorage.removeItem('kenyaBusSimulatorSave');

    this.startAutosave();

    this.emit('progressReset');

    return true;
  }

  /**
   * Register event listeners.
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
   * Notify registered listeners.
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
          `GameManager event error: ${eventName}`,
          error
        );
      }
    });
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error(
        'GameManager has been disposed.'
      );
    }
  }

  /**
   * Release timers and listeners.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.stopAutosave();

    this.listeners.clear();

    this.disposed = true;
  }
}

export default GameManager;
