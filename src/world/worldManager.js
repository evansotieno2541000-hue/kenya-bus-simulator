
import * as THREE from 'three';

/* ==========================================
   KENYA BUS SIMULATOR
   WORLD MANAGER
   Manages the 3D Kenyan game environment
========================================== */

export class WorldManager {
  constructor(scene) {
    this.scene = scene;

    this.groups = {
      terrain: new THREE.Group(),
      roads: new THREE.Group(),
      buildings: new THREE.Group(),
      vegetation: new THREE.Group(),
      landmarks: new THREE.Group(),
      streetFurniture: new THREE.Group()
    };

    this.worldSettings = {
      groundSize: 1600,
      roadWidth: 14,
      roadLength: 1200,
      treeCount: 100,
      buildingCount: 40
    };

    this.materials = this.createMaterials();

    this.initialize();
  }

  /* MATERIAL LIBRARY */

  createMaterials() {
    return {
      grass: new THREE.MeshStandardMaterial({
        color: 0x527c42,
        roughness: 1
      }),

      dryGrass: new THREE.MeshStandardMaterial({
        color: 0xa38b55,
        roughness: 1
      }),

      asphalt: new THREE.MeshStandardMaterial({
        color: 0x292b30,
        roughness: 0.95
      }),

      roadLine: new THREE.MeshBasicMaterial({
        color: 0xffffff
      }),

      pavement: new THREE.MeshStandardMaterial({
        color: 0x99958e,
        roughness: 1
      }),

      concrete: new THREE.MeshStandardMaterial({
        color: 0x999999,
        roughness: 0.95
      }),

      glass: new THREE.MeshStandardMaterial({
        color: 0x315b79,
        metalness: 0.5,
        roughness: 0.25
      }),

      metal: new THREE.MeshStandardMaterial({
        color: 0x51545a,
        metalness: 0.65,
        roughness: 0.4
      }),

      roof: new THREE.MeshStandardMaterial({
        color: 0x743d2c,
        roughness: 0.95
      })
    };
  }

  /* INITIALIZE WORLD */

  initialize() {
    Object.values(this.groups).forEach(group => {
      this.scene.add(group);
    });

    this.createTerrain();
    this.createMainRoad();
    this.createRoadMarkings();
    this.createPavements();
    this.createRoadsideScenery();
    this.createStreetLights();
    this.createWorldBuildings();

    console.log('Kenyan world environment created!');
  }

  /* TERRAIN */

  createTerrain() {
    const size = this.worldSettings.groundSize;

    const geometry = new THREE.PlaneGeometry(
      size,
      size,
      80,
      80
    );

    const positions = geometry.attributes.position;

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);

      const height =
        Math.sin(x * 0.012) * 1.2 +
        Math.cos(y * 0.018) * 1.5 +
        Math.sin((x + y) * 0.008) * 2;

