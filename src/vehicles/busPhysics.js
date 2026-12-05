
import * as THREE from 'three';

/**
 * Kenya Bus Simulator
 * Vehicle Physics System
 *
 * Handles basic arcade-simulation vehicle physics.
 * Uses a simplified ground vehicle model rather than
 * a full rigid-body physics engine.
 */
export class BusPhysics {
  constructor(vehicle, options = {}) {
    if (!vehicle || !vehicle.isObject3D) {
      throw new Error(
        'BusPhysics requires a valid THREE.Object3D vehicle.'
      );
    }

    this.vehicle = vehicle;

    this.options = {
      mass: 8500,
      maxSpeed: 105,
      acceleration: 5.5,
      brakingForce: 15,
      reverseSpeed: 22,
      steeringSpeed: 1.5,
      steeringResponse: 5,
      rollingResistance: 0.8,
      airResistance: 0.003,
      grip: 0.9,
      handbrakeStrength: 2.8,
      maxSteeringAngle: 0.58,
      ...options
    };

    this.speed = 0;
    this.velocity = new THREE.Vector3();
    this.accelerationVector = new THREE.Vector3();

    this.steering = 0;
    this.steeringTarget = 0;

    this.throttle = 0;
    this.brake = 0;

    this.handbrake = false;
    this.engineRunning = true;

    this.isReversing = false;
    this.isBraking = false;

    this.odometer = 0;
    this.engineTemperature = 85;
    this.engineHealth = 100;

    this.damage = {
      body: 0,
      engine: 0,
      tyres: 0
    };

    this.currentGear = 'N';
    this.lastSpeed = 0;

    this.forward = new THREE.Vector3(0, 0, -1);
    this.right = new THREE.Vector3(1, 0, 0);

    this.disposed = false;

    this.updateDirections();
  }

  /**
   * Update the vehicle's forward and right directions.
   */
  updateDirections() {
    this.forward
      .set(0, 0, -1)
      .applyQuaternion(this.vehicle.quaternion)
      .normalize();

    this.right
      .set(1, 0, 0)
      .applyQuaternion(this.vehicle.quaternion)
      .normalize();
  }

  /**
   * Set accelerator input.
   * Value must be between 0 and 1.
   */
  setThrottle(value) {
    this.ensureAvailable();

    this.throttle = THREE.MathUtils.clamp(
      Number(value) || 0,
      0,
      1
    );
  }

  /**
   * Set brake input.
   */
  setBrake(value) {
    this.ensureAvailable();

    this.brake = THREE.MathUtils.clamp(
      Number(value) || 0,
      0,
      1
    );
  }

  /**
   * Set steering input.
   * Negative = left, positive = right.
   */
  setSteering(value) {
    this.ensureAvailable();

    this.steeringTarget = THREE.MathUtils.clamp(
      Number(value) || 0,
      -1,
      1
    );
  }

  /**
   * Activate or release handbrake.
   */
  setHandbrake(active) {
    this.ensureAvailable();

    this.handbrake = Boolean(active);
  }

  /**
   * Start the engine.
   */
  startEngine() {
    this.ensureAvailable();

    if (this.engineHealth <= 0) {
      return false;
    }

    this.engineRunning = true;

    return true;
  }

  /**
   * Turn off the engine.
   */
  stopEngine() {
    this.ensureAvailable();

    this.engineRunning = false;
    this.throttle = 0;

    return true;
  }

  /**
   * Calculate acceleration from engine power.
   */
  calculateEngineAcceleration() {
    if (!this.engineRunning) {
      return 0;
    }

    const speedRatio = Math.abs(this.speed) /
      this.options.maxSpeed;

    const powerLoss = THREE.MathUtils.clamp(
      1 - speedRatio * 0.65,
      0.25,
      1
    );

    const engineCondition = this.engineHealth / 100;

    return (
      this.options.acceleration *
      this.throttle *
      powerLoss *
      engineCondition
    );
  }

  /**
   * Calculate braking strength.
   */
  calculateBraking() {
    let strength = this.options.brakingForce *
      this.brake;

    if (this.handbrake) {
      strength +=
        this.options.handbrakeStrength * 5;
    }

    return strength;
  }

  /**
   * Apply rolling and air resistance.
   */
  calculateResistance() {
    const rolling =
      this.options.rollingResistance *
      Math.sign(this.speed);

    const air =
      this.options.airResistance *
      this.speed *
      Math.abs(this.speed);

    return rolling + air;
  }

  /**
   * Smoothly move steering towards its target.
   */
  updateSteering(deltaTime) {
    const response = Math.min(
      1,
      this.options.steeringResponse * deltaTime
    );

    this.steering +=
      (this.steeringTarget - this.steering) * response;

    const speedRatio = THREE.MathUtils.clamp(
      Math.abs(this.speed) / 80,
      0,
      1
    );

    // Reduce steering sensitivity at high speeds.
    const highSpeedFactor =
      1 - speedRatio * 0.45;

    return (
      this.steering *
      this.options.steeringSpeed *
      highSpeedFactor
    );
  }

  /**
   * Calculate the current gear indicator.
   */
  updateGear() {
    if (Math.abs(this.speed) < 0.5) {
      this.currentGear = 'N';
    } else if (this.speed < 0) {
      this.currentGear = 'R';
    } else if (this.speed < 20) {
      this.currentGear = '1';
    } else if (this.speed < 40) {
      this.currentGear = '2';
    } else if (this.speed < 65) {
      this.currentGear = '3';
    } else if (this.speed < 85) {
      this.currentGear = '4';
    } else {
      this.currentGear = '5';
    }
  }

