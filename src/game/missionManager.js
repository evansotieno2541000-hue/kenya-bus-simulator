
/**
 * Kenya Bus Simulator
 * Mission Manager
 *
 * Manages transport missions, objectives,
 * rewards, deadlines and mission progression.
 */

export class MissionManager {
  constructor(options = {}) {
    this.options = {
      gameManager: null,
      maxActiveMissions: 3,
      ...options
    };

    this.gameManager = this.options.gameManager;

    this.missions = new Map();
    this.activeMissions = new Map();
    this.completedMissions = new Set();
    this.failedMissions = new Set();

    this.listeners = new Map();

    this.nextMissionId = 1;
    this.disposed = false;

    this.createStarterMissions();
  }

  /**
   * Create the initial Kenyan mission database.
   */
  createStarterMissions() {
    const starterMissions = [
      {
        id: 'nairobi-city-express',
        title: 'Nairobi City Express',
        description:
          'Pick up passengers in Nairobi CBD and transport them safely to Westlands.',
        region: 'Nairobi',
        start: 'Nairobi CBD',
        destination: 'Westlands',
        type: 'passenger',
        difficulty: 'easy',
        passengers: 8,
        reward: 2500,
        experience: 100,
        timeLimit: 900,
        distance: 12
      },
      {
        id: 'thika-road-commute',
        title: 'Thika Road Commuter',
        description:
          'Transport commuters from Nairobi to Thika.',
        region: 'Central Kenya',
        start: 'Nairobi',
        destination: 'Thika',
        type: 'passenger',
        difficulty: 'medium',
        passengers: 14,
        reward: 6500,
        experience: 220,
        timeLimit: 1800,
        distance: 45
      },
      {
        id: 'nakuru-highway-run',
        title: 'Nakuru Highway Run',
        description:
          'Take long-distance passengers from Nairobi to Nakuru.',
        region: 'Rift Valley',
        start: 'Nairobi',
        destination: 'Nakuru',
        type: 'long-distance',
        difficulty: 'hard',
        passengers: 22,
        reward: 15000,
        experience: 500,
        timeLimit: 4200,
        distance: 160
      },
      {
        id: 'mombasa-coastal-trip',
        title: 'Coastal Connection',
        description:
          'Transport holiday passengers from Mombasa to a coastal destination.',
        region: 'Coast',
        start: 'Mombasa',
        destination: 'Diani',
        type: 'tourism',
        difficulty: 'medium',
        passengers: 12,
        reward: 8500,
        experience: 300,
        timeLimit: 2100,
        distance: 35
      },
      {
        id: 'kisumu-lake-route',
        title: 'Lake Victoria Connection',
        description:
          'Carry passengers across the Kisumu urban transport network.',
        region: 'Western Kenya',
        start: 'Kisumu',
        destination: 'Kisumu CBD',
        type: 'passenger',
        difficulty: 'easy',
        passengers: 10,
        reward: 3500,
        experience: 130,
        timeLimit: 1200,
        distance: 18
      },
      {
        id: 'eldoret-express',
        title: 'Eldoret Express',
        description:
          'Complete a long-distance passenger service from Nakuru to Eldoret.',
        region: 'Rift Valley',
        start: 'Nakuru',
        destination: 'Eldoret',
        type: 'long-distance',
        difficulty: 'hard',
        passengers: 20,
        reward: 12500,
        experience: 450,
        timeLimit: 3600,
        distance: 160
      },
      {
        id: 'nyeri-mountain-drive',
        title: 'Nyeri Mountain Drive',
        description:
          'Transport passengers through the Central Kenya highlands.',
        region: 'Central Kenya',
        start: 'Nyeri',
        destination: 'Nanyuki',
        type: 'passenger',
        difficulty: 'medium',
        passengers: 11,
        reward: 7000,
        experience: 260,
        timeLimit: 2400,
        distance: 60
      },
      {
        id: 'machakos-town-service',
        title: 'Machakos Town Service',
        description:
          'Complete a local passenger transport assignment.',
        region: 'Eastern Kenya',
        start: 'Machakos',
        destination: 'Athi River',
        type: 'passenger',
        difficulty: 'easy',
        passengers: 9,
        reward: 4000,
        experience: 150,
        timeLimit: 1500,
        distance: 30
      }
    ];

    starterMissions.forEach(mission => {
      this.addMission(mission);
    });
  }

