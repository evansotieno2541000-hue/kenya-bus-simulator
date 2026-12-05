
import * as THREE from 'three';

/**
 * TerrainSystem
 *
 * Generates stylized Kenyan landscapes using Three.js.
 * Terrain is procedural and game-inspired, not a
 * geographically exact elevation model.
 */
export class TerrainSystem {
  constructor(scene, options = {}) {
    if (!scene || !scene.isScene) {
      throw new Error(
        'TerrainSystem requires a valid THREE.Scene.'
      );
    }

    this.scene = scene;

    this.options = {
      size: 1200,
      resolution: 100,
      maxHeight: 65,
      seed: 4281,
      receiveShadow: true,
      ...options
    };

    this.terrainGroup = new THREE.Group();
    this.terrainGroup.name = 'KenyaTerrainSystem';

    this.materials = this.createMaterials();
    this.meshes = [];
    this.currentTerrain = null;
    this.disposed = false;

    this.scene.add(this.terrainGroup);
  }

  /**
   * Create materials for the different landscape types.
   */
  createMaterials() {
    return {
      savannah: new THREE.MeshStandardMaterial({
        color: 0xb99b59,
        roughness: 1
      }),

      green: new THREE.MeshStandardMaterial({
        color: 0x65894b,
        roughness: 1
      }),

      mountain: new THREE.MeshStandardMaterial({
        color: 0x77796f,
        roughness: 1
      }),

      coastal: new THREE.MeshStandardMaterial({
        color: 0xc8b27b,
        roughness: 1
      }),

      desert: new THREE.MeshStandardMaterial({
        color: 0xb78c4e,
        roughness: 1
      }),

      grass: new THREE.MeshStandardMaterial({
        color: 0x79934b,
        roughness: 1
      })
    };
  }

  /**
   * Repeatable random number generator.
   * The same seed creates the same terrain pattern.
   */
  randomGenerator(seed) {
    let value = seed >>> 0;

    return () => {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  /**
   * Smooth interpolation for terrain height.
   */
  smoothNoise(x, z, random) {
    const scale = 0.012;

    const broad =
      Math.sin(x * scale * 1.7) *
      Math.cos(z * scale * 1.3);

    const medium =
      Math.sin(x * scale * 4.2 + 1.7) *
      Math.cos(z * scale * 3.5);

    const small =
      Math.sin(x * scale * 9.5 + 2.4) *
      Math.cos(z * scale * 8.2);

    const variation = (random() - 0.5) * 0.12;

    return (
      broad * 0.55 +
      medium * 0.3 +
      small * 0.15 +
      variation
    );
  }

  /**
   * Calculate height based on terrain type.
   */
  getHeight(x, z, type, random) {
    const noise = this.smoothNoise(x, z, random);

    switch (type) {
      case 'savannah':
        return 8 + noise * 20;

      case 'green':
        return 12 + noise * 28;

      case 'mountain':
        return Math.abs(noise) * 105 +
          Math.sin(x * 0.018) * 20;

      case 'coastal':
        return Math.max(0, 3 + noise * 9);

      case 'desert':
        return 5 + Math.abs(noise) * 15;

      default:
        return noise * this.options.maxHeight;
    }
  }

  /**
   * Create a terrain mesh.
   */
  createTerrain(type = 'savannah', position = [0, 0, 0]) {
    this.ensureAvailable();

    const allowedTypes = [
      'savannah',
      'green',
      'mountain',
      'coastal',
      'desert'
    ];

    if (!allowedTypes.includes(type)) {
      throw new Error(`Unknown terrain type: ${type}`);
    }

    const size = this.options.size;
    const resolution = this.options.resolution;

    const geometry = new THREE.PlaneGeometry(
      size,
      size,
      resolution,
      resolution
    );

    const random = this.randomGenerator(
      this.options.seed + this.meshes.length * 7919
    );

    const positions = geometry.attributes.position;

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getY(i);

      const height = this.getHeight(
        x,
        z,
        type,
        random
      );

      positions.setZ(i, height);
    }

    geometry.computeVertexNormals();

    const mesh = new THREE.Mesh(
      geometry,
      this.materials[type]
    );

    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(
      position[0],
      position[1],
      position[2]
    );

    mesh.receiveShadow = this.options.receiveShadow;
    mesh.name = `${type}Terrain`;

    this.terrainGroup.add(mesh);
    this.meshes.push(mesh);

    this.currentTerrain = type;

    return mesh;
  }

  /**
   * Create an open savannah landscape.
   */
  createSavannah(position = [0, 0, 0]) {
    return this.createTerrain('savannah', position);
  }

  /**
   * Create green countryside.
   */
  createGreenCountryside(position = [0, 0, 0]) {
    return this.createTerrain('green', position);
  }

  /**
   * Create mountainous scenery.
   */
  createMountainTerrain(position = [0, 0, 0]) {
    return this.createTerrain('mountain', position);
  }

  /**
   * Create coastal scenery.
   */
  createCoastalTerrain(position = [0, 0, 0]) {
    return this.createTerrain('coastal', position);
  }

  /**
   * Create dry northern terrain.
   */
  createDesertTerrain(position = [0, 0, 0]) {
    return this.createTerrain('desert', position);
  }

  /**
   * Add a flat roadside grass patch.
   */
  createGrassPatch(
    width = 100,
    depth = 100,
    position = [0, 0.05, 0]
  ) {
    this.ensureAvailable();

    const geometry = new THREE.PlaneGeometry(
      width,
      depth
    );

    const mesh = new THREE.Mesh(
      geometry,
      this.materials.grass
    );

    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(...position);
    mesh.receiveShadow = true;

    this.terrainGroup.add(mesh);
    this.meshes.push(mesh);

    return mesh;
  }

  /**
   * Create a terrain preset for a game region.
   */
  buildRegionTerrain(regionType, position = [0, 0, 0]) {
    this.ensureAvailable();

    switch (regionType) {
      case 'coast':
        return this.createCoastalTerrain(position);

      case 'highlands':
      case 'mountain':
        return this.createMountainTerrain(position);

      case 'central':
      case 'western':
        return this.createGreenCountryside(position);

      case 'northern':
      case 'eastern':
        return this.createDesertTerrain(position);

      case 'savannah':
      case 'rift-valley':
      default:
        return this.createSavannah(position);
    }
  }

  /**
   * Remove all generated terrain meshes.
   */
  clearTerrain() {
    this.meshes.forEach(mesh => {
      this.terrainGroup.remove(mesh);
      mesh.geometry.dispose();
    });

    this.meshes.length = 0;
    this.currentTerrain = null;
  }

  /**
   * Get basic terrain information.
   */
  getTerrainInfo() {
    return {
      currentTerrain: this.currentTerrain,
      terrainCount: this.meshes.length,
      terrainSize: this.options.size,
      resolution: this.options.resolution
    };
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error(
        'TerrainSystem has already been disposed.'
      );
    }
  }

  /**
   * Release all terrain resources.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.clearTerrain();

    this.scene.remove(this.terrainGroup);

    Object.values(this.materials).forEach(material => {
      material.dispose();
    });

    this.disposed = true;
  }
}

export default TerrainSystem;
