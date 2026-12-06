import * as THREE from 'three';
import { WorldManager } from './worldManager.js';
import { KenyaLandmarks } from './landmarks.js';
import { KenyanBuildings } from './kenyanBuildings.js';
import {
  KENYA_REGIONS,
  getRegion
} from './kenyaRegions.js';

/**
 * KenyaEnvironmentBuilder
 *
 * Combines the procedural world, landmark, and building systems
 * into one environment that the main game can control.
 *
 * This is a stylized starter environment, not a
 * geographically accurate reconstruction of Kenya.
 */
export class KenyaEnvironmentBuilder {
  constructor(scene, options = {}) {
    if (!scene || !scene.isScene) {
      throw new Error(
        'KenyaEnvironmentBuilder requires a valid THREE.Scene.'
      );
    }

    this.scene = scene;

    this.options = {
      enableWorld: true,
      enableLandmarks: true,
      enableBuildings: true,
      enableCoastalArea: true,
      enableNairobiArea: true,
      ...options
    };

    this.world = null;
    this.landmarks = null;
    this.buildings = null;

    this.currentRegion = null;
    this.currentEnvironment = null;

    this.isBuilt = false;
    this.isDisposed = false;

    this.environmentObjects = [];
    this.lighting = {
      ambient: null,
      sun: null
    };

    this.build();
  }

  /**
   * Build the main environment systems.
   */
  build() {
    if (this.isDisposed) {
      throw new Error(
        'Cannot build an environment after disposal.'
      );
    }

    if (this.isBuilt) {
      return this;
    }

    if (this.options.enableWorld) {
      this.world = new WorldManager(this.scene);
    }

    if (this.options.enableLandmarks) {
      this.landmarks = new KenyaLandmarks(this.scene);
    }

    if (this.options.enableBuildings) {
      this.buildings = new KenyanBuildings(this.scene);
    }

    this.createEnvironmentLighting();

    this.isBuilt = true;

    return this;
  }

  /**
   * Create extra lighting for the Kenyan environment.
   */
  createEnvironmentLighting() {
    const ambient = new THREE.HemisphereLight(
      0xc8dcff,
      0x65513d,
      1.15
    );

    ambient.position.set(0, 100, 0);
    this.scene.add(ambient);

    const sun = new THREE.DirectionalLight(
      0xffe0ad,
      2.1
    );

    sun.position.set(-120, 180, 90);
    sun.castShadow = true;

    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;

    sun.shadow.camera.left = -250;
    sun.shadow.camera.right = 250;
    sun.shadow.camera.top = 250;
    sun.shadow.camera.bottom = -250;

    this.scene.add(sun);

    this.lighting.ambient = ambient;
    this.lighting.sun = sun;
  }

  /**
   * Build the initial Nairobi-inspired starter environment.
   */
  buildStarterEnvironment() {
    this.ensureAvailable();

    if (this.currentEnvironment === 'nairobi-starter') {
      return this;
    }

    this.clearEnvironmentLandmarks();

    if (this.landmarks && this.options.enableNairobiArea) {
      this.landmarks.createNairobiSkyline([
        85, 0, -120
      ]);

      this.landmarks.createConferenceTower([
        -75, 0, -170
      ]);

      this.landmarks.createNationalParkEntrance([
        100, 0, -300
      ]);

      this.landmarks.createMarket([
        65, 0, -65
      ]);

      this.landmarks.createBusTerminal([
        -70, 0, -65
      ]);
    }

    if (this.buildings && this.options.enableBuildings) {
      this.buildings.createStarterTown();
    }

    this.currentRegion = 'nairobi';
    this.currentEnvironment = 'nairobi-starter';

    return this;
  }

  /**
   * Build a coastal starter environment.
   */
  buildCoastalEnvironment() {
    this.ensureAvailable();

    this.clearEnvironmentLandmarks();

    if (this.landmarks && this.options.enableCoastalArea) {
      this.landmarks.createCoastalScene([
        65, 0, -180
      ]);

      this.landmarks.createMarket([
        -65, 0, -75
      ]);

      this.landmarks.createBusTerminal([
        0, 0, -65
      ]);
    }

    if (this.buildings && this.options.enableBuildings) {
      this.buildings.createShoppingStreet({
        count: 8,
        spacing: 15,
        zStart: -220,
        sideOffset: 22
      });
    }

    this.currentRegion = 'coast';
    this.currentEnvironment = 'coastal-starter';

    return this;
  }

