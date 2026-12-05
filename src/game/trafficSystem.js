
/**
 * Kenya Bus Simulator
 * Traffic System
 *
 * Creates ambient Kenyan road traffic with vehicles,
 * lane movement, following behaviour and collisions.
 */

import * as THREE from 'three';

export class TrafficSystem {
  constructor(scene, options = {}) {
    if (!scene || !scene.isScene) {
      throw new Error('TrafficSystem requires a THREE.Scene.');
    }

    this.scene = scene;

    this.options = {
      maxVehicles: 28,
      roadWidth: 14,
      roadLength: 1200,
      roadCenterZ: -400,
      laneWidth: 3.5,
      spawnInterval: 2.5,
      trafficDensity: 0.75,
      playerVehicle: null,
      ...options
    };

    this.trafficGroup = new THREE.Group();
    this.trafficGroup.name = 'KenyanTraffic';

    this.scene.add(this.trafficGroup);

    this.vehicles = [];
    this.trafficLights = [];
    this.listeners = new Map();

    this.spawnTimer = 0;
    this.nextVehicleId = 1;
    this.disposed = false;

    this.clockTime = 0;

    this.materials = this.createMaterials();

    this.vehicleTypes = [
      {
        type: 'matatu',
        weight: 0.30,
        speed: 13,
        length: 5.5,
        width: 2.1,
        height: 2.5
      },
      {
        type: 'car',
        weight: 0.30,
        speed: 17,
        length: 4.2,
        width: 1.8,
        height: 1.5
      },
      {
        type: 'bus',
        weight: 0.12,
        speed: 12,
        length: 11,
        width: 2.5,
        height: 3.5
      },
      {
        type: 'truck',
        weight: 0.10,
        speed: 11,
        length: 9,
        width: 2.5,
        height: 3.5
      },
      {
        type: 'boda',
        weight: 0.18,
        speed: 19,
        length: 2,
        width: 0.9,
        height: 1.6
      }
    ];

    this.createTrafficLights();
  }

  /**
   * Shared traffic materials.
   */
  createMaterials() {
    return {
      body: [
        '#D52B2B',
        '#FFFFFF',
        '#222222',
        '#2365B5',
        '#E6C229',
        '#13A56D',
        '#7B2CFF',
        '#FF781F',
        '#C8C8C8'
      ].map(color =>
        new THREE.MeshStandardMaterial({
          color,
          roughness: 0.65,
          metalness: 0.12
        })
      ),

      glass: new THREE.MeshStandardMaterial({
        color: '#9DC7D8',
        roughness: 0.2,
        metalness: 0.25,
        transparent: true,
        opacity: 0.7
      }),

      tyre: new THREE.MeshStandardMaterial({
        color: '#171717',
        roughness: 0.95
      }),

      rim: new THREE.MeshStandardMaterial({
        color: '#BFC4CA',
        metalness: 0.8,
        roughness: 0.3
      }),

      light: new THREE.MeshStandardMaterial({
        color: '#FFF1C4',
        emissive: '#FFF1C4',
        emissiveIntensity: 1.5
      }),

      redLight: new THREE.MeshStandardMaterial({
        color: '#FF1717',
        emissive: '#FF0000',
        emissiveIntensity: 1.2
      }),

      black: new THREE.MeshStandardMaterial({
        color: '#171717',
        roughness: 0.8
      })
    };
  }