      positions.setZ(i, height);
    }

    geometry.computeVertexNormals();

    const terrain = new THREE.Mesh(
      geometry,
      this.materials.grass
    );

    terrain.rotation.x = -Math.PI / 2;
    terrain.position.y = -0.2;
    terrain.receiveShadow = true;

    this.groups.terrain.add(terrain);
  }

  /* MAIN ROAD */

  createMainRoad() {
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(
        this.worldSettings.roadWidth,
        this.worldSettings.roadLength
      ),
      this.materials.asphalt
    );

    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.02, -400);
    road.receiveShadow = true;

    this.groups.roads.add(road);
  }

  /* ROAD MARKINGS */

  createRoadMarkings() {
    for (let i = 0; i < 65; i++) {
      const marking = new THREE.Mesh(
        new THREE.PlaneGeometry(0.18, 7),
        this.materials.roadLine
      );

      marking.rotation.x = -Math.PI / 2;

      marking.position.set(
        0,
        0.045,
        20 - i * 18
      );

      this.groups.roads.add(marking);
    }

    this.createRoadEdges();
  }

  createRoadEdges() {
    [-1, 1].forEach(side => {
      const edge = new THREE.Mesh(
        new THREE.PlaneGeometry(0.22, 1200),
        this.materials.roadLine
      );

      edge.rotation.x = -Math.PI / 2;

      edge.position.set(
        side * 6.8,
        0.04,
        -400
      );

      this.groups.roads.add(edge);
    });
  }

  /* PAVEMENTS */

  createPavements() {
    [-1, 1].forEach(side => {
      const pavement = new THREE.Mesh(
        new THREE.BoxGeometry(3, 0.25, 1200),
        this.materials.pavement
      );

      pavement.position.set(
        side * 9,
        0.05,
        -400
      );

      pavement.receiveShadow = true;

      this.groups.roads.add(pavement);
    });
  }

  /* ROADSIDE SCENERY */

  createRoadsideScenery() {
    const random = (min, max) => {
      return min + Math.random() * (max - min);
    };

    for (let i = 0; i < this.worldSettings.treeCount; i++) {
      const side = Math.random() > 0.5 ? 1 : -1;

      const tree = this.createTree();

      tree.position.set(
        side * random(17, 65),
        0,
        random(-1050, 220)
      );

      const scale = random(0.7, 1.5);

      tree.scale.setScalar(scale);

      this.groups.vegetation.add(tree);
    }
  }

  /* TREE MODEL */

  createTree() {
    const tree = new THREE.Group();

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.18,
        0.3,
        3,
        8
      ),
      new THREE.MeshStandardMaterial({
        color: 0x70432a
      })
    );

    trunk.position.y = 1.5;
    trunk.castShadow = true;

    tree.add(trunk);

    const leavesMaterial =
      new THREE.MeshStandardMaterial({
        color: 0x276b37,
        roughness: 1
      });

    const leaves = new THREE.Mesh(
      new THREE.SphereGeometry(1.7, 10, 8),
      leavesMaterial
    );

    leaves.position.y = 3.6;
    leaves.scale.set(1, 1.15, 1);

    leaves.castShadow = true;

    tree.add(leaves);

    return tree;
  }

  /* STREET LIGHTS */

  createStreetLights() {
    for (let i = 0; i < 35; i++) {
      const z = 10 - i * 32;

      [-1, 1].forEach(side => {
        const light = this.createStreetLight();

        light.position.set(
          side * 11,
          0,
          z
        );

        this.groups.streetFurniture.add(light);
      });
    }
  }

  createStreetLight() {
    const group = new THREE.Group();

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.09,
        0.13,
        7,
        8
      ),
      this.materials.metal
    );

    pole.position.y = 3.5;

    group.add(pole);

    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.12, 0.12),
      this.materials.metal
    );

    arm.position.set(0.65, 6.8, 0);

    group.add(arm);

    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.18, 0.35),
      new THREE.MeshStandardMaterial({
        color: 0xffe4a0,
        emissive: 0x332000
      })
    );

    lamp.position.set(1.3, 6.7, 0);

    group.add(lamp);

    return group;
  }

  /* CITY BUILDINGS */

  createWorldBuildings() {
    const buildingPositions = [];

    for (let i = 0; i < this.worldSettings.buildingCount; i++) {
      const side = Math.random() > 0.5 ? 1 : -1;

      buildingPositions.push({
        x: side * (25 + Math.random() * 55),
        z: 10 - Math.random() * 1100,
        width: 8 + Math.random() * 13,
        depth: 8 + Math.random() * 12,
        height: 8 + Math.random() * 35
      });
    }

    buildingPositions.forEach(data => {
      const building = this.createBuilding(data);

      this.groups.buildings.add(building);
    });
  }

  createBuilding(data) {
    const building = new THREE.Group();

    const colors = [
      0xb8a995,
      0xaaaeb5,
      0xd2c7b5,
      0x8e999f,
      0xc2b5a0
    ];

    const material = new THREE.MeshStandardMaterial({
      color: colors[
        Math.floor(Math.random() * colors.length)
      ],
      roughness: 0.9
    });

    const structure = new THREE.Mesh(
      new THREE.BoxGeometry(
        data.width,
        data.height,
        data.depth
      ),
      material
    );

    structure.position.y = data.height / 2;

    structure.castShadow = true;
    structure.receiveShadow = true;

    building.add(structure);

    this.createBuildingWindows(
      building,
      data
    );

    building.position.set(
      data.x,
      0,
      data.z
    );

    return building;
  }

  createBuildingWindows(building, data) {
    const rows = Math.floor(data.height / 3);
    const columns = Math.max(
      1,
      Math.floor(data.width / 2.5)
    );

    const windowMaterial = this.materials.glass;

    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const windowMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(1.1, 1.2),
          windowMaterial
        );

        windowMesh.position.set(
          -data.width / 2 + 1.5 + column * 2.5,
          2 + row * 3,
          data.depth / 2 + 0.01
        );

        building.add(windowMesh);
      }
    }
  }

  /* PUBLIC WORLD API */

  setLocationName(name) {
    this.currentLocation = name;

    console.log('Current game location:', name);
  }

  addToWorld(object, group = 'landmarks') {
    if (!this.groups[group]) {
      console.warn('Unknown world group:', group);
      return;
    }

    this.groups[group].add(object);
  }

  removeFromWorld(object, group = 'landmarks') {
    if (!this.groups[group]) return;

    this.groups[group].remove(object);
  }

  clearWorldGroup(group) {
    if (!this.groups[group]) return;

    const objects = [...this.groups[group].children];

    objects.forEach(object => {
      this.groups[group].remove(object);
    });
  }

  getWorldGroups() {
    return this.groups;
  }

  dispose() {
    Object.values(this.groups).forEach(group => {
      group.traverse(object => {
        if (object.geometry) {
          object.geometry.dispose();
        }

        if (object.material) {
          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];

          materials.forEach(material => {
            material.dispose();
          });
        }
      });

      this.scene.remove(group);
    });
  }
}
