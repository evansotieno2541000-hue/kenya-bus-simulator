
/**
 * Kenya Bus Simulator
 * Police and Traffic Enforcement System
 *
 * Includes:
 * - Police patrol vehicles
 * - Roadside speed checks
 * - Police checkpoints
 * - Speeding detection
 * - Traffic fines
 * - Violation events
 */

import * as THREE from 'three';

export class PoliceSystem {
  constructor(scene, options = {}) {
    if (!scene || !scene.isScene) {
      throw new Error('PoliceSystem requires a THREE.Scene.');
    }

    this.scene = scene;

    this.options = {
      playerVehicle: null,
      economyManager: null,
      gameManager: null,

      roadWidth: 14,
      roadCenterZ: -400,
      roadLength: 1200,

      defaultSpeedLimit: 80,
      speedingTolerance: 5,
      detectionDistance: 35,

      fineAmounts: {
        speeding: 1500,
        recklessDriving: 2500,
        checkpoint: 500
      },

      patrolCount: 2,
      checkpointCount: 2,

      ...options
    };

    this.group = new THREE.Group();
    this.group.name = 'KenyanPoliceSystem';

    this.scene.add(this.group);

    this.patrols = [];
    this.checkpoints = [];
    this.speedZones = [];
    this.listeners = new Map();

    this.nextPatrolId = 1;
    this.nextCheckpointId = 1;

    this.detectionCooldown = 0;
    this.checkpointCooldown = 0;

    this.currentSpeedLimit = this.options.defaultSpeedLimit;

    this.totalFines = 0;
    this.totalViolations = 0;

    this.disposed = false;

    this.materials = this.createMaterials();

    this.createDefaultSpeedZones();
    this.createPatrols(this.options.patrolCount);
    this.createCheckpoints(this.options.checkpointCount);
  }

  /**
   * Create shared police vehicle materials.
   */
  createMaterials() {
    return {
      white: new THREE.MeshStandardMaterial({
        color: '#F1F1F1',
        roughness: 0.55
      }),

      black: new THREE.MeshStandardMaterial({
        color: '#171717',
        roughness: 0.65
      }),

      blue: new THREE.MeshStandardMaterial({
        color: '#174A9C',
        roughness: 0.5
      }),

      glass: new THREE.MeshStandardMaterial({
        color: '#80B9D5',
        transparent: true,
        opacity: 0.72,
        roughness: 0.2
      }),

      red: new THREE.MeshStandardMaterial({
        color: '#E32121',
        emissive: '#B00000',
        emissiveIntensity: 1.4
      }),

      beaconBlue: new THREE.MeshStandardMaterial({
        color: '#168BFF',
        emissive: '#0066FF',
        emissiveIntensity: 2
      }),

      yellow: new THREE.MeshStandardMaterial({
        color: '#F5C542',
        roughness: 0.7
      }),

      tyre: new THREE.MeshStandardMaterial({
        color: '#101010',
        roughness: 0.95
      })
    };
  }