  /**
   * Create simple roadside traffic lights.
   */
  createTrafficLights() {
    const positions = [
      { x: -9, z: -120 },
      { x: 9, z: -650 }
    ];

    positions.forEach(position => {
      const group = new THREE.Group();

      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 5, 8),
        this.materials.black
      );

      pole.position.y = 2.5;
      group.add(pole);

      const housing = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 1.6, 0.45),
        this.materials.black
      );

      housing.position.set(0, 4.5, 0);
      group.add(housing);

      const lamps = [];

      ['red', 'yellow', 'green'].forEach(
        (color, index) => {
          const material = new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.5
          });

          const lamp = new THREE.Mesh(
            new THREE.SphereGeometry(0.18, 12, 8),
            material
          );

          lamp.position.set(
            0,
            5.05 - index * 0.5,
            0.24
          );

          group.add(lamp);
          lamps.push(lamp);
        }
      );

      group.position.set(
        position.x,
        0,
        position.z
      );

      this.trafficGroup.add(group);

      this.trafficLights.push({
        group,
        lamps,
        state: 'red',
        timer: 0,
        duration: 12
      });
    });
  }

  /**
   * Choose a vehicle type using weighted probability.
   */
  chooseVehicleType() {
    const totalWeight = this.vehicleTypes.reduce(
      (sum, item) => sum + item.weight,
      0
    );

    let random = Math.random() * totalWeight;

    for (const item of this.vehicleTypes) {
      random -= item.weight;

      if (random <= 0) {
        return item;
      }
    }

    return this.vehicleTypes[1];
  }

  /**
   * Build a wheel.
   */
  createWheel(parent, x, z, radius = 0.38) {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(
        radius,
        radius,
        0.18,
        14
      ),
      this.materials.tyre
    );

    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, radius, z);

    parent.add(wheel);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(
        radius * 0.55,
        radius * 0.55,
        0.19,
        12
      ),
      this.materials.rim
    );

    rim.rotation.z = Math.PI / 2;
    rim.position.copy(wheel.position);

    parent.add(rim);

    return wheel;
  }

  /**
   * Create a traffic vehicle model.
   */
  createVehicleModel(typeData) {
    const vehicle = new THREE.Group();

    const colorMaterial = this.materials.body[
      Math.floor(
        Math.random() * this.materials.body.length
      )
    ];

    const {
      type,
      length,
      width,
      height
    } = typeData;

    if (type === 'boda') {
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 0.6, 1.4),
        this.materials.black
      );

      frame.position.y = 0.8;
      vehicle.add(frame);

      const seat = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.18, 0.5),
        this.materials.black
      );

      seat.position.set(0, 1.15, 0.2);
      vehicle.add(seat);

      const frontWheel = this.createWheel(
        vehicle,
        0,
        -0.65,
        0.3
      );

      const rearWheel = this.createWheel(
        vehicle,
        0,
        0.65,
        0.3
      );

      frontWheel.position.y = 0.3;
      rearWheel.position.y = 0.3;

      const rider = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 12, 10),
        colorMaterial
      );

      rider.position.set(0, 1.55, 0);
      vehicle.add(rider);

      return vehicle;
    }

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(
        width,
        height * 0.55,
        length
      ),
      colorMaterial
    );

    body.position.y = height * 0.35;
    body.castShadow = true;
    body.receiveShadow = true;

    vehicle.add(body);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(
        width * 0.9,
        height * 0.38,
        length * 0.45
      ),
      this.materials.glass
    );

    cabin.position.set(
      0,
      height * 0.78,
      -length * 0.08
    );

    vehicle.add(cabin);

    if (type === 'matatu') {
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(
          width * 0.95,
          0.12,
          length * 0.95
        ),
        this.materials.black
      );

      roof.position.y = height * 0.66;
      vehicle.add(roof);

      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(
          width * 1.01,
          0.18,
          length * 0.58
        ),
        colorMaterial
      );

      stripe.position.set(
        0,
        height * 0.48,
        0
      );

      vehicle.add(stripe);
    }

    if (type === 'truck') {
      const cargo = new THREE.Mesh(
        new THREE.BoxGeometry(
          width * 0.92,
          height * 0.55,
          length * 0.48
        ),
        this.materials.black
      );

      cargo.position.set(
        0,
        height * 0.88,
        length * 0.25
      );

      vehicle.add(cargo);
    }

    const wheelPositions = [
      [-width * 0.52, -length * 0.33],
      [width * 0.52, -length * 0.33],
      [-width * 0.52, length * 0.33],
      [width * 0.52, length * 0.33]
    ];

    wheelPositions.forEach(([x, z]) => {
      this.createWheel(
        vehicle,
        x,
        z,
        type === 'bus' || type === 'truck'
          ? 0.48
          : 0.35
      );
    });

    // Front headlights.
    [-1, 1].forEach(side => {
      const headlight = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.16, 0.08),
        this.materials.light
      );

      headlight.position.set(
        side * width * 0.34,
        height * 0.35,
        -length * 0.505
      );

      vehicle.add(headlight);

      const rearLight = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.16, 0.08),
        this.materials.redLight
      );

      rearLight.position.set(
        side * width * 0.34,
        height * 0.35,
        length * 0.505
      );

      vehicle.add(rearLight);
    });

    return vehicle;
  }

  /**
   * Check whether a lane position is free.
   */
  isLaneClear(lane, z, spacing = 14) {
    return !this.vehicles.some(vehicle => {
      if (vehicle.lane !== lane) {
        return false;
      }

      return Math.abs(vehicle.model.position.z - z) < spacing;
    });
  }

  /**
   * Spawn traffic on a road lane.
   */
  spawnVehicle(type = null, options = {}) {
    this.ensureAvailable();

    if (this.vehicles.length >= this.options.maxVehicles) {
      return null;
    }

    const typeData = type
      ? this.vehicleTypes.find(item => item.type === type)
      : this.chooseVehicleType();

    if (!typeData) {
      return null;
    }

    const direction = options.direction === -1 ? -1 : 1;

    const lanes = direction === 1
      ? [-1, -2]
      : [1, 2];

    const lane = options.lane ?? lanes[
      Math.floor(Math.random() * lanes.length)
    ];

    const x = lane * this.options.laneWidth;

    const z = options.z ?? (
      this.options.roadCenterZ +
      (Math.random() - 0.5) * 850
    );

    if (!this.isLaneClear(lane, z)) {
      return null;
    }

    const model = this.createVehicleModel(typeData);

    model.position.set(
      x,
      0,
      z
    );

    if (direction === -1) {
      model.rotation.y = Math.PI;
    }

    this.trafficGroup.add(model);

    const record = {
      id: this.nextVehicleId++,
      type: typeData.type,
      model,
      lane,
      direction,
      speed: typeData.speed * (
        0.8 + Math.random() * 0.4
      ),
      baseSpeed: typeData.speed,
      length: typeData.length,
      width: typeData.width,
      height: typeData.height,
      braking: false,
      stopped: false,
      hornCooldown: 0
    };

    this.vehicles.push(record);

    this.emit('vehicleSpawned', {
      id: record.id,
      type: record.type
    });

    return record;
  }

  /**
   * Spawn an initial collection of vehicles.
   */
  populateTraffic(count = 15) {
    this.ensureAvailable();

    const amount = Math.max(
      0,
      Math.min(count, this.options.maxVehicles)
    );

    let spawned = 0;

    for (let i = 0; i < amount; i++) {
      const direction = i % 2 === 0 ? 1 : -1;

      const z =
        this.options.roadCenterZ +
        (i - amount / 2) * 38;

      if (this.spawnVehicle(null, {
        direction,
        z
      })) {
        spawned++;
      }
    }

    return spawned;
  }

  /**
   * Find a vehicle ahead in the same lane.
   */
  getVehicleAhead(vehicle) {
    let nearest = null;
    let nearestDistance = Infinity;

    for (const other of this.vehicles) {
      if (
        other === vehicle ||
        other.lane !== vehicle.lane ||
        other.direction !== vehicle.direction
      ) {
        continue;
      }

      const distance =
        (other.model.position.z -
          vehicle.model.position.z) *
        vehicle.direction;

      if (
        distance > 0 &&
        distance < nearestDistance
      ) {
        nearest = other;
        nearestDistance = distance;
      }
    }

    return nearest
      ? {
          vehicle: nearest,
          distance: nearestDistance
        }
      : null;
  }

  /**
   * Follow traffic safely.
   */
  updateFollowing(vehicle, deltaTime) {
    const ahead = this.getVehicleAhead(vehicle);

    if (!ahead) {
      vehicle.speed = THREE.MathUtils.damp(
        vehicle.speed,
        vehicle.baseSpeed,
        0.5,
        deltaTime
      );

      vehicle.braking = false;
      return;
    }

    const safeDistance =
      (vehicle.length + ahead.vehicle.length) * 0.5 + 5;

    if (ahead.distance < safeDistance) {
      vehicle.speed = Math.max(
        0,
        ahead.vehicle.speed * 0.75
      );

      vehicle.braking = true;
    } else {
      vehicle.speed = THREE.MathUtils.damp(
        vehicle.speed,
        vehicle.baseSpeed,
        0.6,
        deltaTime
      );

      vehicle.braking = false;
    }
  }

  /**
   * Update vehicle positions.
   */
  updateVehicles(deltaTime) {
    for (const vehicle of this.vehicles) {
      this.updateFollowing(vehicle, deltaTime);

      if (vehicle.stopped) {
        vehicle.speed = 0;
      }

      vehicle.model.position.z +=
        vehicle.speed *
        vehicle.direction *
        deltaTime;

      vehicle.hornCooldown = Math.max(
        0,
        vehicle.hornCooldown - deltaTime
      );

      // Remove traffic that leaves the road area.
      const distanceFromRoad =
        Math.abs(
          vehicle.model.position.z -
          this.options.roadCenterZ
        );

      if (distanceFromRoad > this.options.roadLength * 0.6) {
        this.removeVehicle(vehicle.id);
      }
    }
  }

  /**
   * Update traffic lights.
   */
  updateTrafficLights(deltaTime) {
    for (const light of this.trafficLights) {
      light.timer += deltaTime;

      if (light.timer >= light.duration) {
        light.timer = 0;

        if (light.state === 'red') {
          light.state = 'green';
        } else if (light.state === 'green') {
          light.state = 'yellow';
        } else {
          light.state = 'red';
        }

        this.updateTrafficLightAppearance(light);

        this.emit('trafficLightChanged', {
          state: light.state
        });
      }
    }
  }

  /**
   * Update lamp brightness.
   */
  updateTrafficLightAppearance(light) {
    const states = ['red', 'yellow', 'green'];

    light.lamps.forEach((lamp, index) => {
      const active = states[index] === light.state;

      lamp.material.emissiveIntensity = active
        ? 2
        : 0.08;
    });
  }

  /**
   * Check proximity to a player vehicle.
   */
  checkPlayerCollisions(playerVehicle = this.options.playerVehicle) {
    if (!playerVehicle || !playerVehicle.position) {
      return [];
    }

    const collisions = [];

    const playerPosition = playerVehicle.position;

    for (const vehicle of this.vehicles) {
      const distance = Math.hypot(
        playerPosition.x - vehicle.model.position.x,
        playerPosition.z - vehicle.model.position.z
      );

      const collisionDistance =
        (vehicle.width + 2.2) * 0.5;

      const lengthDistance =
        (vehicle.length + 4.5) * 0.5;

      const sameRoadArea =
        Math.abs(
          playerPosition.z - vehicle.model.position.z
        ) < lengthDistance;

      if (
        Math.abs(
          playerPosition.x - vehicle.model.position.x
        ) < collisionDistance &&
        sameRoadArea
      ) {
        collisions.push({
          trafficVehicleId: vehicle.id,
          type: vehicle.type,
          distance
        });
      }
    }

    if (collisions.length > 0) {
      this.emit('trafficCollision', collisions);
    }

    return collisions;
  }

  /**
   * Remove a traffic vehicle.
   */
  removeVehicle(id) {
    const index = this.vehicles.findIndex(
      vehicle => vehicle.id === id
    );

    if (index === -1) {
      return false;
    }

    const [vehicle] = this.vehicles.splice(index, 1);

    this.trafficGroup.remove(vehicle.model);

    this.disposeObject(vehicle.model);

    this.emit('vehicleRemoved', {
      id,
      type: vehicle.type
    });

    return true;
  }

  /**
   * Update traffic simulation.
   */
  update(deltaTime) {
    if (this.disposed) {
      return;
    }

    const dt = Math.max(
      0,
      Math.min(deltaTime, 0.1)
    );

    this.clockTime += dt;
    this.spawnTimer += dt;

    this.updateVehicles(dt);
    this.updateTrafficLights(dt);

    if (
      this.spawnTimer >= this.options.spawnInterval &&
      this.vehicles.length < this.options.maxVehicles
    ) {
      this.spawnTimer = 0;

      if (Math.random() < this.options.trafficDensity) {
        this.spawnVehicle();
      }
    }

    this.checkPlayerCollisions();
  }

  /**
   * Get traffic statistics.
   */
  getStatistics() {
    const counts = {};

    this.vehicles.forEach(vehicle => {
      counts[vehicle.type] =
        (counts[vehicle.type] || 0) + 1;
    });

    return {
      totalVehicles: this.vehicles.length,
      maxVehicles: this.options.maxVehicles,
      vehicleCounts: counts,
      trafficDensity: this.options.trafficDensity
    };
  }

  /**
   * Change traffic density.
   */
  setTrafficDensity(value) {
    this.ensureAvailable();

    const density = Number(value);

    if (!Number.isFinite(density)) {
      return false;
    }

    this.options.trafficDensity = THREE.MathUtils.clamp(
      density,
      0,
      1
    );

    this.emit('trafficDensityChanged', {
      density: this.options.trafficDensity
    });

    return true;
  }

  /**
   * Clear all traffic vehicles.
   */
  clearTraffic() {
    [...this.vehicles].forEach(vehicle => {
      this.removeVehicle(vehicle.id);
    });
  }

  /**
   * Dispose an individual model.
   */
  disposeObject(object) {
    object.traverse(child => {
      if (child.geometry) {
        child.geometry.dispose();
      }
    });
  }

  /**
   * Register an event listener.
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
          `TrafficSystem event error: ${eventName}`,
          error
        );
      }
    });
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error('TrafficSystem has been disposed.');
    }
  }

  /**
   * Release traffic resources.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.clearTraffic();

    this.trafficGroup.traverse(object => {
      if (object.geometry) {
        object.geometry.dispose();
      }
    });

    this.scene.remove(this.trafficGroup);

    Object.values(this.materials).forEach(value => {
      if (Array.isArray(value)) {
        value.forEach(material => material.dispose());
      } else {
        value.dispose();
      }
    });

    this.listeners.clear();
    this.trafficLights.length = 0;

    this.disposed = true;
  }
}

export default TrafficSystem;