  /**
   * Main physics update.
   *
   * Call this once per frame.
   */
  update(deltaTime) {
    this.ensureAvailable();

    if (!Number.isFinite(deltaTime) || deltaTime <= 0) {
      return;
    }

    const dt = Math.min(deltaTime, 0.05);

    this.lastSpeed = this.speed;

    this.updateSteering(dt);

    const engineAcceleration =
      this.calculateEngineAcceleration();

    const braking =
      this.calculateBraking();

    const resistance =
      this.calculateResistance();

    let netAcceleration =
      engineAcceleration - resistance;

    // Brake against current movement.
    if (this.brake > 0 || this.handbrake) {
      if (Math.abs(this.speed) > 0.01) {
        netAcceleration -=
          Math.sign(this.speed) * braking;
      }
    }

    // Avoid sudden engine-powered reverse motion.
    if (this.speed < 0 && this.throttle > 0) {
      netAcceleration +=
        this.options.acceleration * this.throttle * 0.45;
    }

    this.speed += netAcceleration * dt;

    this.speed = THREE.MathUtils.clamp(
      this.speed,
      -this.options.reverseSpeed,
      this.options.maxSpeed
    );

    // Stop small residual movement.
    if (
      Math.abs(this.speed) < 0.15 &&
      (this.brake > 0 || this.handbrake || this.throttle === 0)
    ) {
      this.speed = 0;
    }

    this.isReversing = this.speed < -0.1;
    this.isBraking = this.brake > 0 || this.handbrake;

    this.updateGear();
    this.updateVehicleRotation(dt);
    this.updateVehicleMovement(dt);
    this.updateOdometer(dt);
    this.updateEngineTemperature(dt);

    return this.getState();
  }

  /**
   * Turn the bus based on steering and speed.
   */
  updateVehicleRotation(deltaTime) {
    const speedFactor = THREE.MathUtils.clamp(
      Math.abs(this.speed) / 12,
      0,
      1
    );

    const steeringAngle =
      this.steering *
      this.options.maxSteeringAngle *
      speedFactor;

    const direction = this.speed < 0 ? -1 : 1;

    const rotationAmount =
      steeringAngle * direction * deltaTime;

    this.vehicle.rotation.y += rotationAmount;

    this.updateDirections();
  }

  /**
   * Move the vehicle along its forward direction.
   */
  updateVehicleMovement(deltaTime) {
    const movement = this.forward.clone()
      .multiplyScalar(this.speed * deltaTime);

    this.vehicle.position.add(movement);

    this.velocity.copy(this.forward)
      .multiplyScalar(this.speed);

    this.accelerationVector.copy(this.velocity)
      .sub(
        this.forward.clone().multiplyScalar(this.lastSpeed)
      )
      .divideScalar(deltaTime);
  }

  /**
   * Track total distance travelled.
   */
  updateOdometer(deltaTime) {
    const distance = Math.abs(this.speed) * deltaTime;

    this.odometer += distance / 1000;
  }

  /**
   * Simulate basic engine temperature changes.
   */
  updateEngineTemperature(deltaTime) {
    if (this.engineRunning && this.throttle > 0.3) {
      this.engineTemperature +=
        deltaTime * this.throttle * 0.25;
    } else {
      this.engineTemperature -= deltaTime * 0.08;
    }

    this.engineTemperature = THREE.MathUtils.clamp(
      this.engineTemperature,
      65,
      125
    );
  }

  /**
   * Apply simple damage to the bus.
   */
  applyDamage(type, amount) {
    this.ensureAvailable();

    const validTypes = [
      'body',
      'engine',
      'tyres'
    ];

    if (!validTypes.includes(type)) {
      return false;
    }

    const damageAmount = Math.max(
      0,
      Number(amount) || 0
    );

    this.damage[type] = THREE.MathUtils.clamp(
      this.damage[type] + damageAmount,
      0,
      100
    );

    if (type === 'engine') {
      this.engineHealth = 100 - this.damage.engine;
    }

    if (this.engineHealth <= 0) {
      this.stopEngine();
    }

    return true;
  }

  /**
   * Repair the bus.
   */
  repair(amount = 100) {
    this.ensureAvailable();

    const repairAmount = THREE.MathUtils.clamp(
      Number(amount) || 0,
      0,
      100
    );

    Object.keys(this.damage).forEach(type => {
      this.damage[type] = Math.max(
        0,
        this.damage[type] - repairAmount
      );
    });

    this.engineHealth = 100 - this.damage.engine;

    return this.getState();
  }

  /**
   * Reset movement and controls.
   */
  reset() {
    this.ensureAvailable();

    this.speed = 0;
    this.throttle = 0;
    this.brake = 0;
    this.steering = 0;
    this.steeringTarget = 0;

    this.handbrake = false;
    this.isReversing = false;
    this.isBraking = false;

    this.velocity.set(0, 0, 0);
    this.accelerationVector.set(0, 0, 0);

    this.updateGear();
  }

  /**
   * Return physics and vehicle information.
   */
  getState() {
    return {
      speed: this.speed,
      speedKmh: Math.round(Math.abs(this.speed) * 3.6),
      steering: this.steering,
      throttle: this.throttle,
      brake: this.brake,
      handbrake: this.handbrake,
      reversing: this.isReversing,
      braking: this.isBraking,
      gear: this.currentGear,
      engineRunning: this.engineRunning,
      engineTemperature: Math.round(this.engineTemperature),
      engineHealth: this.engineHealth,
      odometer: Number(this.odometer.toFixed(2)),
      damage: { ...this.damage }
    };
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error(
        'BusPhysics has already been disposed.'
      );
    }
  }

  /**
   * Release references and disable vehicle controls.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.reset();

    this.vehicle = null;
    this.disposed = true;
  }
}

export default BusPhysics;
