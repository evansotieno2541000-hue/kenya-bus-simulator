
/**
 * Kenya Bus Simulator
 * Garage Manager
 *
 * Manages the vehicle garage, purchases, upgrades,
 * vehicle selection and Kenyan-style number plates.
 *
 * Registration plates are fictional game-generated
 * registrations, not real NTSA-issued registrations.
 */

export class GarageManager {
  constructor(options = {}) {
    this.options = {
      economyManager: null,
      gameManager: null,
      busCustomization: null,
      ...options
    };

    this.economy = this.options.economyManager;
    this.gameManager = this.options.gameManager;
    this.customization = this.options.busCustomization;

    this.vehicles = new Map();
    this.catalog = new Map();
    this.plateRegistry = new Set();

    this.selectedVehicleId = 'starter-matatu';
    this.listeners = new Map();

    this.plateSequence = 1;
    this.disposed = false;

    this.createVehicleCatalog();
    this.createStarterVehicle();
  }

  /**
   * Available vehicles for purchase.
   */
  createVehicleCatalog() {
    const vehicles = [
      {
        id: 'starter-matatu',
        name: 'Kenyan City Matatu',
        type: 'matatu',
        description: 'A classic urban passenger matatu.',
        price: 0,
        capacity: 14,
        maxSpeed: 100,
        fuelCapacity: 80,
        consumption: 0.28,
        paint: '#7B2CFF',
        unlocked: true
      },
      {
        id: 'city-bus',
        name: 'Urban City Bus',
        type: 'city-bus',
        description: 'A dependable bus for busy city routes.',
        price: 2500000,
        capacity: 45,
        maxSpeed: 90,
        fuelCapacity: 180,
        consumption: 0.42,
        paint: '#4D8DFF',
        unlocked: true
      },
      {
        id: 'luxury-coach',
        name: 'Safari Luxury Coach',
        type: 'coach',
        description: 'A premium long-distance touring coach.',
        price: 12500000,
        capacity: 52,
        maxSpeed: 110,
        fuelCapacity: 350,
        consumption: 0.55,
        paint: '#D8B24C',
        unlocked: true
      },
      {
        id: 'express-matatu',
        name: 'Express Matatu',
        type: 'matatu',
        description: 'A customized high-performance matatu.',
        price: 4200000,
        capacity: 18,
        maxSpeed: 115,
        fuelCapacity: 100,
        consumption: 0.34,
        paint: '#A020F0',
        unlocked: true
      },
      {
        id: 'coastal-shuttle',
        name: 'Coastal Shuttle',
        type: 'shuttle',
        description: 'A comfortable passenger shuttle.',
        price: 3600000,
        capacity: 20,
        maxSpeed: 105,
        fuelCapacity: 95,
        consumption: 0.31,
        paint: '#16B8A6',
        unlocked: true
      }
    ];

    vehicles.forEach(vehicle => {
      this.catalog.set(vehicle.id, {
        ...vehicle
      });
    });
  }

  /**
   * Create the player's starting vehicle.
   */
  createStarterVehicle() {
    const starter = this.catalog.get('starter-matatu');

    const vehicle = this.createOwnedVehicle(starter);

    this.vehicles.set(vehicle.id, vehicle);

    this.emit('vehicleAdded', this.cloneVehicle(vehicle));
  }

  /**
   * Generate a fictional Kenyan-style game plate.
   *
   * Example: KDA 123A
   */
  generateKenyanPlate() {
    const letters = 'ABCDEFGHJKLMNPRSTUVWXYZ';

    for (let attempt = 0; attempt < 10000; attempt++) {
      const first = letters[
        Math.floor(Math.random() * letters.length)
      ];

      const second = letters[
        Math.floor(Math.random() * letters.length)
      ];

      const third = letters[
        Math.floor(Math.random() * letters.length)
      ];

      const number = String(
        Math.floor(Math.random() * 999) + 1
      ).padStart(3, '0');

      const suffix = letters[
        Math.floor(Math.random() * letters.length)
      ];

      const plate = `K${first}${second} ${number}${suffix}`;

      if (!this.plateRegistry.has(plate)) {
        this.plateRegistry.add(plate);
        return plate;
      }
    }

    // Fallback for an extremely unlikely collision.
    const fallback = `KAA ${String(
      this.plateSequence++
    ).padStart(3, '0')}Z`;

    this.plateRegistry.add(fallback);

    return fallback;
  }

