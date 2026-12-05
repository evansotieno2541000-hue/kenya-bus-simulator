
/**
 * Kenya Bus Simulator
 * Pedestrian System
 *
 * Creates pedestrians who:
 * - Walk along pavements
 * - Wait beside bus stages
 * - Cross roads
 * - Move between destinations
 * - Animate their arms and legs
 *
 * Uses original low-poly 3D character models.
 */

import * as THREE from 'three';

export class PedestrianSystem {
  constructor(scene, options = {}) {
    if (!scene || !scene.isScene) {
      throw new Error(
        'PedestrianSystem requires a THREE.Scene.'
      );
    }

    this.scene = scene;

    this.options = {
      roadWidth: 14,
      sidewalkOffset: 11,
      pedestrianCount: 18,
      walkingSpeed: 1.2,
      crossingSpeed: 1.5,
      spawnRadius: 300,
      ...options
    };

    this.group = new THREE.Group();
    this.group.name = 'KenyanPedestrians';

    this.scene.add(this.group);

    this.pedestrians = [];
    this.listeners = new Map();

    this.nextId = 1;
    this.disposed = false;

    this.materials = this.createMaterials();
    this.geometries = this.createGeometries();

    this.createStarterPedestrians();
  }

  /**
   * Shared pedestrian materials.
   */
  createMaterials() {
    return {
      skin: [
        new THREE.MeshStandardMaterial({ color: '#8D5738' }),
        new THREE.MeshStandardMaterial({ color: '#A96E48' }),
        new THREE.MeshStandardMaterial({ color: '#603B2B' }),
        new THREE.MeshStandardMaterial({ color: '#C18A63' })
      ],

      shirts: [
        new THREE.MeshStandardMaterial({ color: '#D92D45' }),
        new THREE.MeshStandardMaterial({ color: '#2457A6' }),
        new THREE.MeshStandardMaterial({ color: '#E4B52B' }),
        new THREE.MeshStandardMaterial({ color: '#16834D' }),
        new THREE.MeshStandardMaterial({ color: '#F0F0F0' }),
        new THREE.MeshStandardMaterial({ color: '#713D9B' }),
        new THREE.MeshStandardMaterial({ color: '#292929' })
      ],

      trousers: [
        new THREE.MeshStandardMaterial({ color: '#252B36' }),
        new THREE.MeshStandardMaterial({ color: '#394A63' }),
        new THREE.MeshStandardMaterial({ color: '#684D38' }),
        new THREE.MeshStandardMaterial({ color: '#222222' })
      ],

      shoes: new THREE.MeshStandardMaterial({
        color: '#171717',
        roughness: 0.9
      }),

      hair: new THREE.MeshStandardMaterial({
        color: '#171311',
        roughness: 0.95
      }),

      bag: new THREE.MeshStandardMaterial({
        color: '#65452E',
        roughness: 0.9
      }),

      white: new THREE.MeshStandardMaterial({
        color: '#FFFFFF'
      })
    };
  }

  /**
   * Shared body geometry.
   */
  createGeometries() {
    return {
      head: new THREE.SphereGeometry(0.16, 12, 10),
      body: new THREE.BoxGeometry(0.38, 0.52, 0.22),
      leg: new THREE.BoxGeometry(0.13, 0.43, 0.14),
      arm: new THREE.BoxGeometry(0.11, 0.39, 0.12),
      shoe: new THREE.BoxGeometry(0.14, 0.09, 0.25),
      hair: new THREE.SphereGeometry(0.165, 12, 8),
      eye: new THREE.SphereGeometry(0.025, 8, 8),
      backpack: new THREE.BoxGeometry(0.3, 0.35, 0.13)
    };
  }

  randomItem(items) {
    return items[
      Math.floor(Math.random() * items.length)
    ];
  }