  /**
   * Build an environment using one of the region IDs
   * from kenyaRegions.js.
   *
   * Region IDs are game-world groupings. They do not
   * represent exact map coordinates.
   */
  buildRegionEnvironment(regionId) {
    this.ensureAvailable();

    const region = this.findRegion(regionId);

    if (!region) {
      console.warn(
        `Kenya environment: unknown region "${regionId}".`
      );

      return false;
    }

    if (region.id === 'coast') {
      this.buildCoastalEnvironment();
    } else {
      this.buildStarterEnvironment();
      this.currentRegion = region.id;
      this.currentEnvironment = `${region.id}-starter`;
    }

    return {
      id: region.id,
      name: region.name,
      environment: this.currentEnvironment
    };
  }

  /**
   * Safely find a region by its object key or ID.
   */
  findRegion(regionId) {
    if (!regionId) {
      return null;
    }

    return getRegion(regionId) ||
      Object.values(KENYA_REGIONS).find(
        region => region.id === regionId
      ) ||
      null;
  }

  /**
   * Remove existing landmark and building objects before creating
   * another starter environment.
   */
  clearEnvironmentLandmarks() {
    if (this.landmarks) {
      const existing = [...this.landmarks.landmarks];

      existing.forEach(item => {
        if (item && item.id) {
          this.landmarks.removeLandmark(item.id);
        }
      });
    }

    if (this.buildings) {
      this.buildings.clearBuildings();
    }

    this.environmentObjects.length = 0;
  }

  /**
   * Change the environment's sunlight intensity.
   */
  setSunlight(intensity = 2.1) {
    this.ensureAvailable();

    if (this.lighting.sun) {
      this.lighting.sun.intensity = THREE.MathUtils.clamp(
        intensity,
        0,
        5
      );
    }
  }

  /**
   * Change ambient brightness.
   */
  setAmbientLight(intensity = 1.15) {
    this.ensureAvailable();

    if (this.lighting.ambient) {
      this.lighting.ambient.intensity =
        THREE.MathUtils.clamp(intensity, 0, 3);
    }
  }

  /**
   * Change the sunlight colour.
   */
  setSunColor(color = 0xffe0ad) {
    this.ensureAvailable();

    if (this.lighting.sun) {
      this.lighting.sun.color.set(color);
    }
  }

  /**
   * Add a custom object to the environment.
   */
  addEnvironmentObject(object) {
    this.ensureAvailable();

    if (!object || !object.isObject3D) {
      throw new Error(
        'Expected a THREE.Object3D environment object.'
      );
    }

    this.scene.add(object);
    this.environmentObjects.push(object);

    return object;
  }

  /**
   * Remove a custom object from the environment.
   */
  removeEnvironmentObject(object) {
    const index = this.environmentObjects.indexOf(object);

    if (index === -1) {
      return false;
    }

    this.scene.remove(object);
    this.environmentObjects.splice(index, 1);

    return true;
  }

  /**
   * Return information about the active environment.
   */
  getEnvironmentInfo() {
    return {
      built: this.isBuilt,
      region: this.currentRegion,
      environment: this.currentEnvironment,
      worldEnabled: Boolean(this.world),
      landmarksEnabled: Boolean(this.landmarks),
      buildingsEnabled: Boolean(this.buildings),
      customObjectCount: this.environmentObjects.length
    };
  }

  /**
   * Get the world manager for other game systems.
   */
  getWorldManager() {
    return this.world;
  }

  /**
   * Get the landmarks manager.
   */
  getLandmarksManager() {
    return this.landmarks;
  }

  /**
   * Get the buildings manager.
   */
  getBuildingsManager() {
    return this.buildings;
  }

  /**
   * Check whether this builder can still be used.
   */
  ensureAvailable() {
    if (this.isDisposed) {
      throw new Error(
        'KenyaEnvironmentBuilder has already been disposed.'
      );
    }

    if (!this.isBuilt) {
      this.build();
    }
  }

  /**
   * Release objects and lighting created by this builder.
   */
  dispose() {
    if (this.isDisposed) {
      return;
    }

    this.environmentObjects.forEach(object => {
      this.scene.remove(object);
    });

    this.environmentObjects.length = 0;

    if (this.world && typeof this.world.dispose === 'function') {
      this.world.dispose();
    }

    if (
      this.landmarks &&
      typeof this.landmarks.dispose === 'function'
    ) {
      this.landmarks.dispose();
    }

    if (
      this.buildings &&
      typeof this.buildings.dispose === 'function'
    ) {
      this.buildings.dispose();
    }

    if (this.lighting.ambient) {
      this.scene.remove(this.lighting.ambient);
    }

    if (this.lighting.sun) {
      this.scene.remove(this.lighting.sun);
    }

    this.world = null;
    this.landmarks = null;
    this.buildings = null;

    this.lighting.ambient = null;
    this.lighting.sun = null;

    this.isBuilt = false;
    this.isDisposed = true;
  }
}

export default KenyaEnvironmentBuilder;