  /**
   * Describe front and rear plate appearance.
   */
  createPlateAppearance(vehicleType) {
    const commercialTypes = [
      'matatu',
      'city-bus',
      'coach',
      'shuttle'
    ];

    const isCommercial = commercialTypes.includes(
      vehicleType
    );

    return {
      front: {
        background: '#FFFFFF',
        textColor: '#111111',
        borderColor: '#222222'
      },

      rear: {
        background: '#F5D447',
        textColor: '#111111',
        borderColor: '#222222'
      },

      vehicleClass: isCommercial
        ? 'commercial'
        : 'private'
    };
  }

  /**
   * Create an owned vehicle record.
   */
  createOwnedVehicle(data) {
    const plate = this.generateKenyanPlate();

    return {
      id: data.id,
      name: data.name,
      type: data.type,
      description: data.description || '',
      purchasePrice: Number(data.price) || 0,

      plate,
      registration: plate,

      plateAppearance: this.createPlateAppearance(
        data.type
      ),

      capacity: data.capacity || 0,
      maxSpeed: data.maxSpeed || 0,
      fuelCapacity: data.fuelCapacity || 0,
      consumption: data.consumption || 0,

      paint: data.paint || '#7B2CFF',

      condition: 100,
      engineLevel: 1,
      handlingLevel: 1,
      comfortLevel: 1,

      upgrades: [],

      owned: true,
      purchasedAt: Date.now()
    };
  }

  /**
   * Return a safe copy of a vehicle.
   */
  cloneVehicle(vehicle) {
    return {
      ...vehicle,
      plateAppearance: {
        front: { ...vehicle.plateAppearance.front },
        rear: { ...vehicle.plateAppearance.rear },
        vehicleClass: vehicle.plateAppearance.vehicleClass
      },
      upgrades: [...vehicle.upgrades]
    };
  }

  /**
   * Get the full vehicle catalog.
   */
  getCatalog() {
    return Array.from(this.catalog.values()).map(
      vehicle => ({ ...vehicle })
    );
  }

  /**
   * Get available vehicles that the player does not own.
   */
  getAvailableVehicles() {
    return this.getCatalog().filter(
      vehicle => !this.vehicles.has(vehicle.id)
    );
  }

  /**
   * Get all owned vehicles.
   */
  getOwnedVehicles() {
    return Array.from(this.vehicles.values()).map(
      vehicle => this.cloneVehicle(vehicle)
    );
  }

  /**
   * Get a vehicle by ID.
   */
  getVehicle(vehicleId) {
    const vehicle = this.vehicles.get(vehicleId);

    return vehicle
      ? this.cloneVehicle(vehicle)
      : null;
  }

  /**
   * Purchase a vehicle.
   */
  purchaseVehicle(vehicleId) {
    this.ensureAvailable();

    const data = this.catalog.get(vehicleId);

    if (!data) {
      return {
        success: false,
        reason: 'Vehicle not found.'
      };
    }

    if (this.vehicles.has(vehicleId)) {
      return {
        success: false,
        reason: 'You already own this vehicle.'
      };
    }

    if (data.price <= 0) {
      return {
        success: false,
        reason: 'This vehicle is not available for purchase.'
      };
    }

    if (!this.economy) {
      return {
        success: false,
        reason: 'Economy manager is not connected.'
      };
    }

    const payment = this.economy.purchaseVehicle({
      id: data.id,
      name: data.name,
      price: data.price
    });

    if (!payment.success) {
      return {
        success: false,
        reason: payment.reason || 'Purchase failed.'
      };
    }

    const vehicle = this.createOwnedVehicle(data);

    this.vehicles.set(vehicle.id, vehicle);

    this.emit('vehiclePurchased', {
      vehicle: this.cloneVehicle(vehicle),
      price: data.price
    });

    return {
      success: true,
      vehicle: this.cloneVehicle(vehicle),
      price: data.price
    };
  }

