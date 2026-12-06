
/**
 * Kenya Bus Simulator
 * Pedestrian System
 *
 * Creates animated pedestrians for Kenyan towns:
 * - Walking pedestrians
 * - Waiting pedestrians
 * - Pedestrian groups
 * - Roadside pedestrians
 * - Pedestrian crossing movement
 * - Basic walking animation
 *
 * Original stylized 3D characters.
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
      maxPedestrians: 60,
      spawnRadius: 100,
      walkSpeed: 1.2,
      ...options
    };

    this.group = new THREE.Group();
    this.group.name = 'KenyanPedestrians';

    this.scene.add(this.group);

    this.pedestrians = new Map();
    this.nextId = 1;
    this.disposed = false;

    this.materials = this.createMaterials();
  }

  createMaterials() {
    const make = color =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.9
      });

    return {
      skin: [
        make('#7B482D'),
        make('#925B3D'),
        make('#603A29'),
        make('#A76D4B'),
        make('#70432F')
      ],

      shirts: [
        make('#D32F2F'),
        make('#1976D2'),
        make('#2E8B57'),
        make('#F4C430'),
        make('#673AB7'),
        make('#E87522'),
        make('#ECECEC'),
        make('#222222')
      ],

      trousers: [
        make('#26354A'),
        make('#424242'),
        make('#394B36'),
        make('#202020'),
        make('#755B42')
      ],

      shoes: make('#202020'),
      hair: make('#171311'),
      white: make('#F5F5F5'),
      bag: make('#5C3827')
    };
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error(
        'PedestrianSystem has been disposed.'
      );
    }
  }

  randomItem(array) {
    return array[
      Math.floor(Math.random() * array.length)
    ];
  }

  box(parent, width, height, depth, material, position) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material
    );

    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    parent.add(mesh);

    return mesh;
  }

  /**
   * Create one stylized pedestrian.
   */
  createCharacter(config = {}) {
    const character = new THREE.Group();

    character.name = 'PedestrianCharacter';

    const skin = config.skin ||
      this.randomItem(this.materials.skin);

    const shirt = config.shirt ||
      this.randomItem(this.materials.shirts);

    const trousers = config.trousers ||
      this.randomItem(this.materials.trousers);

    // Body group allows walking movement.
    const body = new THREE.Group();

    // Torso.
    this.box(
      body,
      0.48,
      0.75,
      0.27,
      shirt,
      [0, 1.45, 0]
    );

    // Head.
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10),
      skin
    );

    head.position.set(0, 2.05, 0);
    head.castShadow = true;

    body.add(head);

    // Hair.
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.225,
        12,
        8,
        0,
        Math.PI * 2,
        0,
        Math.PI / 2
      ),
      this.materials.hair
    );

    hair.position.set(0, 2.12, 0);
    body.add(hair);

    // Arms.
    const leftArm = new THREE.Group();
    const rightArm = new THREE.Group();

    const armGeometry = new THREE.CapsuleGeometry(
      0.075,
      0.52,
      4,
      8
    );

    const leftArmMesh = new THREE.Mesh(
      armGeometry,
      skin
    );

    leftArmMesh.position.y = -0.28;
    leftArm.add(leftArmMesh);

    const rightArmMesh = new THREE.Mesh(
      armGeometry,
      skin
    );

    rightArmMesh.position.y = -0.28;
    rightArm.add(rightArmMesh);

    leftArm.position.set(-0.3, 1.72, 0);
    rightArm.position.set(0.3, 1.72, 0);

    body.add(leftArm);
    body.add(rightArm);

    // Legs.
    const leftLeg = new THREE.Group();
    const rightLeg = new THREE.Group();

    const legGeometry = new THREE.CapsuleGeometry(
      0.09,
      0.58,
      4,
      8
    );

    const leftLegMesh = new THREE.Mesh(
      legGeometry,
      trousers
    );

    leftLegMesh.position.y = -0.34;
    leftLeg.add(leftLegMesh);

    const rightLegMesh = new THREE.Mesh(
      legGeometry,
      trousers
    );

    rightLegMesh.position.y = -0.34;
    rightLeg.add(rightLegMesh);

    leftLeg.position.set(-0.14, 1.08, 0);
    rightLeg.position.set(0.14, 1.08, 0);

    body.add(leftLeg);
    body.add(rightLeg);

    // Shoes.
    this.box(
      leftLeg,
      0.2,
      0.12,
      0.34,
      this.materials.shoes,
      [0, -0.66, -0.08]
    );

    this.box(
      rightLeg,
      0.2,
      0.12,
      0.34,
      this.materials.shoes,
      [0, -0.66, -0.08]
    );

    // Optional shoulder bag.
    if (config.hasBag) {
      this.box(
        body,
        0.32,
        0.4,
        0.16,
        this.materials.bag,
        [-0.36, 1.2, 0.08]
      );
    }

    character.add(body);

    character.userData.animationParts = {
      body,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg
    };

    return character;
  }

  /**
   * Spawn a pedestrian.
   */
  spawnPedestrian(config = {}) {
    this.ensureAvailable();

    if (
      this.pedestrians.size >=
      this.options.maxPedestrians
    ) {
      return null;
    }

    const id = config.id ||
      `pedestrian-${this.nextId++}`;

    if (this.pedestrians.has(id)) {
      throw new Error(
        `Pedestrian already exists: ${id}`
      );
    }

    const model = this.createCharacter(config);

    const position = config.position?.isVector3
      ? config.position.clone()
      : new THREE.Vector3(
          Number(config.position?.x) || 0,
          Number(config.position?.y) || 0,
          Number(config.position?.z) || 0
        );

    model.position.copy(position);

    this.group.add(model);

    const pedestrian = {
      id,
      model,
      position,
      destination: config.destination
        ? new THREE.Vector3(
            config.destination.x || 0,
            config.destination.y || 0,
            config.destination.z || 0
          )
        : null,
      speed: config.speed || this.options.walkSpeed,
      state: config.state || 'walking',
      direction: config.direction || 1,
      animationTime: Math.random() * 10,
      crossing: Boolean(config.crossing),
      hasBag: Boolean(config.hasBag)
    };

    this.pedestrians.set(id, pedestrian);

    return pedestrian;
  }

  /**
   * Spawn a group of pedestrians.
   */
  spawnGroup(position, count = 5, options = {}) {
    this.ensureAvailable();

    const origin = position?.isVector3
      ? position.clone()
      : new THREE.Vector3(
          position?.x || 0,
          position?.y || 0,
          position?.z || 0
        );

    const created = [];

    const amount = Math.max(
      0,
      Math.floor(count)
    );

    for (let i = 0; i < amount; i++) {
      if (
        this.pedestrians.size >=
        this.options.maxPedestrians
      ) {
        break;
      }

      const positionOffset = new THREE.Vector3(
        (Math.random() - 0.5) * 7,
        0,
        (Math.random() - 0.5) * 7
      );

      const pedestrian = this.spawnPedestrian({
        ...options,
        position: origin.clone().add(positionOffset)
      });

      if (pedestrian) {
        created.push(pedestrian);
      }
    }

    return created;
  }

  /**
   * Create pedestrians waiting at a bus stage.
   */
  spawnAtBusStage(position, count = 6) {
    const pedestrians = this.spawnGroup(
      position,
      count,
      {
        state: 'waiting',
        hasBag: true
      }
    );

    pedestrians.forEach((pedestrian, index) => {
      pedestrian.model.rotation.y =
        index % 2 === 0 ? 0 : Math.PI;
    });

    return pedestrians;
  }

  /**
   * Give a pedestrian a destination.
   */
  setDestination(id, destination) {
    this.ensureAvailable();

    const pedestrian = this.pedestrians.get(id);

    if (!pedestrian) {
      return false;
    }

    pedestrian.destination =
      destination?.isVector3
        ? destination.clone()
        : new THREE.Vector3(
            destination.x || 0,
            destination.y || 0,
            destination.z || 0
          );

    pedestrian.state = 'walking';

    return true;
  }

  /**
   * Update walking movement and animation.
   */
  update(deltaTime) {
    if (this.disposed) {
      return;
    }

    const dt = Math.min(
      Math.max(deltaTime || 0, 0),
      0.05
    );

    for (const pedestrian of this.pedestrians.values()) {
      pedestrian.animationTime += dt;

      const parts =
        pedestrian.model.userData.animationParts;

      if (pedestrian.state === 'walking') {
        this.updateWalking(pedestrian, parts, dt);
      } else {
        this.updateIdle(pedestrian, parts);
      }
    }
  }

  updateWalking(pedestrian, parts, dt) {
    const { model } = pedestrian;

    if (pedestrian.destination) {
      const difference = pedestrian.destination
        .clone()
        .sub(model.position);

      difference.y = 0;

      const distance = difference.length();

      if (distance < 0.35) {
        pedestrian.state = 'waiting';
        pedestrian.destination = null;
        return;
      }

      difference.normalize();

      model.position.addScaledVector(
        difference,
        pedestrian.speed * dt
      );

      model.rotation.y = Math.atan2(
        difference.x,
        difference.z
      );
    } else {
      model.position.z -=
        pedestrian.direction *
        pedestrian.speed *
        dt;
    }

    const swing = Math.sin(
      pedestrian.animationTime * 7
    ) * 0.55;

    parts.leftLeg.rotation.x = swing;
    parts.rightLeg.rotation.x = -swing;

    parts.leftArm.rotation.x = -swing * 0.65;
    parts.rightArm.rotation.x = swing * 0.65;

    parts.body.position.y =
      Math.abs(Math.sin(
        pedestrian.animationTime * 7
      )) * 0.035;
  }

  updateIdle(pedestrian, parts) {
    parts.leftLeg.rotation.x = 0;
    parts.rightLeg.rotation.x = 0;

    parts.leftArm.rotation.x = 0;
    parts.rightArm.rotation.x = 0;

    parts.body.position.y = 0;
  }

  /**
   * Change pedestrian state.
   */
  setState(id, state) {
    this.ensureAvailable();

    const pedestrian = this.pedestrians.get(id);

    if (!pedestrian) {
      return false;
    }

    pedestrian.state = state;

    return true;
  }

  /**
   * Find pedestrians near a position.
   */
  getNearbyPedestrians(position, radius = 10) {
    const point = position?.isVector3
      ? position
      : new THREE.Vector3(
          position.x || 0,
          position.y || 0,
          position.z || 0
        );

    return Array.from(this.pedestrians.values())
      .filter(pedestrian =>
        pedestrian.model.position.distanceTo(point) <= radius
      );
  }

  /**
   * Remove one pedestrian.
   */
  removePedestrian(id) {
    this.ensureAvailable();

    const pedestrian = this.pedestrians.get(id);

    if (!pedestrian) {
      return false;
    }

    this.group.remove(pedestrian.model);

    pedestrian.model.traverse(child => {
      if (child.geometry) {
        child.geometry.dispose();
      }
    });

    this.pedestrians.delete(id);

    return true;
  }

  /**
   * Remove every pedestrian.
   */
  clearPedestrians() {
    this.ensureAvailable();

    for (const id of [...this.pedestrians.keys()]) {
      this.removePedestrian(id);
    }
  }

  getPedestrianCount() {
    return this.pedestrians.size;
  }

  getPedestrians() {
    return Array.from(this.pedestrians.values()).map(
      pedestrian => ({
        id: pedestrian.id,
        state: pedestrian.state,
        position: pedestrian.model.position.clone()
      })
    );
  }

  /**
   * Release resources.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    for (const pedestrian of this.pedestrians.values()) {
      pedestrian.model.traverse(child => {
        if (child.geometry) {
          child.geometry.dispose();
        }
      });
    }

    this.scene.remove(this.group);

    Object.values(this.materials).forEach(value => {
      if (Array.isArray(value)) {
        value.forEach(material => material.dispose());
      } else {
        value.dispose();
      }
    });

    this.pedestrians.clear();

    this.disposed = true;
  }
}

export default PedestrianSystem;
