
/**
 * Kenya Bus Simulator
 * Economy Manager
 *
 * Handles player finances, fuel, repairs,
 * vehicle purchases, maintenance and income.
 *
 * All money values are in Kenyan shillings (KSh).
 */

export class EconomyManager {
  constructor(options = {}) {
    this.options = {
      gameManager: null,
      startingBalance: 50000,
      fuelPricePerLitre: 185,
      maintenanceIntervalKm: 500,
      ...options
    };

    this.gameManager = this.options.gameManager;

    this.balance = this.options.startingBalance;

    this.fuel = {
      capacity: 120,
      current: 120,
      pricePerLitre: this.options.fuelPricePerLitre,
      consumptionPerKm: 0.32,
      totalUsed: 0
    };

    this.vehicle = {
      name: 'Starter Matatu',
      purchasePrice: 0,
      condition: 100,
      maintenanceDistance: 0,
      maintenanceDue: false,
      owned: true
    };

    this.ownedVehicles = [
      {
        id: 'starter-matatu',
        name: 'Starter Matatu',
        purchasePrice: 0,
        condition: 100,
        owned: true
      }
    ];

    this.expenses = [];
    this.income = [];

    this.statistics = {
      totalFuelSpent: 0,
      totalRepairCosts: 0,
      totalMaintenanceCosts: 0,
      totalVehiclePurchases: 0,
      totalIncome: 0,
      totalExpenses: 0
    };

    this.listeners = new Map();
    this.disposed = false;
  }

  /**
   * Return the player's current balance.
   */
  getBalance() {
    return this.balance;
  }

  /**
   * Add money to the economy.
   */
  earn(amount, reason = 'Business income') {
    this.ensureAvailable();

    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0) {
      return false;
    }

    this.balance += value;

    this.statistics.totalIncome += value;

    this.income.push({
      amount: value,
      reason,
      date: Date.now()
    });

    if (this.gameManager) {
      this.gameManager.addMoney(value, reason);
    }

    this.emit('incomeReceived', {
      amount: value,
      balance: this.balance,
      reason
    });