  /**
   * Select an owned vehicle.
   */
  selectVehicle(vehicleId) {
    this.ensureAvailable();

    const vehicle = this.vehicles.get(vehicleId);

    if (!vehicle) {
      return {
        success: false,
        reason: 'Vehicle is not owned.'
      };
    }

    this.selectedVehicleId = vehicleId;

    if (this.economy) {
      this.economy.selectVehicle(vehicleId);
    }

    if (this.gameManager) {
      this.gameManager.setCurrentVehicle({
        id: vehicle.id,
        name: vehicle.name,
        type: vehicle.type,
        plate: vehicle.plate
      });
    }

    this.emit('vehicleSelected', this.cloneVehicle(vehicle));

    return {
      success: true,
      vehicle: this.cloneVehicle(vehicle)
    };
  }

  /**
   * Get the currently selected vehicle.
   */
  getSelectedVehicle() {
    return this.getVehicle(this.selectedVehicleId);
  }

  /**
   * Change vehicle paint.
   */
  repaintVehicle(vehicleId, color) {
    this.ensureAvailable();

    const vehicle = this.vehicles.get(vehicleId);

    if (!vehicle) {
      return {
        success: false,
        reason: 'Vehicle not found.'
      };
    }

    if (
      typeof color !== 'string' ||
      !/^#[0-9A-Fa-f]{6}$/.test(color)
    ) {
      return {
        success: false,
        reason: 'Invalid paint color.'
      };
    }

    const repaintCost = 15000;

    if (!this.economy) {
      return {
        success: false,
        reason: 'Economy manager is not connected.'
      };
    }

    if (!this.economy.spend(repaintCost, 'Vehicle repaint')) {
      return {
        success: false,
        reason: 'Not enough money.'
      };
    }

    vehicle.paint = color;

    this.emit('vehicleRepainted', {
      vehicle: this.cloneVehicle(vehicle),
      color,
      cost: repaintCost
    });

    return {
      success: true,
      color,
      cost: repaintCost
    };
  }

  /**
   * Purchase a vehicle upgrade.
   */
  upgradeVehicle(vehicleId, upgradeType) {
    this.ensureAvailable();

    const vehicle = this.vehicles.get(vehicleId);

    if (!vehicle) {
      return {
        success: false,
        reason: 'Vehicle not found.'
      };
    }

    const upgrades = {
      engine: {
        property: 'engineLevel',
        cost: 85000,
        maximum: 5
      },

      handling: {
        property: 'handlingLevel',
        cost: 45000,
        maximum: 5
      },

      comfort: {
        property: 'comfortLevel',
        cost: 60000,
        maximum: 5
      }
    };

    const upgrade = upgrades[upgradeType];

    if (!upgrade) {
      return {
        success: false,
        reason: 'Unknown upgrade.'
      };
    }

    const currentLevel = vehicle[upgrade.property];

    if (currentLevel >= upgrade.maximum) {
      return {
        success: false,
        reason: 'Upgrade is already at maximum level.'
      };
    }

    if (!this.economy) {
      return {
        success: false,
        reason: 'Economy manager is not connected.'
      };
    }

    if (!this.economy.spend(
      upgrade.cost,
      `${upgradeType} upgrade`
    )) {
      return {
        success: false,
        reason: 'Not enough money.'
      };
    }

    vehicle[upgrade.property]++;

    vehicle.upgrades.push({
      type: upgradeType,
      level: vehicle[upgrade.property],
      purchasedAt: Date.now()
    });

    if (upgradeType === 'engine') {
      vehicle.maxSpeed += 5;
    }

    this.emit('vehicleUpgraded', {
      vehicle: this.cloneVehicle(vehicle),
      upgradeType,
      level: vehicle[upgrade.property],
      cost: upgrade.cost
    });

    return {
      success: true,
      level: vehicle[upgrade.property],
      cost: upgrade.cost
    };
  }

