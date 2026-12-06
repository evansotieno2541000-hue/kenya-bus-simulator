
/**
 * Kenya Bus Simulator
 * 3D Bus Stop Models
 *
 * Creates visible Kenyan-inspired bus stages:
 * - Bus stop shelters
 * - Metal roofs
 * - Benches
 * - Stage signboards
 * - Concrete platforms
 * - Bus waiting bays
 * - Lighting
 *
 * All models are original game assets.
 */

import * as THREE from 'three';

export class BusStopModels {
  constructor(scene, options = {}) {
    if (!scene || !scene.isScene) {
      throw new Error(
        'BusStopModels requires a THREE.Scene.'
      );
    }

    this.scene = scene;

    this.options = {
      defaultWidth: 9,
      defaultDepth: 6,
      roofHeight: 3.5,
      ...options
    };

    this.group = new THREE.Group();
    this.group.name = 'KenyanBusStopModels';

    this.scene.add(this.group);

    this.stages = new Map();
    this.nextId = 1;
    this.disposed = false;

    this.materials = this.createMaterials();
  }

  /**
   * Shared materials.
   */
  createMaterials() {
    return {
      concrete: new THREE.MeshStandardMaterial({
        color: '#777777',
        roughness: 0.95
      }),

      darkConcrete: new THREE.MeshStandardMaterial({
        color: '#42464A',
        roughness: 0.95
      }),

      roof: new THREE.MeshStandardMaterial({
        color: '#343A43',
        metalness: 0.65,
        roughness: 0.48
      }),

      roofBlue: new THREE.MeshStandardMaterial({
        color: '#174C91',
        metalness: 0.45,
        roughness: 0.55
      }),

      metal: new THREE.MeshStandardMaterial({
        color: '#92999E',
        metalness: 0.75,
        roughness: 0.35
      }),

      wood: new THREE.MeshStandardMaterial({
        color: '#75472C',
        roughness: 0.9
      }),

      green: new THREE.MeshStandardMaterial({
        color: '#087A3A',
        roughness: 0.75
      }),

      white: new THREE.MeshStandardMaterial({
        color: '#FFFFFF'
      }),

      yellow: new THREE.MeshStandardMaterial({
        color: '#F5C62F'
      }),

      black: new THREE.MeshStandardMaterial({
        color: '#171717'
      }),

      glass: new THREE.MeshStandardMaterial({
        color: '#A8D9E8',
        transparent: true,
        opacity: 0.35,
        roughness: 0.2
      }),

      light: new THREE.MeshStandardMaterial({
        color: '#FFF2C1',
        emissive: '#FFD56A',
        emissiveIntensity: 1.2
      })
    };
  }