  /**
   * Add a mission to the database.
   */
  addMission(data) {
    this.ensureAvailable();

    if (!data || !data.id || !data.title) {
      throw new Error(
        'Mission requires an ID and title.'
      );
    }

    if (this.missions.has(data.id)) {
      return false;
    }

    const mission = {
      id: data.id,
      title: data.title,
      description: data.description || '',
      region: data.region || 'Kenya',
      start: data.start || '',
      destination: data.destination || '',
      type: data.type || 'passenger',
      difficulty: data.difficulty || 'easy',

      passengers: Math.max(
        0,
        Number(data.passengers) || 0
      ),

      reward: Math.max(
        0,
        Number(data.reward) || 0
      ),

      experience: Math.max(
        0,
        Number(data.experience) || 0
      ),

      timeLimit: Math.max(
        0,
        Number(data.timeLimit) || 0
      ),

      distance: Math.max(
        0,
        Number(data.distance) || 0
      ),

      status: 'available',

      objectives: data.objectives || [
        {
          id: 'pickup',
          title: 'Pick up passengers',
          completed: false
        },
        {
          id: 'dropoff',
          title: 'Reach the destination',
          completed: false
        }
      ],

      createdAt: Date.now()
    };

    this.missions.set(mission.id, mission);

    this.emit('missionAdded', this.getMission(mission.id));

    return mission;
  }

  /**
   * Get a mission by ID.
   */
  getMission(id) {
    const mission = this.missions.get(id);

    if (!mission) {
      return null;
    }

    return this.cloneMission(mission);
  }

  /**
   * Return a safe copy of a mission.
   */
  cloneMission(mission) {
    return {
      ...mission,
      objectives: mission.objectives.map(objective => ({
        ...objective
      }))
    };
  }

  /**
   * Get all missions.
   */
  getAllMissions() {
    return Array.from(this.missions.values()).map(
      mission => this.cloneMission(mission)
    );
  }

  /**
   * Get available missions.
   */
  getAvailableMissions() {
    return this.getAllMissions().filter(
      mission => mission.status === 'available'
    );
  }

  /**
   * Get active missions.
   */
  getActiveMissions() {
    return Array.from(this.activeMissions.values()).map(
      mission => this.cloneMission(mission)
    );
  }

  /**
   * Filter missions by region.
   */
  getMissionsByRegion(region) {
    return this.getAllMissions().filter(
      mission =>
        mission.region.toLowerCase() === region.toLowerCase()
    );
  }

  /**
   * Filter missions by difficulty.
   */
  getMissionsByDifficulty(difficulty) {
    return this.getAllMissions().filter(
      mission => mission.difficulty === difficulty
    );
  }

  /**
   * Start a mission.
   */
  startMission(id) {
    this.ensureAvailable();

    if (
      this.activeMissions.size >=
      this.options.maxActiveMissions
    ) {
      return {
        success: false,
        reason: 'Too many active missions.'
      };
    }

    const mission = this.missions.get(id);

    if (!mission) {
      return {
        success: false,
        reason: 'Mission not found.'
      };
    }

    if (
      mission.status !== 'available' ||
      this.completedMissions.has(id) ||
      this.failedMissions.has(id)
    ) {
      return {
        success: false,
        reason: 'Mission is not available.'
      };
    }

    mission.status = 'active';
    mission.startedAt = Date.now();
    mission.elapsedTime = 0;
    mission.passengersPickedUp = 0;
    mission.passengersDroppedOff = 0;
    mission.objectives = mission.objectives.map(
      objective => ({
        ...objective,
        completed: false
      })
    );

    this.activeMissions.set(id, mission);

    if (this.gameManager) {
      this.gameManager.setCurrentRoute({
        start: mission.start,
        destination: mission.destination,
        missionId: mission.id
      });

      this.gameManager.startMission(id);
    }

    this.emit('missionStarted', this.cloneMission(mission));

    return {
      success: true,
      mission: this.cloneMission(mission)
    };
  }

  /**
   * Update mission time.
   */
  update(deltaTime) {
    this.ensureAvailable();

    const dt = Math.max(
      0,
      Math.min(Number(deltaTime) || 0, 0.1)
    );

    for (const mission of this.activeMissions.values()) {
      mission.elapsedTime += dt;

      if (
        mission.timeLimit > 0 &&
        mission.elapsedTime >= mission.timeLimit
      ) {
        this.failMission(
          mission.id,
          'Time limit exceeded.'
        );
      }
    }
  }

