
/**
 * Kenya Bus Simulator
 * Fuel Station Manager
 *
 * Handles fuel stations, fuel consumption,
 * refuelling, fuel costs and low-fuel warnings.
 */

import * as THREE from 'three';

export class FuelStationManager {
  constructor(scene, options = {}) {
    if (!scene || !scene.isScene) {
      throw new Error(
        'FuelStationManager requires a THREE.Scene.'
      );
    }

    this.scene = scene;

    this.options = {
      economyManager: null,
      gameManager: null,
      playerVehicle: null,

      startingFuel: 100,
      fuelCapacity: 100,
      fuelPricePerLitre: 180,

      lowFuelThreshold: 20,
      criticalFuelThreshold: 8,

      stationCount: 5,
      interactionDistance: 12,

      ...options
    };

    this.fuel = THREE.MathUtils.clamp(
      Number(this.options.startingFuel) || 0,
      0,
      this.options.fuelCapacity
    );

    this.fuelCapacity = this.options.fuelCapacity;
    this.fuelPricePerLitre =
      this.options.fuelPricePerLitre;

    this.stations = [];
    this.listeners = new Map();

    this.nextStationId = 1;

    this.totalFuelPurchased = 0;
    this.totalFuelConsumed = 0;
    this.totalFuelSpent = 0;

    this.lowFuelWarningSent = false;
    this.criticalFuelWarningSent = false;

    this.disposed = false;

    this.group = new THREE.Group();
    this.group.name = 'KenyaFuelStations';

    this.scene.add(this.group);

    this.materials = this.createMaterials();

    this.createDefaultStations(this.options.stationCount);
  }

  /**
   * Create shared station materials.
   */
  createMaterials() {
    return {
      red: new THREE.MeshStandardMaterial({
        color: '#D92727',
        roughness: 0.6
      }),

      white: new THREE.MeshStandardMaterial({
        color: '#F5F5F5',
        roughness: 0.7
      }),

      blue: new THREE.MeshStandardMaterial({
        color: '#1657A5',
        roughness: 0.6
      }),

      yellow: new THREE.MeshStandardMaterial({
        color: '#F4C542',
        roughness: 0.6
      }),

      black: new THREE.MeshStandardMaterial({
        color: '#202020',
        roughness: 0.85
      }),

      glass: new THREE.MeshStandardMaterial({
        color: '#A7D8EC',
        transparent: true,
        opacity: 0.6
      }),

      screen: new THREE.MeshStandardMaterial({
        color: '#172B35',
        emissive: '#102B3A',
        emissiveIntensity: 0.8
      })
    };
  }