  /**
   * Create one pedestrian model.
   */
  createPedestrianModel(config = {}) {
    const person = new THREE.Group();
    person.name = 'Pedestrian';

    const skin = config.skin || this.randomItem(
      this.materials.skin
    );

    const shirt = config.shirt || this.randomItem(
      this.materials.shirts
    );

    const trousers = config.trousers || this.randomItem(
      this.materials.trousers
    );

    const head = new THREE.Mesh(
      this.geometries.head,
      skin
    );

    head.position.y = 1.47;
    person.add(head);

    const hair = new THREE.Mesh(
      this.geometries.hair,
      this.materials.hair
    );

    hair.scale.set(1, 0.55, 1);
    hair.position.set(0, 1.55, 0);
    person.add(hair);

    const body = new THREE.Mesh(
      this.geometries.body,
      shirt
    );

    body.position.y = 1.05;
    person.add(body);

    const leftLeg = new THREE.Group();
    const rightLeg = new THREE.Group();

    leftLeg.position.set(-0.105, 0.81, 0);
    rightLeg.position.set(0.105, 0.81, 0);

    const leftLegMesh = new THREE.Mesh(
      this.geometries.leg,
      trousers
    );

    const rightLegMesh = new THREE.Mesh(
      this.geometries.leg,
      trousers
    );

    leftLegMesh.position.y = -0.21;
    rightLegMesh.position.y = -0.21;

    leftLeg.add(leftLegMesh);
    rightLeg.add(rightLegMesh);

    person.add(leftLeg, rightLeg);

    const leftArm = new THREE.Group();
    const rightArm = new THREE.Group();

    leftArm.position.set(-0.25, 1.26, 0);
    rightArm.position.set(0.25, 1.26, 0);

    const leftArmMesh = new THREE.Mesh(
      this.geometries.arm,
      skin
    );

    const rightArmMesh = new THREE.Mesh(
      this.geometries.arm,
      skin
    );

    leftArmMesh.position.y = -0.18;
    rightArmMesh.position.y = -0.18;

    leftArm.add(leftArmMesh);
    rightArm.add(rightArmMesh);

    person.add(leftArm, rightArm);

    const leftShoe = new THREE.Mesh(
      this.geometries.shoe,
      this.materials.shoes
    );

    const rightShoe = new THREE.Mesh(
      this.geometries.shoe,
      this.materials.shoes
    );

    leftShoe.position.set(-0.105, 0.04, -0.04);
    rightShoe.position.set(0.105, 0.04, -0.04);

    person.add(leftShoe, rightShoe);

    if (config.hasBackpack) {
      const backpack = new THREE.Mesh(
        this.geometries.backpack,
        this.materials.bag
      );

      backpack.position.set(0, 1.08, 0.16);
      person.add(backpack);
    }

    // Simple eyes on the front of the face.
    const leftEye = new THREE.Mesh(
      this.geometries.eye,
      this.materials.white
    );

    const rightEye = new THREE.Mesh(
      this.geometries.eye,
      this.materials.white
    );

    leftEye.position.set(-0.055, 1.48, -0.145);
    rightEye.position.set(0.055, 1.48, -0.145);

    person.add(leftEye, rightEye);

    person.userData.animationParts = {
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      body
    };

    return person;
  }

  /**
   * Add a pedestrian to the world.
   */
  addPedestrian(config = {}) {
    this.ensureAvailable();

    const position = config.position?.isVector3
      ? config.position.clone()
      : new THREE.Vector3(
          Number(config.position?.x) || 0,
          Number(config.position?.y) || 0,
          Number(config.position?.z) || 0
        );

    const model = this.createPedestrianModel(config);

    model.position.copy(position);

    this.group.add(model);

    const pedestrian = {
      id: this.nextId++,
      name: config.name || 'Pedestrian',
      model,
      position: model.position,
      state: config.state || 'walking',
      speed: Math.max(
        0,
        Number(config.speed) || this.options.walkingSpeed
      ),
      waypoints: (config.waypoints || []).map(point =>
        point?.isVector3
          ? point.clone()
          : new THREE.Vector3(
              Number(point[0]) || 0,
              Number(point[1]) || 0,
              Number(point[2]) || 0
            )
      ),
      waypointIndex: 0,
      animationTime: Math.random() * Math.PI * 2,
      crossing: config.crossing === true,
      waitingAtStop: config.waitingAtStop || null,
      walkPhase: Math.random() * Math.PI * 2,
      active: true
    };

    this.pedestrians.push(pedestrian);

    this.emit('pedestrianSpawned', {
      id: pedestrian.id,
      position: pedestrian.position.clone()
    });

    return pedestrian;
  }