    return true;
  }

  /**
   * Spend money from the economy.
   */
  spend(amount, reason = 'Business expense') {
    this.ensureAvailable();

    const value = Number(amount);

    if (
      !Number.isFinite(value) ||
      value <= 0 ||
      value > this.balance
    ) {
      this.emit('paymentRejected', {
        amount: value,
        balance: this.balance,
        reason
      });

      return false;
    }

    this.balance -= value;

    this.statistics.totalExpenses += value;

    this.expenses.push({
      amount: value,
      reason,
      date: Date.now()
    });

    if (this.gameManager) {
      this.gameManager.spendMoney(value, reason);
    }

    this.emit('expensePaid', {
      amount: value,
      balance: this.balance,
      reason
    });

    return true;
  }

  /**
   * Calculate fuel needed for a journey.
   */
  calculateFuelCost(distanceKm) {
    const distance = Number(distanceKm);

    if (!Number.isFinite(distance) || distance <= 0) {
      return 0;
    }

    const litres = distance * this.fuel.consumptionPerKm;

    return litres * this.fuel.pricePerLitre;
  }

  /**
   * Purchase fuel.
   */
  refuel(litres) {
    this.ensureAvailable();

    const amount = Number(litres);

    if (!Number.isFinite(amount) || amount <= 0) {
      return {
        success: false,
        reason: 'Invalid fuel quantity.'
      };
    }

    const availableSpace =
      this.fuel.capacity - this.fuel.current;

    if (availableSpace <= 0) {
      return {
        success: false,
        reason: 'Fuel tank is already full.'
      };
    }

    const actualLitres = Math.min(
      amount,
      availableSpace
    );

    const cost =
      actualLitres * this.fuel.pricePerLitre;

    if (!this.spend(cost, 'Fuel purchase')) {
      return {
        success: false,
        reason: 'Not enough money.'
      };
    }

    this.fuel.current += actualLitres;

    this.emit('fuelPurchased', {
      litres: actualLitres,
      cost,
      fuelLevel: this.fuel.current
    });

    return {
      success: true,
      litres: actualLitres,
      cost,
      fuelLevel: this.fuel.current
    };
  }

  /**
   * Consume fuel while driving.
   */
  consumeFuel(distanceKm, multiplier = 1) {
    this.ensureAvailable();

    const distance = Number(distanceKm);
    const factor = Math.max(0, Number(multiplier) || 0);

    if (!Number.isFinite(distance) || distance <= 0) {
      return {
        success: false,
        reason: 'Invalid driving distance.'
      };
    }

    const required =
      distance * this.fuel.consumptionPerKm * factor;

    if (required > this.fuel.current) {
      return {
        success: false,
        reason: 'Out of fuel.',
        fuelRemaining: this.fuel.current
      };
    }

    this.fuel.current -= required;
    this.fuel.totalUsed += required;

    this.statistics.totalFuelSpent +=
      required * this.fuel.pricePerLitre;

    this.emit('fuelConsumed', {
      litres: required,
      fuelRemaining: this.fuel.current
    });

    return {
      success: true,
      litres: required,
      fuelRemaining: this.fuel.current
    };
  }

  /**
   * Change fuel station pricing.
   */
  setFuelPrice(pricePerLitre) {
    this.ensureAvailable();

    const price = Number(pricePerLitre);

    if (!Number.isFinite(price) || price <= 0) {
      return false;
    }

    this.fuel.pricePerLitre = price;

    this.emit('fuelPriceChanged', price);

    return true;
  }

  /**
   * Calculate vehicle repair price.
   */
  calculateRepairCost(targetCondition = 100) {
    const target = Math.max(
      0,
      Math.min(100, Number(targetCondition))
    );

    const missingCondition = Math.max(
      0,
      target - this.vehicle.condition
    );

    return Math.round(missingCondition * 180);
  }

  /**
   * Repair the vehicle.
   */
  repairVehicle(targetCondition = 100) {
    this.ensureAvailable();

    const target = Math.max(
      0,
      Math.min(100, Number(targetCondition))
    );

    if (!Number.isFinite(target)) {
      return {
        success: false,
        reason: 'Invalid repair condition.'
      };
    }

    if (target <= this.vehicle.condition) {
      return {
        success: false,
        reason: 'No repair is required.'
      };
    }

    const cost = this.calculateRepairCost(target);

    if (!this.spend(cost, 'Vehicle repairs')) {
      return {
        success: false,
        reason: 'Not enough money.'
      };
    }

    this.vehicle.condition = target;

    this.emit('vehicleRepaired', {
      condition: target,
      cost
    });

    return {
      success: true,
      condition: target,
      cost
    };
  }

  /**
   * Damage the current vehicle.
   */
  damageVehicle(amount) {
    this.ensureAvailable();

    const damage = Number(amount);

    if (!Number.isFinite(damage) || damage <= 0) {
      return false;
    }

    this.vehicle.condition = Math.max(
      0,
      this.vehicle.condition - damage
    );

    this.emit('vehicleDamaged', {
      damage,
      condition: this.vehicle.condition
    });

    return this.vehicle.condition;
  }

  /**
   * Record distance driven for maintenance.
   */
  recordDistance(distanceKm) {
    this.ensureAvailable();

    const distance = Number(distanceKm);

    if (!Number.isFinite(distance) || distance <= 0) {
      return false;
    }

    this.vehicle.maintenanceDistance += distance;

    if (
      this.vehicle.maintenanceDistance >=
      this.options.maintenanceIntervalKm
    ) {
      this.vehicle.maintenanceDue = true;

      this.emit('maintenanceDue', {
        distance: this.vehicle.maintenanceDistance
      });
    }

    return true;
  }

  /**
   * Perform scheduled vehicle maintenance.
   */
  performMaintenance() {
    this.ensureAvailable();

    if (!this.vehicle.maintenanceDue) {
      return {
        success: false,
        reason: 'Maintenance is not due.'
      };
    }

    const cost = 3500;

    if (!this.spend(cost, 'Vehicle maintenance')) {
      return {
        success: false,
        reason: 'Not enough money.'
      };
    }

    this.vehicle.maintenanceDistance = 0;
    this.vehicle.maintenanceDue = false;

    this.statistics.totalMaintenanceCosts += cost;

    this.emit('maintenanceCompleted', {
      cost
    });

    return {
      success: true,
      cost
    };
  }

  /**
   * Purchase another vehicle.
   */
  purchaseVehicle(vehicleData) {
    this.ensureAvailable();

    if (
      !vehicleData ||
      !vehicleData.id ||
      !vehicleData.name
    ) {
      return {
        success: false,
        reason: 'Invalid vehicle information.'
      };
    }

    if (
      this.ownedVehicles.some(
        vehicle => vehicle.id === vehicleData.id
      )
    ) {
      return {
        success: false,
        reason: 'Vehicle already owned.'
      };
    }

    const price = Number(vehicleData.price);

    if (!Number.isFinite(price) || price <= 0) {
      return {
        success: false,
        reason: 'Invalid vehicle price.'
      };
    }

    if (!this.spend(price, `Purchased ${vehicleData.name}`)) {
      return {
        success: false,
        reason: 'Not enough money.'
      };
    }

    const vehicle = {
      id: vehicleData.id,
      name: vehicleData.name,
      purchasePrice: price,
      condition: 100,
      owned: true
    };

    this.ownedVehicles.push(vehicle);

    this.statistics.totalVehiclePurchases += price;

    this.emit('vehiclePurchased', {
      ...vehicle
    });

    return {
      success: true,
      vehicle: { ...vehicle },
      balance: this.balance
    };
  }

  /**
   * Select an owned vehicle.
   */
  selectVehicle(vehicleId) {
    this.ensureAvailable();

    const vehicle = this.ownedVehicles.find(
      item => item.id === vehicleId
    );

    if (!vehicle) {
      return false;
    }

    this.vehicle = {
      ...vehicle,
      maintenanceDistance:
        this.vehicle.maintenanceDistance,
      maintenanceDue:
        this.vehicle.maintenanceDue
    };

    this.emit('vehicleSelected', {
      ...this.vehicle
    });

    return true;
  }

  /**
   * Return a list of owned vehicles.
   */
  getOwnedVehicles() {
    return this.ownedVehicles.map(
      vehicle => ({ ...vehicle })
    );
  }

  /**
   * Pay a driver or conductor salary.
   */
  payStaffSalary(amount, staffName = 'Staff member') {
    this.ensureAvailable();

    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0) {
      return false;
    }

    return this.spend(
      value,
      `Salary: ${staffName}`
    );
  }

  /**
   * Pay road tolls or parking fees.
   */
  payRoadFee(amount, feeType = 'Road fee') {
    this.ensureAvailable();

    return this.spend(amount, feeType);
  }

  /**
   * Get recent financial transactions.
   */
  getTransactions(limit = 20) {
    const combined = [
      ...this.income.map(item => ({
        ...item,
        type: 'income'
      })),
      ...this.expenses.map(item => ({
        ...item,
        type: 'expense'
      }))
    ];

    return combined
      .sort((a, b) => b.date - a.date)
      .slice(0, Math.max(0, limit));
  }

  /**
   * Return financial statistics.
   */
  getFinancialReport() {
    return {
      balance: this.balance,
      totalIncome: this.statistics.totalIncome,
      totalExpenses: this.statistics.totalExpenses,
      fuelCosts: this.statistics.totalFuelSpent,
      repairCosts: this.statistics.totalRepairCosts,
      maintenanceCosts:
        this.statistics.totalMaintenanceCosts,
      vehiclePurchases:
        this.statistics.totalVehiclePurchases,
      profit:
        this.statistics.totalIncome -
        this.statistics.totalExpenses
    };
  }

  /**
   * Save economy data.
   */
  save() {
    this.ensureAvailable();

    const data = {
      version: 1,
      balance: this.balance,
      fuel: this.fuel,
      vehicle: this.vehicle,
      ownedVehicles: this.ownedVehicles,
      expenses: this.expenses,
      income: this.income,
      statistics: this.statistics
    };

    try {
      localStorage.setItem(
        'kenyaBusEconomySave',
        JSON.stringify(data)
      );

      this.emit('economySaved');

      return true;
    } catch (error) {
      console.error('Economy save failed:', error);
      return false;
    }
  }

  /**
   * Load economy data.
   */
  load() {
    this.ensureAvailable();

    try {
      const raw = localStorage.getItem(
        'kenyaBusEconomySave'
      );

      if (!raw) {
        return false;
      }

      const data = JSON.parse(raw);

      if (
        !data ||
        data.version !== 1 ||
        !Number.isFinite(data.balance) ||
        !data.fuel ||
        !data.vehicle
      ) {
        return false;
      }

      this.balance = data.balance;

      this.fuel = {
        ...this.fuel,
        ...data.fuel
      };

      this.vehicle = {
        ...this.vehicle,
        ...data.vehicle
      };

      this.ownedVehicles = Array.isArray(
        data.ownedVehicles
      )
        ? data.ownedVehicles
        : this.ownedVehicles;

      this.expenses = Array.isArray(data.expenses)
        ? data.expenses
        : [];

      this.income = Array.isArray(data.income)
        ? data.income
        : [];

      this.statistics = {
        ...this.statistics,
        ...data.statistics
      };

      this.emit('economyLoaded');

      return true;
    } catch (error) {
      console.error('Economy load failed:', error);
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
          `EconomyManager event error: ${eventName}`,
          error
        );
      }
    });
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error(
        'EconomyManager has been disposed.'
      );
    }
  }

  /**
   * Release resources.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.listeners.clear();

    this.disposed = true;
  }
}

export default EconomyManager;