  /**
   * Update passenger pickup progress.
   */
  recordPassengerPickup(missionId, count = 1) {
    this.ensureAvailable();

    const mission = this.activeMissions.get(missionId);

    if (!mission) {
      return false;
    }

    const amount = Math.max(
      0,
      Math.floor(Number(count) || 0)
    );

    mission.passengersPickedUp = Math.min(
      mission.passengers,
      mission.passengersPickedUp + amount
    );

    const pickupObjective = mission.objectives.find(
      objective => objective.id === 'pickup'
    );

    if (pickupObjective) {
      pickupObjective.completed =
        mission.passengersPickedUp >= mission.passengers;
    }

    this.emit('passengerPickup', {
      mission: this.cloneMission(mission),
      count: amount
    });

    this.checkMissionProgress(missionId);

    return true;
  }

  /**
   * Update passenger drop-off progress.
   */
  recordPassengerDropoff(missionId, count = 1) {
    this.ensureAvailable();

    const mission = this.activeMissions.get(missionId);

    if (!mission) {
      return false;
    }

    const amount = Math.max(
      0,
      Math.floor(Number(count) || 0)
    );

    mission.passengersDroppedOff = Math.min(
      mission.passengersPickedUp,
      mission.passengersDroppedOff + amount
    );

    const dropoffObjective = mission.objectives.find(
      objective => objective.id === 'dropoff'
    );

    if (dropoffObjective) {
      dropoffObjective.completed =
        mission.passengersDroppedOff >= mission.passengers;
    }

    this.emit('passengerDropoff', {
      mission: this.cloneMission(mission),
      count: amount
    });

    this.checkMissionProgress(missionId);

    return true;
  }

  /**
   * Mark an objective as complete.
   */
  completeObjective(missionId, objectiveId) {
    this.ensureAvailable();

    const mission = this.activeMissions.get(missionId);

    if (!mission) {
      return false;
    }

    const objective = mission.objectives.find(
      item => item.id === objectiveId
    );

    if (!objective) {
      return false;
    }

    objective.completed = true;

    this.emit('objectiveCompleted', {
      missionId,
      objective: { ...objective }
    });

    this.checkMissionProgress(missionId);

    return true;
  }

  /**
   * Check whether every objective is complete.
   */
  checkMissionProgress(missionId) {
    const mission = this.activeMissions.get(missionId);

    if (!mission) {
      return false;
    }

    const allComplete = mission.objectives.every(
      objective => objective.completed
    );

    if (allComplete) {
      return this.completeMission(missionId);
    }

    return false;
  }

  /**
   * Complete a mission and distribute rewards.
   */
  completeMission(id) {
    this.ensureAvailable();

    const mission = this.activeMissions.get(id);

    if (!mission) {
      return false;
    }

    mission.status = 'completed';
    mission.completedAt = Date.now();

    this.activeMissions.delete(id);
    this.completedMissions.add(id);

    if (this.gameManager) {
      this.gameManager.completeMission();
    }

    this.emit('missionCompleted', {
      mission: this.cloneMission(mission),
      reward: mission.reward,
      experience: mission.experience
    });

    return true;
  }

  /**
   * Fail a mission.
   */
  failMission(id, reason = 'Mission failed.') {
    this.ensureAvailable();

    const mission = this.activeMissions.get(id);

    if (!mission) {
      return false;
    }

    mission.status = 'failed';
    mission.failureReason = reason;

    this.activeMissions.delete(id);
    this.failedMissions.add(id);

    if (this.gameManager) {
      this.gameManager.failMission(reason);
    }

    this.emit('missionFailed', {
      mission: this.cloneMission(mission),
      reason
    });

    return true;
  }

  /**
   * Cancel an active mission.
   */
  cancelMission(id) {
    this.ensureAvailable();

    const mission = this.activeMissions.get(id);

    if (!mission) {
      return false;
    }

    mission.status = 'available';

    this.activeMissions.delete(id);

    if (
      this.gameManager &&
      this.gameManager.activeMission?.id === id
    ) {
      this.gameManager.activeMission = null;
    }

    this.emit('missionCancelled', this.cloneMission(mission));

    return true;
  }

  /**
   * Return mission completion statistics.
   */
  getStatistics() {
    return {
      total: this.missions.size,
      available: this.getAvailableMissions().length,
      active: this.activeMissions.size,
      completed: this.completedMissions.size,
      failed: this.failedMissions.size
    };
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

  /**
   * Remove event listener.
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
   * Emit mission events.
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
          `MissionManager event error: ${eventName}`,
          error
        );
      }
    });
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error(
        'MissionManager has been disposed.'
      );
    }
  }

  /**
   * Clean up the mission manager.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.activeMissions.clear();
    this.listeners.clear();

    this.disposed = true;
  }
}

export default MissionManager;
