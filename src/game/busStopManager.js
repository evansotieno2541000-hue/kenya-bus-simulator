
/**
 * Kenya Bus Simulator
 * Bus Stop Manager
 *
 * Handles:
 * - Kenyan bus stages and termini
 * - Passenger waiting areas
 * - Passenger boarding and drop-offs
 * - Fare collection
 * - Bus stop detection
 * - Stop announcements
 */

import * as THREE from 'three';

export class BusStopManager {
  constructor(options = {}) {
    this.options = {
      stopRadius: 14,
      boardingDistance: 10,
      defaultFare: 100,
      boardingTime: 2,
      maxPassengersPerStop: 8,
      ...options
    };

    this.stops = new Map();
    this.passengers = new Map();
    this.listeners = new Map();

    this.nextStopId = 1;
    this.nextPassengerId = 1;

    this.currentStop = null;
    this.currentBus = null;

    this.boardingQueue = [];
    this.dropOffQueue = [];

    this.totalPassengersBoarded = 0;
    this.totalPassengersDropped = 0;
    this.totalFaresCollected = 0;

    this.isBoarding = false;
    this.boardingTimer = 0;

    this.disposed = false;

    this.createDefaultStops();
  }

  /**
   * Register starter Kenyan bus stages.
   *
   * Positions are fictional game-world coordinates.
   */
  createDefaultStops() {
    const defaultStops = [
      {
        name: 'Nairobi CBD Bus Terminus',
        area: 'Nairobi CBD',
        county: 'Nairobi',
        position: [0, 0, -400],
        fare: 100,
        capacity: 8
      },
      {
        name: 'Thika Town Stage',
        area: 'Thika',
        county: 'Kiambu',
        position: [0, 0, -150],
        fare: 120,
        capacity: 6
      },
      {
        name: 'Ruiru Bus Stage',
        area: 'Ruiru',
        county: 'Kiambu',
        position: [0, 0, -250],
        fare: 100,
        capacity: 6
      },
      {
        name: 'Nakuru Main Stage',
        area: 'Nakuru',
        county: 'Nakuru',
        position: [0, 0, -800],
        fare: 200,
        capacity: 8
      },
      {
        name: 'Eldoret Town Stage',
        area: 'Eldoret',
        county: 'Uasin Gishu',
        position: [0, 0, -1150],
        fare: 250,
        capacity: 8
      },
      {
        name: 'Mombasa Bus Terminus',
        area: 'Mombasa',
        county: 'Mombasa',
        position: [0, 0, 500],
        fare: 150,
        capacity: 8
      },
      {
        name: 'Kisumu Bus Stage',
        area: 'Kisumu',
        county: 'Kisumu',
        position: [0, 0, -1400],
        fare: 200,
        capacity: 8
      },
      {
        name: 'Machakos Town Stage',
        area: 'Machakos',
        county: 'Machakos',
        position: [0, 0, -250],
        fare: 130,
        capacity: 6
      },
      {
        name: 'Nyeri Bus Stage',
        area: 'Nyeri',
        county: 'Nyeri',
        position: [0, 0, -50],
        fare: 150,
        capacity: 6
      },
      {
        name: 'Diani Beach Stage',
        area: 'Diani',
        county: 'Kwale',
        position: [0, 0, 700],
        fare: 120,
        capacity: 6
      }
    ];

    defaultStops.forEach(stop => {
      this.addStop(stop);
    });
  }

  /**
   * Add a bus stop.
   */
  addStop(config = {}) {
    this.ensureAvailable();

    if (!config.name) {
      throw new Error('A bus stop needs a name.');
    }

    const position = Array.isArray(config.position)
      ? new THREE.Vector3(...config.position)
      : config.position?.clone
        ? config.position.clone()
        : new THREE.Vector3(
            Number(config.position?.x) || 0,
            Number(config.position?.y) || 0,
            Number(config.position?.z) || 0
          );

    const id = config.id || `stop-${this.nextStopId++}`;

    if (this.stops.has(id)) {
      throw new Error(`Bus stop already exists: ${id}`);
    }

    const stop = {
      id,
      name: String(config.name),
      area: config.area || config.name,
      county: config.county || 'Unknown',
      position,
      fare: Math.max(0, Number(config.fare) || this.options.defaultFare),
      capacity: Math.max(
        1,
        Number(config.capacity) || this.options.maxPassengersPerStop
      ),
      passengersWaiting: [],
      enabled: config.enabled !== false,
      totalBoarded: 0,
      totalDropped: 0,
      totalFares: 0
    };

    this.stops.set(id, stop);

    this.emit('stopAdded', this.getStopInfo(id));

    return this.getStopInfo(id);
  }

