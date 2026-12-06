/**
 * Kenya Bus Simulator
 * Kenyan Town Buildings
 *
 * Original procedural 3D buildings:
 * - Roadside kiosks
 * - Shops and supermarkets
 * - Restaurants
 * - Hardware stores
 * - Garages
 * - Petrol station shops
 * - Market stalls
 * - Apartment buildings
 * - Office buildings
 * - Bus terminus buildings
 */

import * as THREE from 'three';

export class KenyanBuildings {
  constructor(scene, options = {}) {
    if (!scene || !scene.isScene) {
      throw new Error(
        'KenyanBuildings requires a THREE.Scene.'
      );
    }

    this.scene = scene;

    this.options = {
      defaultWidth: 8,
      defaultHeight: 5,
      defaultDepth: 7,
      ...options
    };

    this.group = new THREE.Group();
    this.group.name = 'KenyanTownBuildings';

    this.scene.add(this.group);

    this.buildings = new Map();
    this.nextId = 1;
    this.disposed = false;

    this.materials = this.createMaterials();
  }

  createMaterials() {
    const make = (color, roughness = 0.85) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness
      });

    return {
      cream: make('#E7D9BD'),
      white: make('#EDEDED'),
      grey: make('#777777'),
      darkGrey: make('#383838'),
      brick: make('#9D5139'),
      red: make('#B83232'),
      green: make('#167A3D'),
      blue: make('#245A9B'),
      yellow: make('#E8B92E'),
      orange: make('#D97827'),
      brown: make('#70452D'),
      black: make('#191919'),
      glass: make('#8CBACB', 0.2),
      metal: new THREE.MeshStandardMaterial({
        color: '#969DA2',
        metalness: 0.65,
        roughness: 0.4
      }),
      roof: make('#45494D'),
      concrete: make('#858585')
    };
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error(
        'KenyanBuildings has been disposed.'
      );
    }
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
   * Create a sign texture for a business.
   */
  createSignTexture(title, color = '#167A3D') {
    const canvas = document.createElement('canvas');

    canvas.width = 768;
    canvas.height = 256;

    const context = canvas.getContext('2d');

    context.fillStyle = color;
    context.fillRect(0, 0, 768, 256);

    context.strokeStyle = '#FFFFFF';
    context.lineWidth = 10;
    context.strokeRect(6, 6, 756, 244);

    context.fillStyle = '#FFFFFF';
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    context.font = 'bold 62px Arial';

    const words = String(title).toUpperCase();

    context.fillText(words.slice(0, 23), 384, 128);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    return texture;
  }

  /**
   * Attach a reusable business sign.
   */
  addBusinessSign(parent, title, color, width = 5) {
    const texture = this.createSignTexture(
      title,
      color
    );

    const material = new THREE.MeshBasicMaterial({
      map: texture
    });

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(width, 1.05),
      material
    );

    sign.position.set(0, 0, -0.08);

    parent.add(sign);

    sign.userData.ownedTexture = texture;
    sign.userData.ownedMaterial = material;

    return sign;
  }

  /**
   * Create a front-facing shop door.
   */
  addDoor(parent, x, y, width = 1.1, height = 2.2) {
    return this.box(
      parent,
      width,
      height,
      0.12,
      this.materials.darkGrey,
      [x, y, -this.options.defaultDepth / 2 - 0.07]
    );
  }

  /**
   * Add a simple shop window.
   */
  addWindow(parent, x, y, width = 1.8, height = 1.3) {
    const depth = this.options.defaultDepth;

    return this.box(
      parent,
      width,
      height,
      0.08,
      this.materials.glass,
      [x, y, -depth / 2 - 0.06]
    );
  }

  /**
   * Standard rectangular shop.
   */
  createShop(config = {}) {
    const group = new THREE.Group();

    const width = config.width || 8;
    const height = config.height || 5;
    const depth = config.depth || 7;

    const paint = config.paint || this.materials.cream;

    this.box(
      group,
      width,
      height,
      depth,
      paint,
      [0, height / 2, 0]
    );

    // Roof.
    this.box(
      group,
      width + 0.3,
      0.25,
      depth + 0.3,
      this.materials.roof,
      [0, height + 0.12, 0]
    );

    // Shopfront.
    this.box(
      group,
      width * 0.65,
      height * 0.42,
      0.1,
      this.materials.glass,
      [0, height * 0.55, -depth / 2 - 0.06]
    );

    // Entrance.
    this.box(
      group,
      1.1,
      2.1,
      0.12,
      this.materials.darkGrey,
      [-width * 0.3, 1.05, -depth / 2 - 0.08]
    );

    const signGroup = new THREE.Group();

    this.addBusinessSign(
      signGroup,
      config.name || 'LOCAL SHOP',
      config.signColor || '#167A3D',
      width * 0.85
    );

    signGroup.position.set(
      0,
      height - 0.65,
      -depth / 2 - 0.09
    );

    group.add(signGroup);

    return group;
  }

  /**
   * Roadside kiosk.
   */
  createKiosk(config = {}) {
    const group = new THREE.Group();

    const width = config.width || 3.5;
    const height = config.height || 3;
    const depth = config.depth || 3;

    this.box(
      group,
      width,
      height,
      depth,
      this.materials.brown,
      [0, height / 2, 0]
    );

    // Front counter.
    this.box(
      group,
      width + 0.2,
      0.85,
      0.65,
      this.materials.wood || this.materials.brown,
      [0, 0.65, -depth / 2 - 0.28]
    );

    // Metal roof.
    this.box(
      group,
      width + 0.8,
      0.15,
      depth + 0.8,
      this.materials.metal,
      [0, height + 0.2, 0]
    );

    // Open front window.
    this.box(
      group,
      width * 0.75,
      0.9,
      0.08,
      this.materials.black,
      [0, 1.8, -depth / 2 - 0.06]
    );

    const signGroup = new THREE.Group();

    this.addBusinessSign(
      signGroup,
      config.name || 'DUKA',
      '#167A3D',
      width
    );

    signGroup.position.set(
      0,
      height - 0.25,
      -depth / 2 - 0.08
    );

    group.add(signGroup);

    return group;
  }

  /**
   * Supermarket.
   */
  createSupermarket(config = {}) {
    const group = this.createShop({
      width: 15,
      height: 7,
      depth: 11,
      paint: this.materials.white,
      name: config.name || 'SUPERMARKET',
      signColor: '#B83232'
    });

    // Large glass entrance.
    this.box(
      group,
      3.2,
      2.8,
      0.09,
      this.materials.glass,
      [0, 1.8, -5.56]
    );

    return group;
  }

  /**
   * Restaurant or hotel.
   */
  createRestaurant(config = {}) {
    const group = this.createShop({
      width: 10,
      height: 5.5,
      depth: 8,
      paint: this.materials.orange,
      name: config.name || 'RESTAURANT',
      signColor: '#8B261D'
    });

    // Outdoor awning.
    this.box(
      group,
      7,
      0.18,
      1.5,
      this.materials.red,
      [0, 3.5, -4.7]
    );

    return group;
  }

  /**
   * Hardware shop.
   */
  createHardwareShop(config = {}) {
    const group = this.createShop({
      width: 10,
      height: 5,
      depth: 8,
      paint: this.materials.cream,
      name: config.name || 'HARDWARE',
      signColor: '#B83232'
    });

    // Side metal shutters.
    this.box(
      group,
      0.12,
      2.5,
      3,
      this.materials.metal,
      [5.08, 1.3, 0]
    );

    return group;
  }

  /**
   * Vehicle garage.
   */
  createGarage(config = {}) {
    const group = this.createShop({
      width: 12,
      height: 6,
      depth: 10,
      paint: this.materials.grey,
      name: config.name || 'AUTO GARAGE',
      signColor: '#245A9B'
    });

    // Large garage entrance.
    this.box(
      group,
      6,
      3.5,
      0.12,
      this.materials.darkGrey,
      [0, 1.8, -5.08]
    );

    return group;
  }

  /**
   * Apartment building.
   */
  createApartments(config = {}) {
    const group = new THREE.Group();

    const floors = Math.max(
      2,
      Math.floor(config.floors || 3)
    );

    const width = config.width || 11;
    const depth = config.depth || 9;
    const floorHeight = 3;

    this.box(
      group,
      width,
      floors * floorHeight,
      depth,
      config.paint || this.materials.cream,
      [0, (floors * floorHeight) / 2, 0]
    );

    for (let floor = 0; floor < floors; floor++) {
      const y = floor * floorHeight + 1.9;

      for (const x of [-3, 0, 3]) {
        this.box(
          group,
          1.6,
          1.2,
          0.08,
          this.materials.glass,
          [x, y, -depth / 2 - 0.06]
        );

        // Balcony ledge.
        this.box(
          group,
          2,
          0.12,
          0.6,
          this.materials.metal,
          [x, y - 0.75, -depth / 2 - 0.3]
        );
      }
    }

    this.box(
      group,
      width + 0.3,
      0.25,
      depth + 0.3,
      this.materials.roof,
      [0, floors * floorHeight + 0.12, 0]
    );

    return group;
  }

  /**
   * Office building.
   */
  createOffice(config = {}) {
    const group = new THREE.Group();

    const floors = Math.max(
      2,
      Math.floor(config.floors || 4)
    );

    const width = config.width || 13;
    const height = floors * 3.3;
    const depth = config.depth || 10;

    this.box(
      group,
      width,
      height,
      depth,
      this.materials.grey,
      [0, height / 2, 0]
    );

    for (let floor = 0; floor < floors; floor++) {
      for (let x = -4; x <= 4; x += 2) {
        this.box(
          group,
          1.3,
          1.7,
          0.07,
          this.materials.glass,
          [
            x,
            floor * 3.3 + 2,
            -depth / 2 - 0.06
          ]
        );
      }
    }

    this.box(
      group,
      width + 0.4,
      0.3,
      depth + 0.4,
      this.materials.darkGrey,
      [0, height + 0.15, 0]
    );

    return group;
  }

  /**
   * Open-air market stall.
   */
  createMarketStall(config = {}) {
    const group = new THREE.Group();

    const width = config.width || 4;
    const depth = config.depth || 3;

    this.box(
      group,
      width,
      0.9,
      0.8,
      this.materials.brown,
      [0, 0.55, -0.7]
    );

    // Four support poles.
    for (const x of [-width / 2, width / 2]) {
      for (const z of [-depth / 2, depth / 2]) {
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(
            0.06,
            0.06,
            2.7,
            8
          ),
          this.materials.metal
        );

        pole.position.set(x, 1.35, z);
        group.add(pole);
      }
    }

    // Fabric canopy.
    this.box(
      group,
      width + 0.3,
      0.16,
      depth + 0.3,
      config.canopy || this.materials.green,
      [0, 2.8, 0]
    );

    return group;
  }

  /**
   * Add a building to the world.
   */
  addBuilding(type, config = {}) {
    this.ensureAvailable();

    const builders = {
      shop: () => this.createShop(config),
      kiosk: () => this.createKiosk(config),
      supermarket: () => this.createSupermarket(config),
      restaurant: () => this.createRestaurant(config),
      hardware: () => this.createHardwareShop(config),
      garage: () => this.createGarage(config),
      apartments: () => this.createApartments(config),
      office: () => this.createOffice(config),
      market: () => this.createMarketStall(config)
    };

    if (!builders[type]) {
      throw new Error(
        `Unknown building type: ${type}`
      );
    }

    const model = builders[type]();

    const id = config.id || `building-${this.nextId++}`;

    if (this.buildings.has(id)) {
      this.disposeObject(model);

      throw new Error(
        `Building ID already exists: ${id}`
      );
    }

    const position = config.position?.isVector3
      ? config.position.clone()
      : new THREE.Vector3(
          Number(config.position?.x) || 0,
          Number(config.position?.y) || 0,
          Number(config.position?.z) || 0
        );

    model.position.copy(position);
    model.rotation.y = config.rotationY || 0;

    model.name = `${type}-${id}`;

    this.group.add(model);

    const record = {
      id,
      type,
      name: config.name || type,
      position,
      model
    };

    this.buildings.set(id, record);

    return record;
  }

  /**
   * Add a group of shops along a street.
   */
  createShoppingStreet(options = {}) {
    this.ensureAvailable();

    const count = Math.max(
      1,
      Math.floor(options.count || 8)
    );

    const spacing = options.spacing || 12;
    const zStart = options.zStart ?? -400;
    const sideOffset = options.sideOffset || 18;

    const types = [
      'shop',
      'kiosk',
      'restaurant',
      'hardware',
      'garage',
      'market'
    ];

    const created = [];

    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;

      const type = types[
        i % types.length
      ];

      created.push(
        this.addBuilding(type, {
          name: type === 'shop'
            ? 'LOCAL DUKA'
            : undefined,

          position: new THREE.Vector3(
            side * sideOffset,
            0,
            zStart - Math.floor(i / 2) * spacing
          )
        })
      );
    }

    return created;
  }

  /**
   * Add an example Kenyan town.
   */
  createStarterTown() {
    const buildings = [];

    buildings.push(
      this.addBuilding('supermarket', {
        id: 'starter-supermarket',
        name: 'SUPERMARKET',
        position: new THREE.Vector3(-30, 0, -350)
      })
    );

    buildings.push(
      this.addBuilding('garage', {
        id: 'starter-garage',
        name: 'AUTO GARAGE',
        position: new THREE.Vector3(30, 0, -380)
      })
    );

    buildings.push(
      this.addBuilding('restaurant', {
        id: 'starter-restaurant',
        name: 'HOTEL',
        position: new THREE.Vector3(-25, 0, -420)
      })
    );

    buildings.push(
      this.addBuilding('apartments', {
        id: 'starter-apartments',
        floors: 4,
        position: new THREE.Vector3(28, 0, -450)
      })
    );

    buildings.push(
      this.addBuilding('office', {
        id: 'starter-office',
        floors: 4,
        position: new THREE.Vector3(-35, 0, -490)
      })
    );

    const streetBuildings = this.createShoppingStreet({
      count: 8,
      spacing: 15,
      zStart: -520,
      sideOffset: 20
    });

    buildings.push(...streetBuildings);

    return buildings;
  }

  /**
   * Remove all placed buildings without disposing the manager.
   */
  clearBuildings() {
    this.ensureAvailable();

    Array.from(this.buildings.keys()).forEach(id => {
      this.removeBuilding(id);
    });
  }

  /**
   * Remove a building and its private resources.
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

  removeBuilding(id) {
    this.ensureAvailable();

    const building = this.buildings.get(id);

    if (!building) {
      return false;
    }

    this.disposeObject(building.model);
    this.group.remove(building.model);
    this.buildings.delete(id);

    return true;
  }

  getBuildings() {
    return Array.from(this.buildings.values()).map(
      building => ({
        id: building.id,
        type: building.type,
        name: building.name,
        position: building.position.clone()
      })
    );
  }

  /**
   * Release all resources.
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

    this.buildings.clear();

    this.disposed = true;
  }
}

export default KenyanBuildings;