  /**
   * Build a simple police patrol vehicle.
   */
  createPoliceVehicle() {
    const vehicle = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2, 0.85, 4.5),
      this.materials.white
    );

    body.position.y = 0.8;
    body.castShadow = true;
    vehicle.add(body);

    const bonnet = new THREE.Mesh(
      new THREE.BoxGeometry(1.95, 0.48, 1.25),
      this.materials.white
    );

    bonnet.position.set(0, 1.08, -1.5);
    vehicle.add(bonnet);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.85, 2.1),
      this.materials.glass
    );

    cabin.position.set(0, 1.55, 0.15);
    vehicle.add(cabin);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.12, 1.9),
      this.materials.white
    );

    roof.position.set(0, 2, 0.15);
    vehicle.add(roof);

    // Blue side markings.
    [-1, 1].forEach(side => {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.22, 3.2),
        this.materials.blue
      );

      stripe.position.set(
        side * 1.01,
        0.9,
        0
      );

      vehicle.add(stripe);
    });

    // Front and rear lights.
    [-1, 1].forEach(side => {
      const headlight = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.2, 0.08),
        this.materials.yellow
      );

      headlight.position.set(
        side * 0.67,
        0.85,
        -2.28
      );

      vehicle.add(headlight);

      const rearLight = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.2, 0.08),
        this.materials.red
      );

      rearLight.position.set(
        side * 0.67,
        0.85,
        2.28
      );

      vehicle.add(rearLight);
    });

    // Wheels.
    const wheelPositions = [
      [-1.02, -1.45],
      [1.02, -1.45],
      [-1.02, 1.45],
      [1.02, 1.45]
    ];

    wheelPositions.forEach(([x, z]) => {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.38, 0.2, 14),
        this.materials.tyre
      );

      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.38, z);

      vehicle.add(wheel);
    });

    // Police roof light bar.
    const lightBar = new THREE.Group();

    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.12, 0.28),
      this.materials.black
    );

    lightBar.add(bar);

    const redBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 12, 8),
      this.materials.red
    );

    redBeacon.position.x = -0.25;
    redBeacon.position.y = 0.12;

    lightBar.add(redBeacon);

    const blueBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 12, 8),
      this.materials.beaconBlue
    );

    blueBeacon.position.x = 0.25;
    blueBeacon.position.y = 0.12;

    lightBar.add(blueBeacon);

    lightBar.position.set(0, 2.12, 0.15);

    vehicle.add(lightBar);

    vehicle.userData.lightBar = lightBar;

    return vehicle;
  }

  /**
   * Create patrol vehicles along the road.
   */
  createPatrols(count = 2) {
    this.ensureAvailable();

    for (let i = 0; i < count; i++) {
      const model = this.createPoliceVehicle();

      const patrol = {
        id: this.nextPatrolId++,
        model,
        speed: 5 + Math.random() * 3,
        direction: i % 2 === 0 ? 1 : -1,
        active: true,
        sirenActive: false,
        beaconTime: Math.random() * 2
      };

      model.position.set(
        i % 2 === 0 ? -11 : 11,
        0,
        this.options.roadCenterZ + (i * 100)
      );

      if (patrol.direction === -1) {
        model.rotation.y = Math.PI;
      }

      this.group.add(model);
      this.patrols.push(patrol);
    }

    return this.patrols.length;
  }

  /**
   * Add a roadside speed limit zone.
   */
  addSpeedZone(config = {}) {
    this.ensureAvailable();

    const zone = {
      id: `speed-zone-${this.speedZones.length + 1}`,
      name: config.name || 'Road speed zone',
      startZ: Number.isFinite(config.startZ)
        ? config.startZ
        : this.options.roadCenterZ - 100,

      endZ: Number.isFinite(config.endZ)
        ? config.endZ
        : this.options.roadCenterZ + 100,

      speedLimit: Math.max(
        10,
        Number(config.speedLimit) ||
          this.options.defaultSpeedLimit
      )
    };

    this.speedZones.push(zone);

    this.emit('speedZoneAdded', { ...zone });

    return zone;
  }

  /**
   * Default speed limit areas.
   *
   * These are fictional gameplay limits, not a statement
   * of the legal speed limit on any real Kenyan road.
   */
  createDefaultSpeedZones() {
    this.addSpeedZone({
      name: 'Town Centre',
      startZ: this.options.roadCenterZ - 100,
      endZ: this.options.roadCenterZ + 100,
      speedLimit: 50
    });

    this.addSpeedZone({
      name: 'Highway',
      startZ: this.options.roadCenterZ + 100,
      endZ: this.options.roadCenterZ + 450,
      speedLimit: 80
    });

    this.addSpeedZone({
      name: 'Residential Area',
      startZ: this.options.roadCenterZ - 450,
      endZ: this.options.roadCenterZ - 100,
      speedLimit: 40
    });
  }

  /**
   * Create a roadside police checkpoint.
   */
  createCheckpoints(count = 2) {
    this.ensureAvailable();

    const positions = [];

    for (let i = 0; i < count; i++) {
      positions.push({
        x: i % 2 === 0 ? -10 : 10,
        z: this.options.roadCenterZ + (i * 280) - 140
      });
    }

    positions.forEach(position => {
      this.addCheckpoint(position);
    });

    return this.checkpoints.length;
  }

  /**
   * Add a checkpoint with cones and a police marker.
   */
  addCheckpoint(position = {}) {
    this.ensureAvailable();

    const x = Number(position.x) || 0;
    const z = Number(position.z) || 0;

    const checkpoint = new THREE.Group();

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 1.2, 0.18),
      this.materials.blue
    );

    sign.position.y = 2.5;
    checkpoint.add(sign);

    const signText = this.createSignText('POLICE CHECK');

    signText.position.set(0, 2.5, 0.11);
    checkpoint.add(signText);

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 2.5, 8),
      this.materials.black
    );

    pole.position.y = 1.25;
    checkpoint.add(pole);

    // Roadside cones.
    [-2, 2].forEach(offset => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 0.75, 8),
        this.materials.yellow
      );

      cone.position.set(offset, 0.38, 0);
      checkpoint.add(cone);
    });

    checkpoint.position.set(x, 0, z);

    this.group.add(checkpoint);

    const record = {
      id: this.nextCheckpointId++,
      model: checkpoint,
      position: new THREE.Vector3(x, 0, z),
      radius: 9,
      active: true,
      inspected: false
    };

    this.checkpoints.push(record);

    this.emit('checkpointCreated', {
      id: record.id,
      position: record.position.clone()
    });

    return record;
  }

  /**
   * Create readable checkpoint text.
   */
  createSignText(message) {
    const canvas = document.createElement('canvas');

    canvas.width = 512;
    canvas.height = 128;

    const context = canvas.getContext('2d');

    context.fillStyle = '#174A9C';
    context.fillRect(0, 0, 512, 128);

    context.fillStyle = '#FFFFFF';
    context.font = 'bold 42px Arial';
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    context.fillText(message, 256, 64);

    const texture = new THREE.CanvasTexture(canvas);

    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.5, 0.62),
      material
    );

    mesh.userData.ownedTexture = texture;
    mesh.userData.ownedMaterial = material;

    return mesh;
  }

  /**
   * Find the speed limit at the player's location.
   */
  getSpeedLimit(position) {
    if (!position) {
      return this.options.defaultSpeedLimit;
    }

    const zone = this.speedZones.find(item => {
      return (
        position.z >= Math.min(item.startZ, item.endZ) &&
        position.z <= Math.max(item.startZ, item.endZ)
      );
    });

    return zone
      ? zone.speedLimit
      : this.options.defaultSpeedLimit;
  }

  /**
   * Update the current speed limit.
   */
  updateSpeedLimit(position) {
    const limit = this.getSpeedLimit(position);

    if (limit !== this.currentSpeedLimit) {
      this.currentSpeedLimit = limit;

      this.emit('speedLimitChanged', {
        speedLimit: limit
      });
    }

    return limit;
  }

  /**
   * Detect speeding.
   *
   * speedKmh must be supplied in kilometres per hour.
   */
  checkSpeeding(speedKmh, position) {
    this.ensureAvailable();

    const speed = Number(speedKmh);

    if (!Number.isFinite(speed) || !position) {
      return false;
    }

    const speedLimit = this.updateSpeedLimit(position);

    const exceeded =
      speed > speedLimit + this.options.speedingTolerance;

    if (!exceeded) {
      return false;
    }

    const nearbyPatrol = this.patrols.some(patrol => {
      if (!patrol.active) {
        return false;
      }

      const distance = patrol.model.position.distanceTo(
        new THREE.Vector3(
          position.x,
          patrol.model.position.y,
          position.z
        )
      );

      return distance <= this.options.detectionDistance;
    });

    const nearbyCheckpoint = this.checkpoints.some(checkpoint => {
      if (!checkpoint.active) {
        return false;
      }

      const distance = checkpoint.position.distanceTo(
        new THREE.Vector3(
          position.x,
          0,
          position.z
        )
      );

      return distance <= checkpoint.radius;
    });

    if (!nearbyPatrol && !nearbyCheckpoint) {
      return false;
    }

    if (this.detectionCooldown > 0) {
      return false;
    }

    this.detectionCooldown = 8;

    this.issueFine(
      'speeding',
      this.options.fineAmounts.speeding,
      {
        speed,
        speedLimit,
        position: position.clone
          ? position.clone()
          : { ...position }
      }
    );

    return true;
  }

  /**
   * Check whether the player has reached a checkpoint.
   */
  checkCheckpoint(position) {
    this.ensureAvailable();

    if (!position) {
      return [];
    }

    const reached = [];

    for (const checkpoint of this.checkpoints) {
      if (!checkpoint.active || checkpoint.inspected) {
        continue;
      }

      const distance = checkpoint.position.distanceTo(
        new THREE.Vector3(
          position.x,
          0,
          position.z
        )
      );

      if (distance <= checkpoint.radius) {
        checkpoint.inspected = true;

        reached.push(checkpoint);

        this.emit('checkpointReached', {
          checkpointId: checkpoint.id
        });
      }
    }

    return reached;
  }

  /**
   * Complete a checkpoint inspection.
   *
   * A fine is issued only when the caller reports a violation.
   */
  completeCheckpoint(checkpointId, violation = null) {
    this.ensureAvailable();

    const checkpoint = this.checkpoints.find(
      item => item.id === checkpointId
    );

    if (!checkpoint || !checkpoint.inspected) {
      return false;
    }

    if (violation) {
      const amount =
        violation === 'speeding'
          ? this.options.fineAmounts.speeding
          : this.options.fineAmounts.checkpoint;

      this.issueFine(violation, amount, {
        checkpointId
      });
    } else {
      this.emit('checkpointPassed', {
        checkpointId
      });
    }

    return true;
  }

  /**
   * Issue a traffic fine and notify the game economy.
   */
  issueFine(type, amount, details = {}) {
    this.ensureAvailable();

    const fine = Math.max(0, Number(amount) || 0);

    if (fine <= 0) {
      return false;
    }

    let paid = false;

    if (
      this.options.economyManager &&
      typeof this.options.economyManager.spend === 'function'
    ) {
      paid = this.options.economyManager.spend(
        fine,
        `Traffic fine: ${type}`
      );
    } else if (
      this.options.gameManager &&
      typeof this.options.gameManager.spendMoney === 'function'
    ) {
      paid = this.options.gameManager.spendMoney(
        fine,
        `Traffic fine: ${type}`
      );
    }

    this.totalViolations++;
    this.totalFines += fine;

    const event = {
      type,
      amount: fine,
      paid,
      currency: 'KSh',
      details,
      timestamp: Date.now()
    };

    this.emit('fineIssued', event);

    if (this.options.gameManager) {
      this.options.gameManager.recordTrafficViolation?.();
    }

    return event;
  }

  /**
   * Report reckless driving.
   */
  reportRecklessDriving(details = {}) {
    this.ensureAvailable();

    return this.issueFine(
      'recklessDriving',
      this.options.fineAmounts.recklessDriving,
      details
    );
  }

  /**
   * Move police patrol vehicles.
   */
  updatePatrols(deltaTime) {
    for (const patrol of this.patrols) {
      if (!patrol.active) {
        continue;
      }

      patrol.model.position.z +=
        patrol.speed *
        patrol.direction *
        deltaTime;

      const lowerBound =
        this.options.roadCenterZ -
        this.options.roadLength * 0.45;

      const upperBound =
        this.options.roadCenterZ +
        this.options.roadLength * 0.45;

      if (
        patrol.model.position.z < lowerBound ||
        patrol.model.position.z > upperBound
      ) {
        patrol.direction *= -1;

        patrol.model.rotation.y =
          patrol.direction === -1 ? Math.PI : 0;
      }

      patrol.beaconTime += deltaTime;

      const lightBar = patrol.model.userData.lightBar;

      if (lightBar) {
        lightBar.visible =
          Math.floor(patrol.beaconTime * 4) % 2 === 0;
      }
    }
  }

  /**
   * Update the police system.
   *
   * Pass speedKmh if available. If omitted, speed
   * is estimated from the player's velocity in m/s.
   */
  update(deltaTime, state = {}) {
    if (this.disposed) {
      return;
    }

    const dt = Math.max(
      0,
      Math.min(Number(deltaTime) || 0, 0.1)
    );

    this.detectionCooldown = Math.max(
      0,
      this.detectionCooldown - dt
    );

    this.checkpointCooldown = Math.max(
      0,
      this.checkpointCooldown - dt
    );

    this.updatePatrols(dt);

    const player = state.playerVehicle ||
      this.options.playerVehicle;

    if (!player || !player.position) {
      return;
    }

    let speedKmh = state.speedKmh;

    if (!Number.isFinite(speedKmh)) {
      const velocity = state.velocity ||
        player.userData.velocity;

      if (velocity && velocity.isVector3) {
        speedKmh = velocity.length() * 3.6;
      }
    }

    if (Number.isFinite(speedKmh)) {
      this.checkSpeeding(speedKmh, player.position);
    }

    const reached = this.checkCheckpoint(player.position);

    reached.forEach(checkpoint => {
      this.emit('checkpointInspectionRequired', {
        checkpointId: checkpoint.id
      });
    });
  }

  /**
   * Get police system statistics.
   */
  getStatistics() {
    return {
      patrols: this.patrols.length,
      checkpoints: this.checkpoints.length,
      totalViolations: this.totalViolations,
      totalFines: this.totalFines,
      currentSpeedLimit: this.currentSpeedLimit
    };
  }

  /**
   * Enable or disable a patrol.
   */
  setPatrolActive(id, active) {
    this.ensureAvailable();

    const patrol = this.patrols.find(
      item => item.id === id
    );

    if (!patrol) {
      return false;
    }

    patrol.active = Boolean(active);

    patrol.model.visible = patrol.active;

    this.emit('patrolStatusChanged', {
      id,
      active: patrol.active
    });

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
          `PoliceSystem event error: ${eventName}`,
          error
        );
      }
    });
  }

  /**
   * Dispose of an object and its owned resources.
   */
  disposeObject(object) {
    object.traverse(child => {
      if (child.geometry) {
        child.geometry.dispose();
      }

      if (child.userData.ownedTexture) {
        child.userData.ownedTexture.dispose();
      }

      if (child.userData.ownedMaterial) {
        child.userData.ownedMaterial.dispose();
      }
    });
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error('PoliceSystem has been disposed.');
    }
  }

  /**
   * Release all police resources.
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

    this.patrols.length = 0;
    this.checkpoints.length = 0;
    this.speedZones.length = 0;
    this.listeners.clear();

    this.disposed = true;
  }
}

export default PoliceSystem;