  /**
   * Create a box helper.
   */
  createBox(
    parent,
    width,
    height,
    depth,
    material,
    position
  ) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material
    );

    mesh.position.set(
      position[0],
      position[1],
      position[2]
    );

    mesh.castShadow = true;
    mesh.receiveShadow = true;

    parent.add(mesh);

    return mesh;
  }

  /**
   * Create a vertical support pole.
   */
  createPole(parent, x, z, height = 3.5) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.09,
        0.11,
        height,
        10
      ),
      this.materials.metal
    );

    pole.position.set(
      x,
      height / 2,
      z
    );

    pole.castShadow = true;

    parent.add(pole);

    return pole;
  }

  /**
   * Create a concrete platform.
   */
  createPlatform(parent, width, depth) {
    const platform = this.createBox(
      parent,
      width,
      0.25,
      depth,
      this.materials.concrete,
      [0, 0.125, 0]
    );

    // Yellow safety line along the road-facing edge.
    this.createBox(
      parent,
      width,
      0.035,
      0.15,
      this.materials.yellow,
      [0, 0.27, -depth / 2 + 0.35]
    );

    return platform;
  }

  /**
   * Create shelter roof.
   */
  createRoof(parent, width, depth, roofHeight) {
    const roof = this.createBox(
      parent,
      width + 0.6,
      0.2,
      depth + 0.6,
      this.materials.roof,
      [0, roofHeight, 0]
    );

    // Front and rear roof supports.
    const supportPositions = [
      [-width / 2 + 0.3, -depth / 2 + 0.3],
      [width / 2 - 0.3, -depth / 2 + 0.3],
      [-width / 2 + 0.3, depth / 2 - 0.3],
      [width / 2 - 0.3, depth / 2 - 0.3]
    ];

    supportPositions.forEach(([x, z]) => {
      this.createPole(parent, x, z, roofHeight);
    });

    // Roof edge trim.
    this.createBox(
      parent,
      width + 0.6,
      0.12,
      0.12,
      this.materials.yellow,
      [0, roofHeight - 0.12, -depth / 2 - 0.25]
    );

    return roof;
  }

  /**
   * Create a passenger bench.
   */
  createBench(parent, x, z) {
    const bench = new THREE.Group();

    this.createBox(
      bench,
      2.6,
      0.14,
      0.65,
      this.materials.wood,
      [0, 0.75, 0]
    );

    this.createBox(
      bench,
      2.6,
      0.65,
      0.13,
      this.materials.wood,
      [0, 1.1, 0.24]
    );

    [-1, 1].forEach(side => {
      this.createBox(
        bench,
        0.12,
        0.75,
        0.12,
        this.materials.metal,
        [side * 0.9, 0.37, 0]
      );
    });

    bench.position.set(x, 0.25, z);

    parent.add(bench);

    return bench;
  }

  /**
   * Create a canvas sign texture.
   */
  createSignTexture(title, subtitle) {
    const canvas = document.createElement('canvas');

    canvas.width = 768;
    canvas.height = 256;

    const context = canvas.getContext('2d');

    context.fillStyle = '#087A3A';
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.strokeStyle = '#FFFFFF';
    context.lineWidth = 12;
    context.strokeRect(8, 8, 752, 240);

    context.fillStyle = '#FFFFFF';
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    context.font = 'bold 65px Arial';
    context.fillText(
      String(title).toUpperCase(),
      384,
      90
    );

    context.font = 'bold 35px Arial';
    context.fillText(
      String(subtitle || 'KENYA'),
      384,
      175
    );

    const texture = new THREE.CanvasTexture(canvas);

    texture.colorSpace = THREE.SRGBColorSpace;

    return texture;
  }

  /**
   * Create the main stage name sign.
   */
  createStageSign(parent, name, subtitle) {
    const sign = new THREE.Group();

    const texture = this.createSignTexture(
      name,
      subtitle
    );

    const material = new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.DoubleSide
    });

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 1.6, 0.15),
      this.materials.green
    );

    board.position.y = 0.8;
    sign.add(board);

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(5.3, 1.4),
      material
    );

    face.position.set(0, 0.8, -0.08);
    sign.add(face);

    sign.position.set(
      0,
      this.options.roofHeight + 0.4,
      0
    );

    sign.userData.ownedTexture = texture;
    sign.userData.ownedMaterial = material;

    parent.add(sign);

    return sign;
  }

  /**
   * Add a small stage information board.
   */
  createFareBoard(parent, fare) {
    const board = new THREE.Group();

    this.createBox(
      board,
      1.7,
      1.2,
      0.12,
      this.materials.white,
      [0, 0.7, 0]
    );

    const canvas = document.createElement('canvas');

    canvas.width = 256;
    canvas.height = 256;

    const context = canvas.getContext('2d');

    context.fillStyle = '#FFFFFF';
    context.fillRect(0, 0, 256, 256);

    context.fillStyle = '#111111';
    context.textAlign = 'center';
    context.font = 'bold 34px Arial';

    context.fillText('FARE', 128, 70);

    context.font = 'bold 45px Arial';

    context.fillText(
      `KSh ${Math.round(fare)}`,
      128,
      145
    );

    const texture = new THREE.CanvasTexture(canvas);

    texture.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.MeshBasicMaterial({
      map: texture
    });

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 1.1),
      material
    );

    face.position.set(0, 0.7, -0.07);

    board.add(face);

    board.userData.ownedTexture = texture;
    board.userData.ownedMaterial = material;

    board.position.set(3.5, 0.25, 1.7);

    parent.add(board);

    return board;
  }

  /**
   * Add stage lighting.
   */
  createStageLights(parent, width) {
    const positions = [
      [-width / 2 + 0.5, 0],
      [width / 2 - 0.5, 0]
    ];

    positions.forEach(([x, z]) => {
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.12, 0.5),
        this.materials.light
      );

      lamp.position.set(
        x,
        this.options.roofHeight - 0.2,
        z
      );

      parent.add(lamp);

      const light = new THREE.PointLight(
        '#FFDDA0',
        0.65,
        12
      );

      light.position.set(
        x,
        this.options.roofHeight - 0.35,
        z
      );

      parent.add(light);
    });
  }

  /**
   * Build a complete bus stage.
   */
  createStage(config = {}) {
    this.ensureAvailable();

    const id = config.id || `stage-${this.nextId++}`;

    if (this.stages.has(id)) {
      throw new Error(`Stage already exists: ${id}`);
    }

    const width =
      config.width || this.options.defaultWidth;

    const depth =
      config.depth || this.options.defaultDepth;

    const roofHeight =
      config.roofHeight || this.options.roofHeight;

    const stage = new THREE.Group();

    stage.name = `BusStage-${id}`;

    this.createPlatform(stage, width + 2, depth + 2);

    this.createRoof(
      stage,
      width,
      depth,
      roofHeight
    );

    this.createBench(
      stage,
      -1.5,
      0.8
    );

    this.createBench(
      stage,
      1.5,
      0.8
    );

    this.createStageSign(
      stage,
      config.name || 'BUS STAGE',
      config.subtitle || config.area || 'KENYA'
    );

    this.createFareBoard(
      stage,
      config.fare || 100
    );

    this.createStageLights(stage, width);

    // Optional glass side panels.
    if (config.glassPanels !== false) {
      const glass = this.createBox(
        stage,
        0.08,
        2.1,
        depth - 0.5,
        this.materials.glass,
        [-width / 2 + 0.2, 1.3, 0]
      );

      glass.castShadow = false;
    }

    // Road-facing bus bay marker.
    this.createBox(
      stage,
      width + 3,
      0.08,
      1.1,
      this.materials.darkConcrete,
      [0, 0.04, -depth / 2 - 2]
    );

    // Yellow parking edge.
    this.createBox(
      stage,
      width + 3,
      0.06,
      0.12,
      this.materials.yellow,
      [0, 0.08, -depth / 2 - 2.45]
    );

    const position = config.position?.isVector3
      ? config.position.clone()
      : new THREE.Vector3(
          Number(config.position?.x) || 0,
          Number(config.position?.y) || 0,
          Number(config.position?.z) || 0
        );

    stage.position.copy(position);

    if (config.rotationY !== undefined) {
      stage.rotation.y = config.rotationY;
    }

    this.group.add(stage);

    const record = {
      id,
      name: config.name || 'Bus Stage',
      area: config.area || 'Kenya',
      county: config.county || 'Unknown',
      fare: Math.max(0, Number(config.fare) || 100),
      position,
      model: stage,
      enabled: true
    };

    this.stages.set(id, record);

    return record;
  }

  /**
   * Create starter visible stages.
   *
   * Positions are game-world placeholders.
   */
  createStarterStages() {
    return [
      {
        id: 'nairobi-terminal',
        name: 'NAIROBI CBD',
        area: 'Nairobi',
        county: 'Nairobi',
        fare: 100,
        position: new THREE.Vector3(-18, 0, -400)
      },
      {
        id: 'thika-stage',
        name: 'THIKA STAGE',
        area: 'Thika',
        county: 'Kiambu',
        fare: 120,
        position: new THREE.Vector3(-18, 0, -150)
      },
      {
        id: 'nakuru-stage',
        name: 'NAKURU STAGE',
        area: 'Nakuru',
        county: 'Nakuru',
        fare: 200,
        position: new THREE.Vector3(-18, 0, -800)
      },
      {
        id: 'mombasa-terminal',
        name: 'MOMBASA TERMINUS',
        area: 'Mombasa',
        county: 'Mombasa',
        fare: 150,
        position: new THREE.Vector3(-18, 0, 500)
      }
    ].map(config => this.createStage(config));
  }

  /**
   * Find a stage by ID.
   */
  getStage(id) {
    return this.stages.get(id) || null;
  }

  /**
   * Get all stage records.
   */
  getStages() {
    return Array.from(this.stages.values()).map(stage => ({
      id: stage.id,
      name: stage.name,
      area: stage.area,
      county: stage.county,
      fare: stage.fare,
      position: stage.position.clone(),
      enabled: stage.enabled
    }));
  }

  /**
   * Toggle a stage.
   */
  setStageEnabled(id, enabled) {
    this.ensureAvailable();

    const stage = this.getStage(id);

    if (!stage) {
      return false;
    }

    stage.enabled = Boolean(enabled);
    stage.model.visible = stage.enabled;

    return true;
  }

  /**
   * Remove a stage.
   */
  removeStage(id) {
    this.ensureAvailable();

    const stage = this.getStage(id);

    if (!stage) {
      return false;
    }

    this.disposeObject(stage.model);
    this.group.remove(stage.model);

    this.stages.delete(id);

    return true;
  }

  /**
   * Dispose sign-specific textures and materials.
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
      throw new Error(
        'BusStopModels has been disposed.'
      );
    }
  }

  /**
   * Clean up all models.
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

    this.stages.clear();

    this.disposed = true;
  }
}

export default BusStopModels;
