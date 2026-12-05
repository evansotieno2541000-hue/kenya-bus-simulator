
/**
 * Kenya Bus Simulator
 * Player Profile System
 *
 * Manages driver identity, career progression,
 * achievements, experience and unlockable rewards.
 */

export class PlayerProfile {
  constructor(options = {}) {
    this.options = {
      startingName: 'Kenyan Driver',
      startingLevel: 1,
      startingExperience: 0,
      startingReputation: 100,
      ...options
    };

    this.profile = {
      name: this.options.startingName,
      nickname: 'Rookie Driver',
      level: this.options.startingLevel,
      experience: this.options.startingExperience,
      reputation: this.options.startingReputation,
      joinedAt: Date.now(),
      totalPlayTime: 0,
      totalDistance: 0,
      totalTrips: 0,
      totalPassengers: 0,
      totalEarnings: 0,
      completedMissions: 0
    };

    this.achievements = new Map();
    this.unlockedRewards = new Set();

    this.listeners = new Map();
    this.disposed = false;

    this.createAchievements();
    this.createLevelRewards();
  }

  /**
   * Achievement database.
   */
  createAchievements() {
    const achievements = [
      {
        id: 'first-trip',
        name: 'First Journey',
        description: 'Complete your first transport trip.',
        icon: '🚌',
        requirement: 1,
        statistic: 'totalTrips',
        reward: 500
      },
      {
        id: 'first-passenger',
        name: 'Passenger Service',
        description: 'Transport your first passenger.',
        icon: '👥',
        requirement: 1,
        statistic: 'totalPassengers',
        reward: 300
      },
      {
        id: 'passenger-100',
        name: 'People Mover',
        description: 'Transport 100 passengers.',
        icon: '🚍',
        requirement: 100,
        statistic: 'totalPassengers',
        reward: 2500
      },
      {
        id: 'passenger-1000',
        name: 'Transport Legend',
        description: 'Transport 1,000 passengers.',
        icon: '🏆',
        requirement: 1000,
        statistic: 'totalPassengers',
        reward: 15000
      },
      {
        id: 'distance-100',
        name: 'Road Explorer',
        description: 'Drive 100 kilometres.',
        icon: '🛣️',
        requirement: 100,
        statistic: 'totalDistance',
        reward: 2000
      },
      {
        id: 'distance-1000',
        name: 'Highway Legend',
        description: 'Drive 1,000 kilometres.',
        icon: '🏁',
        requirement: 1000,
        statistic: 'totalDistance',
        reward: 10000
      },
      {
        id: 'mission-5',
        name: 'Mission Specialist',
        description: 'Complete five missions.',
        icon: '🎯',
        requirement: 5,
        statistic: 'completedMissions',
        reward: 5000
      },
      {
        id: 'mission-25',
        name: 'Professional Driver',
        description: 'Complete 25 missions.',
        icon: '⭐',
        requirement: 25,
        statistic: 'completedMissions',
        reward: 15000
      },
      {
        id: 'earn-100000',
        name: 'Business Starter',
        description: 'Earn KSh 100,000 in total.',
        icon: '💰',
        requirement: 100000,
        statistic: 'totalEarnings',
        reward: 10000
      },
      {
        id: 'earn-1000000',
        name: 'Transport Entrepreneur',
        description: 'Earn KSh 1,000,000 in total.',
        icon: '💎',
        requirement: 1000000,
        statistic: 'totalEarnings',
        reward: 50000
      }
    ];

    achievements.forEach(achievement => {
      this.achievements.set(achievement.id, {
        ...achievement,
        unlocked: false,
        unlockedAt: null,
        progress: 0
      });
    });
  }

  /**
   * Rewards available at different career levels.
   */
  createLevelRewards() {
    this.levelRewards = [
      {
        level: 2,
        name: 'New Driver Paint',
        type: 'paint',
        value: '#00AEEF'
      },
      {
        level: 3,
        name: 'Matatu Customization',
        type: 'customization',
        value: 'basic'
      },
      {
        level: 5,
        name: 'Highway Driver',
        type: 'title',
        value: 'Highway Driver'
      },
      {
        level: 7,
        name: 'Safari Coach Access',
        type: 'vehicle',
        value: 'luxury-coach'
      },
      {
        level: 10,
        name: 'Transport Expert',
        type: 'title',
        value: 'Transport Expert'
      },
      {
        level: 15,
        name: 'Kenya Road Legend',
        type: 'title',
        value: 'Kenya Road Legend'
      },
      {
        level: 20,
        name: 'Transport Tycoon',
        type: 'title',
        value: 'Transport Tycoon'
      }
    ];
  }