  /**
   * Get one stop.
   */
  getStop(stopId) {
    return this.stops.get(stopId) || null;
  }

  /**
   * Get public stop information.
   */
  getStopInfo(stopId) {
    const stop = this.getStop(stopId);

    if (!stop) {
      return null;
    }

    return {
      id: stop.id,
      name: stop.name,
      area: stop.area,
      county: stop.county,
      position: stop.position.clone(),
      fare: stop.fare,
      capacity: stop.capacity,
      waiting: stop.passengersWaiting.length,
      enabled: stop.enabled,
      totalBoarded: stop.totalBoarded,
      totalDropped: stop.totalDropped,
      totalFares: stop.totalFares
    };
  }

  /**
   * List all bus stops.
   */
  getStops() {
    return Array.from(this.stops.keys()).map(
      id => this.getStopInfo(id)
    );
  }

  /**
   * Find the nearest active bus stop.
   */
  getNearestStop(position, maxDistance = this.options.stopRadius) {
    if (!position) {
      return null;
    }

    const playerPosition = position.clone
      ? position
      : new THREE.Vector3(
          Number(position.x) || 0,
          Number(position.y) || 0,
          Number(position.z) || 0
        );

    let nearest = null;
    let nearestDistance = maxDistance;

    for (const stop of this.stops.values()) {
      if (!stop.enabled) {
        continue;
      }

      const distance = playerPosition.distanceTo(
        stop.position
      );

      if (distance <= nearestDistance) {
        nearest = stop;
        nearestDistance = distance;
      }
    }

    if (!nearest) {
      return null;
    }

    return {
      stop: this.getStopInfo(nearest.id),
      distance: nearestDistance
    };
  }

  /**
   * Create a passenger waiting at a stage.
   */
  createPassenger(config = {}) {
    this.ensureAvailable();

    const destinationId = config.destinationId || null;

    const passenger = {
      id: `passenger-${this.nextPassengerId++}`,
      name: config.name || 'Passenger',
      destinationId,
      destinationName: config.destinationName || 'Unknown destination',
      fare: Math.max(
        0,
        Number(config.fare) || this.options.defaultFare
      ),
      status: 'waiting',
      stopId: config.stopId || null,
      seatNumber: null,
      boardedAt: null,
      position: null
    };

    this.passengers.set(passenger.id, passenger);

    return passenger;
  }

  /**
   * Add a passenger to a bus stage.
   */
  addWaitingPassenger(stopId, config = {}) {
    this.ensureAvailable();

    const stop = this.getStop(stopId);

    if (!stop || !stop.enabled) {
      return null;
    }

    if (
      stop.passengersWaiting.length >= stop.capacity
    ) {
      this.emit('stopFull', {
        stopId,
        stopName: stop.name
      });

      return null;
    }

    const passenger = this.createPassenger({
      ...config,
      stopId,
      fare: config.fare ?? stop.fare
    });

    stop.passengersWaiting.push(passenger.id);

    this.emit('passengerArrived', {
      passengerId: passenger.id,
      stopId,
      stopName: stop.name,
      destination: passenger.destinationName
    });

    return { ...passenger };
  }

  /**
   * Generate passengers at a stage.
   */
  generatePassengers(stopId, count = 3, destinations = []) {
    const stop = this.getStop(stopId);

    if (!stop) {
      return [];
    }

    const created = [];

    const availableSlots =
      stop.capacity - stop.passengersWaiting.length;

    const amount = Math.min(
      Math.max(0, Math.floor(count)),
      availableSlots
    );

    for (let i = 0; i < amount; i++) {
      const destination = destinations.length
        ? destinations[
            Math.floor(Math.random() * destinations.length)
          ]
        : null;

      const passenger = this.addWaitingPassenger(
        stopId,
        {
          destinationId: destination?.id || null,
          destinationName: destination?.name || 'Next stage'
        }
      );

      if (passenger) {
        created.push(passenger);
      }
    }

    return created;
  }