  /**
   * Create pedestrians along both sides of the road.
   */
  createStarterPedestrians() {
    const count = Math.max(
      0,
      Math.floor(this.options.pedestrianCount)
    );

    const roadCenter = -400;
    const offset = this.options.sidewalkOffset;

    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;

      const z = roadCenter +
        (Math.random() - 0.5) *
        this.options.spawnRadius * 2;

      const start = new THREE.Vector3(
        side * offset,
        0,
        z
      );

      const direction = Math.random() > 0.5 ? 1 : -1;

      const end = new THREE.Vector3(
        side * offset,
        0,
        z + direction * (25 + Math.random() * 45)
      );

      this.addPedestrian({
        position: start,
        waypoints: [end],
        speed: 0.8 + Math.random() * 0.8,
        hasBackpack: Math.random() > 0.55
      });
    }
  }

  /**
   * Spawn a pedestrian near a bus stage.
   */
  spawnAtBusStop(position, count = 4, stopId = null) {
    this.ensureAvailable();

    const created = [];

    const amount = Math.max(
      0,
      Math.floor(count)
    );

    for (let i = 0; i < amount; i++) {
      const offsetX = (Math.random() - 0.5) * 4;
      const offsetZ = (Math.random() - 0.5) * 5;

      const start = position.clone
        ? position.clone()
        : new THREE.Vector3(
            Number(position.x) || 0,
            Number(position.y) || 0,
            Number(position.z) || 0
          );

      start.x += offsetX;
      start.z += offsetZ;

      const pedestrian = this.addPedestrian({
        position: start,
        state: 'waiting',
        waitingAtStop: stopId,
        hasBackpack: Math.random() > 0.5
      });

      created.push(pedestrian);
    }

    return created;
  }

  /**
   * Start a pedestrian walking toward a destination.
   */
  setWalkingRoute(id, waypoints, speed = null) {
    this.ensureAvailable();

    const pedestrian = this.getPedestrian(id);

    if (!pedestrian) {
      return false;
    }

    pedestrian.waypoints = waypoints.map(point =>
      point?.isVector3
        ? point.clone()
        : new THREE.Vector3(
            Number(point[0]) || 0,
            Number(point[1]) || 0,
            Number(point[2]) || 0
          )
    );

    pedestrian.waypointIndex = 0;
    pedestrian.state = 'walking';
    pedestrian.waitingAtStop = null;

    if (speed !== null) {
      pedestrian.speed = Math.max(0, speed);
    }

    this.emit('pedestrianWalking', {
      id,
      waypointCount: pedestrian.waypoints.length
    });

    return true;
  }

  /**
   * Send a pedestrian across the road.
   */
  startCrossing(id, destinationPosition, options = {}) {
    this.ensureAvailable();

    const pedestrian = this.getPedestrian(id);

    if (!pedestrian) {
      return false;
    }

    const destination = destinationPosition?.isVector3
      ? destinationPosition.clone()
      : new THREE.Vector3(
          Number(destinationPosition.x) || 0,
          Number(destinationPosition.y) || 0,
          Number(destinationPosition.z) || 0
        );

    pedestrian.waypoints = [destination];
    pedestrian.waypointIndex = 0;
    pedestrian.state = 'crossing';
    pedestrian.crossing = true;
    pedestrian.waitingAtStop = null;
    pedestrian.speed =
      options.speed || this.options.crossingSpeed;

    this.emit('pedestrianCrossing', {
      id,
      destination: destination.clone()
    });

    return true;
  }

  /**
   * Make a pedestrian wait.
   */
  makeWait(id, duration = 3) {
    this.ensureAvailable();

    const pedestrian = this.getPedestrian(id);

    if (!pedestrian) {
      return false;
    }

    pedestrian.state = 'waiting';
    pedestrian.waitTimer = Math.max(0, duration);
    pedestrian.waypoints = [];
    pedestrian.waypointIndex = 0;

    return true;
  }

  /**
   * Find a pedestrian.
   */
  getPedestrian(id) {
    return this.pedestrians.find(
      pedestrian => pedestrian.id === id
    ) || null;
  }

  /**
   * Move a pedestrian toward the next waypoint.
   */
  updateMovement(pedestrian, deltaTime) {
    if (
      !pedestrian.waypoints.length ||
      pedestrian.waypointIndex >= pedestrian.waypoints.length
    ) {
      pedestrian.state = 'waiting';
      pedestrian.crossing = false;

      this.emit('pedestrianRouteCompleted', {
        id: pedestrian.id
      });

      return;
    }

    const target =
      pedestrian.waypoints[pedestrian.waypointIndex];

    const direction = target.clone().sub(
      pedestrian.position
    );

    const distance = direction.length();

    if (distance < 0.35) {
      pedestrian.position.copy(target);

      pedestrian.waypointIndex++;

      if (
        pedestrian.waypointIndex >=
        pedestrian.waypoints.length
      ) {
        pedestrian.state = 'waiting';
        pedestrian.crossing = false;

        this.emit('pedestrianRouteCompleted', {
          id: pedestrian.id
        });
      }

      return;
    }

    direction.normalize();

    const movement = Math.min(
      pedestrian.speed * deltaTime,
      distance
    );

    pedestrian.position.addScaledVector(
      direction,
      movement
    );

    pedestrian.model.rotation.y = Math.atan2(
      -direction.x,
      -direction.z
    );

    pedestrian.walkPhase += deltaTime * 8;
  }

  /**
   * Animate arms and legs.
   */
  updateAnimation(pedestrian, deltaTime) {
    const parts = pedestrian.model.userData.animationParts;

    if (!parts) {
      return;
    }

    if (
      pedestrian.state === 'walking' ||
      pedestrian.state === 'crossing'
    ) {
      const swing = Math.sin(
        pedestrian.walkPhase
      ) * 0.55;

      parts.leftLeg.rotation.x = swing;
      parts.rightLeg.rotation.x = -swing;

      parts.leftArm.rotation.x = -swing * 0.7;
      parts.rightArm.rotation.x = swing * 0.7;

      parts.body.position.y =
        1.05 + Math.abs(swing) * 0.025;
    } else {
      parts.leftLeg.rotation.x = 0;
      parts.rightLeg.rotation.x = 0;
      parts.leftArm.rotation.x = 0;
      parts.rightArm.rotation.x = 0;

      parts.body.position.y = 1.05;
    }

    pedestrian.animationTime += deltaTime;
  }

  /**
   * Update all pedestrians.
   *
   * Call this from the main animation loop.
   */
  update(deltaTime = 0) {
    if (this.disposed) {
      return;
    }

    const dt = Math.min(
      Math.max(0, deltaTime),
      0.05
    );

    for (const pedestrian of this.pedestrians) {
      if (!pedestrian.active) {
        continue;
      }

      if (pedestrian.state === 'walking' ||
          pedestrian.state === 'crossing') {
        this.updateMovement(pedestrian, dt);
      }

      if (pedestrian.state === 'waiting' &&
          pedestrian.waitTimer > 0) {
        pedestrian.waitTimer -= dt;
      }

      this.updateAnimation(pedestrian, dt);
    }
  }

  /**
   * Find pedestrians close to a vehicle.
   */
  getPedestriansNear(position, radius = 5) {
    if (!position) {
      return [];
    }

    const point = position.isVector3
      ? position
      : new THREE.Vector3(
          Number(position.x) || 0,
          Number(position.y) || 0,
          Number(position.z) || 0
        );

    return this.pedestrians
      .filter(pedestrian => pedestrian.active)
      .map(pedestrian => ({
        pedestrian,
        distance: point.distanceTo(
          pedestrian.position
        )
      }))
      .filter(item => item.distance <= radius)
      .sort((a, b) => a.distance - b.distance);
  }

  /**
   * Check for possible vehicle-pedestrian collisions.
   *
   * This reports nearby pedestrians. The main game
   * must decide how to respond to a collision.
   */
  checkVehicleProximity(vehiclePosition, radius = 2.5) {
    const nearby = this.getPedestriansNear(
      vehiclePosition,
      radius
    );

    if (nearby.length > 0) {
      this.emit('pedestrianProximity', {
        count: nearby.length,
        pedestrians: nearby.map(item => ({
          id: item.pedestrian.id,
          distance: item.distance
        }))
      });
    }

    return nearby;
  }

  /**
   * Remove one pedestrian.
   */
  removePedestrian(id) {
    this.ensureAvailable();

    const index = this.pedestrians.findIndex(
      pedestrian => pedestrian.id === id
    );

    if (index === -1) {
      return false;
    }

    const [pedestrian] = this.pedestrians.splice(
      index,
      1
    );

    this.group.remove(pedestrian.model);

    this.emit('pedestrianRemoved', { id });

    return true;
  }

  /**
   * Remove all pedestrians.
   */
  clearPedestrians() {
    this.ensureAvailable();

    for (const pedestrian of this.pedestrians) {
      this.group.remove(pedestrian.model);
    }

    const removed = this.pedestrians.length;

    this.pedestrians = [];

    this.emit('pedestriansCleared', { removed });
  }

  /**
   * Public pedestrian information.
   */
  getPedestrians() {
    return this.pedestrians.map(pedestrian => ({
      id: pedestrian.id,
      name: pedestrian.name,
      state: pedestrian.state,
      position: pedestrian.position.clone(),
      crossing: pedestrian.crossing,
      waitingAtStop: pedestrian.waitingAtStop
    }));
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
          `PedestrianSystem event error: ${eventName}`,
          error
        );
      }
    });
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error(
        'PedestrianSystem has been disposed.'
      );
    }
  }

  /**
   * Dispose all shared resources.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.scene.remove(this.group);

    this.pedestrians = [];
    this.listeners.clear();

    Object.values(this.geometries).forEach(
      geometry => geometry.dispose()
    );

    Object.values(this.materials).forEach(value => {
      if (Array.isArray(value)) {
        value.forEach(material => material.dispose());
      } else {
        value.dispose();
      }
    });

    this.disposed = true;
  }
}

export default PedestrianSystem;