  /**
   * Change the player's display name.
   */
  setName(name) {
    this.ensureAvailable();

    const cleanName = String(name || '').trim();

    if (
      cleanName.length < 2 ||
      cleanName.length > 24
    ) {
      return false;
    }

    this.profile.name = cleanName;

    this.emit('profileChanged', this.getProfile());

    return true;
  }

  /**
   * Change the player's nickname.
   */
  setNickname(nickname) {
    this.ensureAvailable();

    const cleanName = String(nickname || '').trim();

    if (
      cleanName.length < 2 ||
      cleanName.length > 30
    ) {
      return false;
    }

    this.profile.nickname = cleanName;

    this.emit('profileChanged', this.getProfile());

    return true;
  }

  /**
   * Experience required for the next level.
   */
  getExperienceRequired() {
    return this.profile.level * 500;
  }

  /**
   * Current level progress percentage.
   */
  getLevelProgress() {
    const required = this.getExperienceRequired();

    if (required <= 0) {
      return 100;
    }

    return Math.min(
      100,
      (this.profile.experience / required) * 100
    );
  }

  /**
   * Add experience points.
   */
  addExperience(amount, reason = 'Driving experience') {
    this.ensureAvailable();

    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0) {
      return false;
    }

    this.profile.experience += value;

    this.emit('experienceGained', {
      amount: value,
      reason,
      total: this.profile.experience
    });

    this.checkLevelUp();