  /**
   * Create a canvas sign.
   */
  createSign(text, background = '#D92727') {
    const canvas = document.createElement('canvas');

    canvas.width = 512;
    canvas.height = 160;

    const context = canvas.getContext('2d');

    context.fillStyle = background;
    context.fillRect(0, 0, 512, 160);

    context.fillStyle = '#FFFFFF';
    context.font = 'bold 55px Arial';
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    context.fillText(text, 256, 80);

    const texture = new THREE.CanvasTexture(canvas);

    const material = new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.DoubleSide
    });

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 1.5),
      material
    );

    sign.userData.ownedTexture = texture;
    sign.userData.ownedMaterial = material;

    return sign;
  }

  /**
   * Create the physical fuel station.
   */
  createStationModel(station) {
    const model = new THREE.Group();

    // Main station building.
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(11, 4, 8),
      this.materials.white
    );

    building.position.set(0, 2, -5);
    building.castShadow = true;

    model.add(building);

    // Roof canopy.
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.45, 12),
      this.materials.red
    );

    canopy.position.set(0, 5, 2);
    canopy.castShadow = true;

    model.add(canopy);

    // Canopy supports.
    [-6.5, 6.5].forEach(x => {
      [-2, 5].forEach(z => {
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 5, 0.3),
          this.materials.red
        );

        pillar.position.set(x, 2.5, z);
        model.add(pillar);
      });
    });

    // Fuel pumps.
    [-4, 0, 4].forEach(x => {
      const pump = new THREE.Group();

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 1.8, 0.8),
        this.materials.red
      );

      base.position.y = 0.9;
      pump.add(base);

      const display = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.42, 0.06),
        this.materials.screen
      );

      display.position.set(0, 1.35, 0.43);
      pump.add(display);

      const nozzle = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.5, 0.12),
        this.materials.black
      );

      nozzle.position.set(0.55, 1.05, 0);
      pump.add(nozzle);

      pump.position.set(x, 0, 2);

      model.add(pump);
    });

    // Fuel station sign.
    const sign = this.createSign(
      station.displayName,
      station.brandColor
    );

    sign.position.set(0, 7, -8);
    model.add(sign);

    // Small roadside price board.
    const priceBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 1.7, 0.2),
      this.materials.black
    );

    priceBoard.position.set(7.5, 2.5, -2);
    model.add(priceBoard);

    return model;
  }

  /**
   * Default fictional fuel stations.
   *
   * Names and positions are game locations, not
   * real-world station addresses or current fuel prices.
   */
  createDefaultStations(count = 5) {
    const locations = [
      {
        name: 'Nairobi Fuel Stop',
        displayName: 'NAIROBI FUEL',
        x: 18,
        z: -350,
        price: 180,
        brandColor: '#D92727'
      },
      {
        name: 'Thika Highway Fuel',
        displayName: 'HIGHWAY FUEL',
        x: -18,
        z: -180,
        price: 178,
        brandColor: '#1657A5'
      },
      {
        name: 'Rift Valley Fuel',
        displayName: 'RIFT FUEL',
        x: 18,
        z: -550,
        price: 176,
        brandColor: '#D92727'
      },
      {
        name: 'Nakuru Fuel Stop',
        displayName: 'NAKURU FUEL',
        x: -18,
        z: -750,
        price: 179,
        brandColor: '#1657A5'
      },
      {
        name: 'Coastal Fuel Stop',
        displayName: 'COAST FUEL',
        x: 18,
        z: -950,
        price: 182,
        brandColor: '#D92727'
      }
    ];

    const amount = Math.min(
      count,
      locations.length
    );

    locations.slice(0, amount).forEach(location => {
      this.addStation(location);
    });
  }

  /**
   * Add a new fuel station.
   */
  addStation(config = {}) {
    this.ensureAvailable();

    const station = {
      id: this.nextStationId++,
      name: config.name || 'Fuel Station',
      displayName: config.displayName || 'FUEL STOP',
      position: new THREE.Vector3(
        Number(config.x) || 0,
        0,
        Number(config.z) || 0
      ),
      pricePerLitre: Math.max(
        0,
        Number(config.price) ||
          this.fuelPricePerLitre
      ),
      brandColor: config.brandColor || '#D92727',
      active: true,
      visits: 0
    };

    station.model = this.createStationModel(station);

    station.model.position.copy(station.position);

    this.group.add(station.model);

    this.stations.push(station);

    this.emit('stationAdded', {
      id: station.id,
      name: station.name
    });

    return station;
  }

  /**
   * Find the nearest fuel station.
   */
  getNearestStation(position) {
    if (!position) {
      return null;
    }

    let nearest = null;
    let shortestDistance = Infinity;

    for (const station of this.stations) {
      if (!station.active) {
        continue;
      }

      const distance = position.distanceTo(
        station.position
      );

      if (distance < shortestDistance) {
        shortestDistance = distance;
        nearest = station;
      }
    }

    return nearest
      ? {
          station: nearest,
          distance: shortestDistance
        }
      : null;
  }

  /**
   * Find nearby stations within interaction distance.
   */
  getNearbyStations(position) {
    if (!position) {
      return [];
    }

    return this.stations
      .filter(station => station.active)
      .map(station => ({
        station,
        distance: position.distanceTo(
          station.position
        )
      }))
      .filter(item =>
        item.distance <= this.options.interactionDistance
      )
      .sort((a, b) => a.distance - b.distance);
  }

  /**
   * Calculate fuel consumption.
   *
   * distanceKm is in kilometres.
   * litresPer100Km is the vehicle's consumption rate.
   */
  consumeFuel(distanceKm, litresPer100Km = 25) {
    this.ensureAvailable();

    const distance = Number(distanceKm);
    const consumption = Number(litresPer100Km);

    if (
      !Number.isFinite(distance) ||
      !Number.isFinite(consumption) ||
      distance <= 0 ||
      consumption < 0
    ) {
      return 0;
    }

    const requiredFuel =
      distance * consumption / 100;

    const consumed = Math.min(
      requiredFuel,
      this.fuel
    );

    this.fuel = Math.max(
      0,
      this.fuel - consumed
    );

    this.totalFuelConsumed += consumed;

    this.checkFuelWarnings();

    this.emit('fuelConsumed', {
      consumed,
      remaining: this.fuel,
      requested: requiredFuel
    });

    if (this.fuel <= 0) {
      this.emit('fuelEmpty');
    }

    return consumed;
  }

  /**
   * Calculate fuel consumption from a driving update.
   *
   * speedKmh is kilometres per hour.
   * deltaTime is seconds.
   */
  updateFuelConsumption(
    deltaTime,
    speedKmh,
    litresPer100Km = 25
  ) {
    this.ensureAvailable();

    const dt = Math.max(
      0,
      Number(deltaTime) || 0
    );

    const speed = Math.max(
      0,
      Number(speedKmh) || 0
    );

    const distanceKm = speed * dt / 3600;

    return this.consumeFuel(
      distanceKm,
      litresPer100Km
    );
  }

  /**
   * Refuel the bus.
   *
   * amountLitres may be 'full' or a number.
   */
  refuel(amountLitres, stationId = null) {
    this.ensureAvailable();

    const station = stationId === null
      ? null
      : this.stations.find(
          item => item.id === stationId
        );

    if (
      stationId !== null &&
      (!station || !station.active)
    ) {
      return {
        success: false,
        reason: 'Station not found.'
      };
    }

    const price = station
      ? station.pricePerLitre
      : this.fuelPricePerLitre;

    const availableCapacity =
      this.fuelCapacity - this.fuel;

    if (availableCapacity <= 0) {
      return {
        success: false,
        reason: 'Fuel tank is already full.'
      };
    }

    let litres;

    if (amountLitres === 'full') {
      litres = availableCapacity;
    } else {
      litres = Number(amountLitres);

      if (
        !Number.isFinite(litres) ||
        litres <= 0
      ) {
        return {
          success: false,
          reason: 'Enter a valid fuel quantity.'
        };
      }

      litres = Math.min(
        litres,
        availableCapacity
      );
    }

    const cost = litres * price;

    let paid = false;

    if (this.options.economyManager) {
      const economy = this.options.economyManager;

      if (typeof economy.spend !== 'function') {
        return {
          success: false,
          reason: 'Economy manager cannot process payments.'
        };
      }

      paid = economy.spend(
        cost,
        'Fuel purchase'
      );
    } else if (this.options.gameManager) {
      paid = this.options.gameManager.spendMoney(
        cost,
        'Fuel purchase'
      );
    } else {
      // No economy system connected: free test refuelling.
      paid = true;
    }

    if (!paid) {
      this.emit('refuelFailed', {
        reason: 'Insufficient funds',
        cost
      });

      return {
        success: false,
        reason: 'Not enough money.',
        cost
      };
    }

    this.fuel = Math.min(
      this.fuelCapacity,
      this.fuel + litres
    );

    this.totalFuelPurchased += litres;
    this.totalFuelSpent += cost;

    this.lowFuelWarningSent = false;
    this.criticalFuelWarningSent = false;

    if (station) {
      station.visits++;
    }

    this.emit('refuelCompleted', {
      litres,
      cost,
      pricePerLitre: price,
      remainingFuel: this.fuel,
      station: station?.name || 'Manual refuelling'
    });

    return {
      success: true,
      litres,
      cost,
      remainingFuel: this.fuel
    };
  }

  /**
   * Check and emit low-fuel warnings.
   */
  checkFuelWarnings() {
    const percentage =
      this.fuel / this.fuelCapacity * 100;

    if (
      percentage <= this.options.criticalFuelThreshold &&
      !this.criticalFuelWarningSent
    ) {
      this.criticalFuelWarningSent = true;

      this.emit('criticalFuelWarning', {
        fuel: this.fuel,
        percentage
      });
    } else if (
      percentage <= this.options.lowFuelThreshold &&
      !this.lowFuelWarningSent
    ) {
      this.lowFuelWarningSent = true;

      this.emit('lowFuelWarning', {
        fuel: this.fuel,
        percentage
      });
    }
  }

  /**
   * Change the fuel price.
   */
  setFuelPrice(price) {
    this.ensureAvailable();

    const value = Number(price);

    if (!Number.isFinite(value) || value < 0) {
      return false;
    }

    this.fuelPricePerLitre = value;

    this.emit('fuelPriceChanged', {
      pricePerLitre: value
    });

    return true;
  }

  /**
   * Change the fuel tank capacity.
   */
  setFuelCapacity(capacity) {
    this.ensureAvailable();

    const value = Number(capacity);

    if (!Number.isFinite(value) || value <= 0) {
      return false;
    }

    this.fuelCapacity = value;

    this.fuel = Math.min(
      this.fuel,
      this.fuelCapacity
    );

    return true;
  }

  /**
   * Get current fuel state.
   */
  getFuelState() {
    return {
      fuel: this.fuel,
      capacity: this.fuelCapacity,
      percentage:
        this.fuelCapacity > 0
          ? this.fuel / this.fuelCapacity * 100
          : 0,
      pricePerLitre: this.fuelPricePerLitre,
      isLow:
        this.fuel <=
        this.fuelCapacity *
        this.options.lowFuelThreshold / 100,
      isCritical:
        this.fuel <=
        this.fuelCapacity *
        this.options.criticalFuelThreshold / 100,
      isEmpty: this.fuel <= 0
    };
  }

  /**
   * Get station information.
   */
  getStations() {
    return this.stations.map(station => ({
      id: station.id,
      name: station.name,
      position: station.position.clone(),
      pricePerLitre: station.pricePerLitre,
      active: station.active,
      visits: station.visits
    }));
  }

  /**
   * Get fuel statistics.
   */
  getStatistics() {
    return {
      fuelPurchased: this.totalFuelPurchased,
      fuelConsumed: this.totalFuelConsumed,
      fuelSpent: this.totalFuelSpent,
      currentFuel: this.fuel,
      fuelCapacity: this.fuelCapacity,
      stationVisits: this.stations.reduce(
        (sum, station) => sum + station.visits,
        0
      )
    };
  }

  /**
   * Enable or disable a station.
   */
  setStationActive(id, active) {
    this.ensureAvailable();

    const station = this.stations.find(
      item => item.id === id
    );

    if (!station) {
      return false;
    }

    station.active = Boolean(active);
    station.model.visible = station.active;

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
          `FuelStationManager event error: ${eventName}`,
          error
        );
      }
    });
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error(
        'FuelStationManager has been disposed.'
      );
    }
  }

  /**
   * Release station resources.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.group.traverse(object => {
      if (object.geometry) {
        object.geometry.dispose();
      }

      if (object.userData.ownedTexture) {
        object.userData.ownedTexture.dispose();
      }

      if (object.userData.ownedMaterial) {
        object.userData.ownedMaterial.dispose();
      }
    });

    this.scene.remove(this.group);

    Object.values(this.materials).forEach(
      material => material.dispose()
    );

    this.stations.length = 0;
    this.listeners.clear();

    this.disposed = true;
  }
}

export default FuelStationManager;