  /**
   * Update vehicle condition after damage or repair.
   */
  setVehicleCondition(vehicleId, condition) {
    this.ensureAvailable();

    const vehicle = this.vehicles.get(vehicleId);

    if (!vehicle) {
      return false;
    }

    const value = Number(condition);

    if (!Number.isFinite(value)) {
      return false;
    }

    vehicle.condition = Math.max(
      0,
      Math.min(100, value)
    );

    this.emit('vehicleConditionChanged', {
      vehicleId,
      condition: vehicle.condition
    });

    return true;
  }

  /**
   * Get registration plate information.
   */
  getRegistration(vehicleId) {
    const vehicle = this.vehicles.get(vehicleId);

    if (!vehicle) {
      return null;
    }

    return {
      number: vehicle.plate,
      front: {
        ...vehicle.plateAppearance.front
      },
      rear: {
        ...vehicle.plateAppearance.rear
      },
      vehicleClass: vehicle.plateAppearance.vehicleClass
    };
  }

  /**
   * Validate a game-generated plate format.
   */
  isValidKenyanStylePlate(plate) {
    return /^K[A-Z]{2} \d{3}[A-Z]$/.test(
      String(plate).toUpperCase()
    );
  }

  /**
   * Return garage statistics.
   */
  getGarageStatistics() {
    const owned = Array.from(this.vehicles.values());

    return {
      ownedVehicles: owned.length,
      availableVehicles: this.catalog.size - owned.length,
      selectedVehicle: this.selectedVehicleId,
      totalVehicleValue: owned.reduce(
        (total, vehicle) =>
          total + vehicle.purchasePrice,
        0
      )
    };
  }

  /**
   * Save garage progress.
   */
  save() {
    this.ensureAvailable();

    const data = {
      version: 1,
      selectedVehicleId: this.selectedVehicleId,
      vehicles: Array.from(this.vehicles.values()),
      plateSequence: this.plateSequence
    };

    try {
      localStorage.setItem(
        'kenyaBusGarageSave',
        JSON.stringify(data)
      );

      this.emit('garageSaved');

      return true;
    } catch (error) {
      console.error('Garage save failed:', error);
      return false;
    }
  }

  /**
   * Load garage progress.
   */
  load() {
    this.ensureAvailable();

    try {
      const raw = localStorage.getItem(
        'kenyaBusGarageSave'
      );

      if (!raw) {
        return false;
      }

      const data = JSON.parse(raw);

      if (
        !data ||
        data.version !== 1 ||
        !Array.isArray(data.vehicles)
      ) {
        return false;
      }

      const loadedVehicles = new Map();
      const loadedPlates = new Set();

      for (const vehicle of data.vehicles) {
        if (
          !vehicle ||
          !vehicle.id ||
          !vehicle.name ||
          !this.isValidKenyanStylePlate(vehicle.plate) ||
          loadedPlates.has(vehicle.plate)
        ) {
          continue;
        }

        loadedVehicles.set(vehicle.id, vehicle);
        loadedPlates.add(vehicle.plate);
      }

      if (!loadedVehicles.has('starter-matatu')) {
        return false;
      }

      this.vehicles = loadedVehicles;
      this.plateRegistry = loadedPlates;

      this.plateSequence = Math.max(
        1,
        Number(data.plateSequence) || 1
      );

      this.selectedVehicleId =
        loadedVehicles.has(data.selectedVehicleId)
          ? data.selectedVehicleId
          : 'starter-matatu';

      this.emit('garageLoaded', this.getGarageStatistics());

      return true;
    } catch (error) {
      console.error('Garage load failed:', error);
      return false;
    }
  }

  /**
   * Event listener registration.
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
          `GarageManager event error: ${eventName}`,
          error
        );
      }
    });
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error('GarageManager has been disposed.');
    }
  }

  /**
   * Release event listeners.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.listeners.clear();
    this.disposed = true;
  }
}

export default GarageManager;