    return true;
  }

  /**
   * Check whether the player has earned a new level.
   */
  checkLevelUp() {
    while (
      this.profile.experience >=
      this.getExperienceRequired()
    ) {
      this.profile.experience -=
        this.getExperienceRequired();

      this.profile.level++;

      this.emit('levelUp', {
        level: this.profile.level,
        title: this.getCareerTitle()
      });

      this.checkLevelRewards();
    }
  }

  /**
   * Career title based on player level.
   */
  getCareerTitle() {
    const level = this.profile.level;

    if (level >= 20) return 'Transport Tycoon';
    if (level >= 15) return 'Kenya Road Legend';
    if (level >= 10) return 'Transport Expert';
    if (level >= 7) return 'Senior Driver';
    if (level >= 5) return 'Highway Driver';
    if (level >= 3) return 'Professional Driver';
    if (level >= 2) return 'Experienced Driver';

    return 'Rookie Driver';
  }

  /**
   * Unlock rewards when reaching a level.
   */
  checkLevelRewards() {
    this.levelRewards.forEach(reward => {
      if (
        this.profile.level >= reward.level &&
        !this.unlockedRewards.has(reward.name)
      ) {
        this.unlockedRewards.add(reward.name);

        this.emit('rewardUnlocked', {
          ...reward
        });
      }
    });
  }

  /**
   * Record driving statistics.
   */
  recordTrip(data = {}) {
    this.ensureAvailable();

    const distance = Math.max(
      0,
      Number(data.distance) || 0
    );

    const passengers = Math.max(
      0,
      Math.floor(Number(data.passengers) || 0)
    );

    const earnings = Math.max(
      0,
      Number(data.earnings) || 0
    );

    const duration = Math.max(
      0,
      Number(data.duration) || 0
    );

    this.profile.totalTrips++;
    this.profile.totalDistance += distance;
    this.profile.totalPassengers += passengers;
    this.profile.totalEarnings += earnings;
    this.profile.totalPlayTime += duration;

    this.addExperience(
      Math.max(10, Math.round(distance * 2)),
      'Completed transport trip'
    );

    this.checkAchievements();

    this.emit('tripRecorded', {
      distance,
      passengers,
      earnings,
      duration
    });

    return true;
  }

  /**
   * Record a completed mission.
   */
  recordMissionCompletion(reward = 0) {
    this.ensureAvailable();

    this.profile.completedMissions++;

    this.addExperience(100, 'Mission completed');

    this.checkAchievements();

    this.emit('missionProgress', {
      completed: this.profile.completedMissions,
      reward
    });
  }

  /**
   * Check all achievement requirements.
   */
  checkAchievements() {
    this.ensureAvailable();

    for (const achievement of this.achievements.values()) {
      if (achievement.unlocked) {
        continue;
      }

      const currentValue =
        this.profile[achievement.statistic] || 0;

      achievement.progress = Math.min(
        100,
        (currentValue / achievement.requirement) * 100
      );

      if (currentValue >= achievement.requirement) {
        this.unlockAchievement(achievement.id);
      }
    }
  }

  /**
   * Unlock an achievement.
   */
  unlockAchievement(id) {
    this.ensureAvailable();

    const achievement = this.achievements.get(id);

    if (!achievement || achievement.unlocked) {
      return false;
    }

    achievement.unlocked = true;
    achievement.unlockedAt = Date.now();
    achievement.progress = 100;

    this.emit('achievementUnlocked', {
      ...achievement
    });

    return true;
  }

  /**
   * Get all achievements.
   */
  getAchievements() {
    return Array.from(this.achievements.values()).map(
      achievement => ({ ...achievement })
    );
  }

  /**
   * Get unlocked achievements.
   */
  getUnlockedAchievements() {
    return this.getAchievements().filter(
      achievement => achievement.unlocked
    );
  }

  /**
   * Get achievement progress.
   */
  getAchievementProgress() {
    const all = this.getAchievements();

    const unlocked = all.filter(
      achievement => achievement.unlocked
    ).length;

    return {
      total: all.length,
      unlocked,
      remaining: all.length - unlocked,
      percentage: all.length
        ? (unlocked / all.length) * 100
        : 0
    };
  }

  /**
   * Update reputation.
   */
  changeReputation(amount, reason = 'Driving behaviour') {
    this.ensureAvailable();

    const value = Number(amount);

    if (!Number.isFinite(value)) {
      return false;
    }

    this.profile.reputation = Math.max(
      0,
      Math.min(100, this.profile.reputation + value)
    );

    this.emit('reputationChanged', {
      reputation: this.profile.reputation,
      reason
    });

    return true;
  }

  /**
   * Get the driver's profile.
   */
  getProfile() {
    return {
      ...this.profile,
      careerTitle: this.getCareerTitle(),
      experienceRequired: this.getExperienceRequired(),
      levelProgress: this.getLevelProgress()
    };
  }

  /**
   * Get unlocked career rewards.
   */
  getUnlockedRewards() {
    return this.levelRewards
      .filter(reward =>
        this.unlockedRewards.has(reward.name)
      )
      .map(reward => ({ ...reward }));
  }

  /**
   * Save profile progress.
   */
  save() {
    this.ensureAvailable();

    const data = {
      version: 1,
      profile: this.profile,
      achievements: this.getAchievements(),
      unlockedRewards: [...this.unlockedRewards]
    };

    try {
      localStorage.setItem(
        'kenyaBusPlayerProfile',
        JSON.stringify(data)
      );

      this.emit('profileSaved');

      return true;
    } catch (error) {
      console.error('Profile save failed:', error);
      return false;
    }
  }

  /**
   * Load profile progress.
   */
  load() {
    this.ensureAvailable();

    try {
      const raw = localStorage.getItem(
        'kenyaBusPlayerProfile'
      );

      if (!raw) {
        return false;
      }

      const data = JSON.parse(raw);

      if (
        !data ||
        data.version !== 1 ||
        !data.profile
      ) {
        return false;
      }

      this.profile = {
        ...this.profile,
        ...data.profile
      };

      if (Array.isArray(data.achievements)) {
        data.achievements.forEach(saved => {
          const current = this.achievements.get(saved.id);

          if (current) {
            Object.assign(current, {
              unlocked: Boolean(saved.unlocked),
              unlockedAt: saved.unlockedAt || null,
              progress: Number(saved.progress) || 0
            });
          }
        });
      }

      this.unlockedRewards = new Set(
        Array.isArray(data.unlockedRewards)
          ? data.unlockedRewards
          : []
      );

      this.emit('profileLoaded', this.getProfile());

      return true;
    } catch (error) {
      console.error('Profile load failed:', error);
      return false;
    }
  }

  /**
   * Reset career progress.
   */
  resetProfile() {
    this.ensureAvailable();

    const name = this.profile.name;

    this.profile = {
      name,
      nickname: 'Rookie Driver',
      level: 1,
      experience: 0,
      reputation: 100,
      joinedAt: Date.now(),
      totalPlayTime: 0,
      totalDistance: 0,
      totalTrips: 0,
      totalPassengers: 0,
      totalEarnings: 0,
      completedMissions: 0
    };

    this.achievements.forEach(achievement => {
      achievement.unlocked = false;
      achievement.unlockedAt = null;
      achievement.progress = 0;
    });

    this.unlockedRewards.clear();

    this.emit('profileReset');

    return true;
  }

  /**
   * Event listeners.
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
          `PlayerProfile event error: ${eventName}`,
          error
        );
      }
    });
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error('PlayerProfile has been disposed.');
    }
  }

  /**
   * Clean up resources.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.listeners.clear();
    this.disposed = true;
  }
}

export default PlayerProfile;