  /**
   * Attach the player's bus.
   *
   * The bus must be a Three.js Object3D.
   */
  setCurrentBus(bus) {
    this.ensureAvailable();

    if (bus && !bus.isObject3D) {
      throw new Error(
        'Current bus must be a THREE.Object3D.'
      );
    }

    this.currentBus = bus || null;

    this.emit('busChanged', {
      hasBus: Boolean(this.currentBus)
    });
  }

  /**
   * Begin boarding at a stage.
   */
  beginBoarding(stopId, options = {}) {
    this.ensureAvailable();

    const stop = this.getStop(stopId);

    if (!stop || !stop.enabled) {
      return false;
    }

    if (this.isBoarding) {
      return false;
    }

    if (!this.currentBus && !options.allowWithoutBus) {
      this.emit('boardingError', {
        message: 'No bus has been assigned.'
      });

      return false;
    }

    const passengers = [...stop.passengersWaiting];

    if (passengers.length === 0) {
      this.emit('boardingEmpty', {
        stopId,
        stopName: stop.name
      });

      return false;
    }

    const currentCount = options.currentPassengerCount || 0;
    const busCapacity = options.busCapacity || 24;

    const availableSeats = Math.max(
      0,
      busCapacity - currentCount
    );

    this.boardingQueue = passengers.slice(
      0,
      availableSeats
    );

    if (this.boardingQueue.length === 0) {
      this.emit('busFull', {
        stopId,
        stopName: stop.name
      });

      return false;
    }

    this.currentStop = stop;
    this.isBoarding = true;
    this.boardingTimer = 0;

    this.emit('boardingStarted', {
      stopId,
      stopName: stop.name,
      passengerCount: this.boardingQueue.length
    });

    return true;
  }

  /**
   * Update the boarding process.
   *
   * Call this every frame with deltaTime in seconds.
   */
  updateBoarding(deltaTime = 0) {
    if (
      this.disposed ||
      !this.isBoarding ||
      !this.currentStop
    ) {
      return;
    }

    this.boardingTimer += Math.max(0, deltaTime);

    if (
      this.boardingTimer < this.options.boardingTime
    ) {
      return;
    }

    this.boardingTimer = 0;

    const passengerId = this.boardingQueue.shift();

    if (!passengerId) {
      this.finishBoarding();
      return;
    }

    this.boardPassenger(passengerId);

    if (this.boardingQueue.length === 0) {
      this.finishBoarding();
    }
  }

  /**
   * Board one passenger.
   */
  boardPassenger(passengerId) {
    const passenger = this.passengers.get(passengerId);
    const stop = this.currentStop;

    if (!passenger || !stop || passenger.status !== 'waiting') {
      return false;
    }

    passenger.status = 'onboard';
    passenger.boardedAt = Date.now();

    passenger.seatNumber =
      this.totalPassengersBoarded + 1;

    stop.passengersWaiting =
      stop.passengersWaiting.filter(
        id => id !== passengerId
      );

    stop.totalBoarded++;

    this.totalPassengersBoarded++;

    const fare = passenger.fare;

    stop.totalFares += fare;
    this.totalFaresCollected += fare;

    this.emit('passengerBoarded', {
      passengerId,
      passengerName: passenger.name,
      destination: passenger.destinationName,
      fare,
      seatNumber: passenger.seatNumber,
      stopId: stop.id
    });

    this.emit('fareCollected', {
      passengerId,
      amount: fare,
      currency: 'KES'
    });

    return true;
  }

  /**
   * Complete boarding.
   */
  finishBoarding() {
    if (!this.currentStop) {
      return;
    }

    const stopId = this.currentStop.id;

    this.isBoarding = false;
    this.boardingQueue = [];
    this.boardingTimer = 0;
    this.currentStop = null;

    this.emit('boardingCompleted', {
      stopId
    });
  }

  /**
   * Register a passenger for drop-off.
   */
  requestDropOff(passengerId) {
    this.ensureAvailable();

    const passenger = this.passengers.get(passengerId);

    if (!passenger || passenger.status !== 'onboard') {
      return false;
    }

    if (!this.dropOffQueue.includes(passengerId)) {
      this.dropOffQueue.push(passengerId);

      this.emit('dropOffRequested', {
        passengerId,
        destination: passenger.destinationName
      });
    }

    return true;
  }

  /**
   * Drop off passengers at a destination.
   */
  dropOffPassengers(stopId) {
    this.ensureAvailable();

    const stop = this.getStop(stopId);

    if (!stop || !stop.enabled) {
      return [];
    }

    const dropped = [];

    for (const passenger of this.passengers.values()) {
      if (passenger.status !== 'onboard') {
        continue;
      }

      const matchesDestination =
        passenger.destinationId === stopId ||
        passenger.destinationName.toLowerCase() ===
          stop.name.toLowerCase() ||
        passenger.destinationName.toLowerCase() ===
          stop.area.toLowerCase();

      const requested = this.dropOffQueue.includes(
        passenger.id
      );

      if (!matchesDestination && !requested) {
        continue;
      }

      passenger.status = 'dropped-off';

      stop.totalDropped++;
      this.totalPassengersDropped++;

      this.dropOffQueue =
        this.dropOffQueue.filter(
          id => id !== passenger.id
        );

      dropped.push({
        id: passenger.id,
        name: passenger.name,
        destination: passenger.destinationName
      });

      this.emit('passengerDroppedOff', {
        passengerId: passenger.id,
        passengerName: passenger.name,
        stopId,
        stopName: stop.name
      });
    }

    if (dropped.length > 0) {
      this.emit('dropOffCompleted', {
        stopId,
        count: dropped.length
      });
    }

    return dropped;
  }

  /**
   * Detect whether the bus is close enough to stop.
   */
  checkBusAtStop(position) {
    if (!position) {
      return null;
    }

    const nearest = this.getNearestStop(
      position,
      this.options.stopRadius
    );

    if (!nearest) {
      return null;
    }

    this.emit('busAtStop', {
      stopId: nearest.stop.id,
      stopName: nearest.stop.name,
      distance: nearest.distance
    });

    return nearest;
  }

  /**
   * Get all passengers currently onboard.
   */
  getOnboardPassengers() {
    return Array.from(this.passengers.values())
      .filter(passenger => passenger.status === 'onboard')
      .map(passenger => ({ ...passenger }));
  }

  /**
   * Get waiting passengers at a stage.
   */
  getWaitingPassengers(stopId) {
    const stop = this.getStop(stopId);

    if (!stop) {
      return [];
    }

    return stop.passengersWaiting
      .map(id => this.passengers.get(id))
      .filter(Boolean)
      .map(passenger => ({ ...passenger }));
  }

  /**
   * Get passenger statistics.
   */
  getStatistics() {
    return {
      totalPassengersCreated: this.passengers.size,
      totalPassengersBoarded: this.totalPassengersBoarded,
      totalPassengersDropped: this.totalPassengersDropped,
      totalPassengersOnboard:
        this.getOnboardPassengers().length,
      totalFaresCollected: this.totalFaresCollected,
      currency: 'KES',
      totalStops: this.stops.size
    };
  }

  /**
   * Enable or disable a stage.
   */
  setStopEnabled(stopId, enabled) {
    this.ensureAvailable();

    const stop = this.getStop(stopId);

    if (!stop) {
      return false;
    }

    stop.enabled = Boolean(enabled);

    this.emit('stopStatusChanged', {
      stopId,
      enabled: stop.enabled
    });

    return true;
  }

  /**
   * Remove a bus stop.
   */
  removeStop(stopId) {
    this.ensureAvailable();

    const stop = this.getStop(stopId);

    if (!stop) {
      return false;
    }

    for (const passengerId of stop.passengersWaiting) {
      this.passengers.delete(passengerId);
    }

    this.stops.delete(stopId);

    this.emit('stopRemoved', {
      stopId,
      stopName: stop.name
    });

    return true;
  }

  /**
   * Event subscription.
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
          `BusStopManager event error: ${eventName}`,
          error
        );
      }
    });
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error(
        'BusStopManager has been disposed.'
      );
    }
  }

  /**
   * Clean up.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.stops.clear();
    this.passengers.clear();

    this.boardingQueue = [];
    this.dropOffQueue = [];

    this.listeners.clear();

    this.currentStop = null;
    this.currentBus = null;

    this.isBoarding = false;
    this.disposed = true;
  }
}

export default BusStopManager;
