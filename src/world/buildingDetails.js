
/**
 * Kenya Bus Simulator
 * Detailed Kenyan Building Architecture
 *
 * Adds:
 * - Shopfronts and display windows
 * - Realistic doors
 * - Upper-floor windows
 * - Balconies and railings
 * - Roof details
 * - Exterior lights
 * - Shop signs
 * - Air-conditioning units
 * - Decorative wall details
 *
 * Original procedural game assets.
 */

import * as THREE from 'three';

export class BuildingDetails {
  constructor(options = {}) {
    this.options = {
      wallColor: '#D9C6A5',
      glassColor: '#78B8D4',
      frameColor: '#292B32',
      trimColor: '#FFFFFF',
      detailScale: 1,
      ...options
    };

    this.materials = this.createMaterials();
    this.createdGroups = new Set();
    this.disposed = false;
  }

  createMaterials() {
    const standard = (color, extra = {}) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.78,
        ...extra
      });

    return {
      glass: standard(this.options.glassColor, {
        metalness: 0.25,
        roughness: 0.18
      }),

      darkGlass: standard('#233D50', {
        metalness: 0.35,
        roughness: 0.2
      }),

      frame: standard(this.options.frameColor),
      white: standard(this.options.trimColor),
      concrete: standard('#88847C'),
      wood: standard('#80532F'),
      metal: standard('#555B63', {
        metalness: 0.75,
        roughness: 0.35
      }),

      roof: standard('#484A50'),
      redRoof: standard('#873C32'),
      brick: standard('#A65F46'),
      balcony: standard('#A7ADB2'),

      signPurple: standard('#6821A2'),
      signGreen: standard('#08783B'),
      signOrange: standard('#E47B28'),

      warmLight: new THREE.MeshStandardMaterial({
        color: '#FFF0BD',
        emissive: '#FFB84A',
        emissiveIntensity: 0.7
      })
    };
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error('BuildingDetails has been disposed.');
    }
  }

  createGroup(name = 'DetailedBuilding') {
    this.ensureAvailable();

    const group = new THREE.Group();
    group.name = name;

    this.createdGroups.add(group);

    return group;
  }

  addBox(
    parent,
    width,
    height,
    depth,
    material,
    position,
    options = {}
  ) {
    const geometry = new THREE.BoxGeometry(
      width,
      height,
      depth
    );

    const mesh = new THREE.Mesh(geometry, material);

    mesh.position.set(...position);

    if (options.rotation) {
      mesh.rotation.set(...options.rotation);
    }

    mesh.castShadow = true;
    mesh.receiveShadow = true;

    parent.add(mesh);

    return mesh;
  }

  /**
   * Main glass shopfront.
   * The front of the building faces negative Z.
   */
  addShopfront(parent, options = {}) {
    const width = options.width || 5;
    const height = options.height || 2.6;
    const z = options.z ?? -2;

    const group = new THREE.Group();
    group.name = 'Shopfront';

    this.addBox(
      group,
      width,
      height,
      0.16,
      this.materials.darkGlass,
      [0, height / 2, z]
    );

    const frameThickness = 0.09;

    // Top and bottom frames.
    this.addBox(
      group,
      width + 0.12,
      frameThickness,
      0.22,
      this.materials.frame,
      [0, height, z]
    );

    this.addBox(
      group,
      width + 0.12,
      frameThickness,
      0.22,
      this.materials.frame,
      [0, 0, z]
    );

    // Side frames.
    for (const side of [-1, 1]) {
      this.addBox(
        group,
        frameThickness,
        height,
        0.22,
        this.materials.frame,
        [side * width / 2, height / 2, z]
      );
    }

    // Window divisions.
    const divisions = Math.max(
      1,
      Math.floor(width / 1.4)
    );

    for (let i = 1; i < divisions; i++) {
      const x = -width / 2 + width * i / divisions;

      this.addBox(
        group,
        0.045,
        height,
        0.19,
        this.materials.frame,
        [x, height / 2, z - 0.015]
      );
    }

    parent.add(group);

    return group;
  }

  /**
   * Shop entrance door.
   */
  addDoor(parent, options = {}) {
    const width = options.width || 1.05;
    const height = options.height || 2.2;
    const x = options.x || 0;
    const z = options.z ?? -2.12;

    const group = new THREE.Group();
    group.name = 'BuildingDoor';

    this.addBox(
      group,
      width,
      height,
      0.12,
      this.materials.wood,
      [x, height / 2, z]
    );

    this.addBox(
      group,
      width - 0.18,
      height * 0.35,
      0.035,
      this.materials.glass,
      [x, height * 0.68, z - 0.08]
    );

    // Door handle.
    const handle = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 12),
      this.materials.metal
    );

    handle.position.set(
      x + width * 0.34,
      height * 0.45,
      z - 0.12
    );

    group.add(handle);
    parent.add(group);

    return group;
  }

  /**
   * Upper-floor windows.
   */
  addWindow(parent, options = {}) {
    const width = options.width || 1.2;
    const height = options.height || 1.1;
    const x = options.x || 0;
    const y = options.y || 4;
    const z = options.z ?? -2;

    const group = new THREE.Group();
    group.name = 'BuildingWindow';

    this.addBox(
      group,
      width,
      height,
      0.12,
      this.materials.darkGlass,
      [x, y, z]
    );

    // Window border.
    const thickness = 0.08;

    this.addBox(
      group,
      width + thickness,
      thickness,
      0.16,
      this.materials.white,
      [x, y + height / 2, z - 0.04]
    );

    this.addBox(
      group,
      width + thickness,
      thickness,
      0.16,
      this.materials.white,
      [x, y - height / 2, z - 0.04]
    );

    for (const side of [-1, 1]) {
      this.addBox(
        group,
        thickness,
        height,
        0.16,
        this.materials.white,
        [x + side * width / 2, y, z - 0.04]
      );
    }

    // Central window divider.
    this.addBox(
      group,
      0.055,
      height,
      0.18,
      this.materials.frame,
      [x, y, z - 0.06]
    );

    parent.add(group);

    return group;
  }

  /**
   * Balcony with a floor and metal railing.
   */
  addBalcony(parent, options = {}) {
    const width = options.width || 3;
    const depth = options.depth || 0.9;
    const x = options.x || 0;
    const y = options.y || 4;
    const z = options.z ?? -2.55;

    const group = new THREE.Group();
    group.name = 'BuildingBalcony';

    this.addBox(
      group,
      width,
      0.16,
      depth,
      this.materials.concrete,
      [x, y, z]
    );

    const railingHeight = 0.95;
    const frontZ = z - depth / 2;

    this.addBox(
      group,
      width,
      0.09,
      0.09,
      this.materials.metal,
      [x, y + railingHeight, frontZ]
    );

    for (const side of [-1, 1]) {
      this.addBox(
        group,
        0.09,
        railingHeight,
        0.09,
        this.materials.metal,
        [
          x + side * width / 2,
          y + railingHeight / 2,
          frontZ
        ]
      );
    }

    const bars = 8;

    for (let i = 1; i < bars; i++) {
      const barX = x - width / 2 + width * i / bars;

      this.addBox(
        group,
        0.035,
        railingHeight,
        0.035,
        this.materials.metal,
        [barX, y + railingHeight / 2, frontZ]
      );
    }

    parent.add(group);

    return group;
  }

  /**
   * Flat roof with a raised parapet.
   */
  addFlatRoof(parent, options = {}) {
    const width = options.width || 12;
    const depth = options.depth || 10;
    const y = options.y || 8;
    const z = options.z || 0;

    const group = new THREE.Group();
    group.name = 'FlatRoof';

    this.addBox(
      group,
      width + 0.35,
      0.22,
      depth + 0.35,
      this.materials.roof,
      [0, y, z]
    );

    const parapet = 0.35;

    this.addBox(
      group,
      width,
      parapet,
      0.18,
      this.materials.concrete,
      [0, y + 0.2, z - depth / 2]
    );

    this.addBox(
      group,
      width,
      parapet,
      0.18,
      this.materials.concrete,
      [0, y + 0.2, z + depth / 2]
    );

    this.addBox(
      group,
      0.18,
      parapet,
      depth,
      this.materials.concrete,
      [-width / 2, y + 0.2, z]
    );

    this.addBox(
      group,
      0.18,
      parapet,
      depth,
      this.materials.concrete,
      [width / 2, y + 0.2, z]
    );

    parent.add(group);

    return group;
  }

  /**
   * Kenyan-style shop sign.
   */
  addShopSign(parent, options = {}) {
    const width = options.width || 4;
    const height = options.height || 0.85;
    const text = options.text || 'LOCAL SHOP';
    const color = options.color || '#6821A2';

    const group = new THREE.Group();
    group.name = 'ShopSign';

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;

    const context = canvas.getContext('2d');

    context.fillStyle = color;
    context.fillRect(0, 0, 1024, 256);

    context.strokeStyle = '#F5C52F';
    context.lineWidth = 14;
    context.strokeRect(7, 7, 1010, 242);

    context.fillStyle = '#FFFFFF';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = 'bold 92px Arial';

    let label = text.toUpperCase();

    while (
      context.measureText(label).width > 920 &&
      context.font !== 'bold 42px Arial'
    ) {
      const size = Math.max(
        42,
        Number(context.font.match(/\d+/)?.[0] || 92) - 5
      );

      context.font = `bold ${size}px Arial`;

      if (size === 42) break;
    }

    context.fillText(label, 512, 130, 920);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.DoubleSide
    });

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, 0.16),
      this.materials.frame
    );

    sign.position.y = options.y || 3;
    sign.position.z = options.z ?? -2.2;

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(width - 0.12, height - 0.12),
      material
    );

    face.position.z = -0.09;

    sign.add(face);

    sign.userData.ownedTexture = texture;
    sign.userData.ownedMaterial = material;

    group.add(sign);
    parent.add(group);

    return group;
  }

  /**
   * Wall-mounted air conditioning unit.
   */
  addAirConditioner(parent, options = {}) {
    const x = options.x || 2;
    const y = options.y || 3.7;
    const z = options.z ?? -2.1;

    const group = new THREE.Group();
    group.name = 'AirConditioner';

    this.addBox(
      group,
      0.95,
      0.5,
      0.45,
      this.materials.white,
      [x, y, z]
    );

    this.addBox(
      group,
      0.65,
      0.07,
      0.05,
      this.materials.frame,
      [x, y - 0.12, z - 0.24]
    );

    parent.add(group);

    return group;
  }

  /**
   * Exterior entrance lighting.
   */
  addExteriorLight(parent, options = {}) {
    const x = options.x || 0;
    const y = options.y || 3.1;
    const z = options.z ?? -2.35;

    const group = new THREE.Group();
    group.name = 'ExteriorLight';

    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.14, 0.22),
      this.materials.frame
    );

    housing.position.set(x, y, z);

    group.add(housing);

    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.035, 0.1),
      this.materials.warmLight
    );

    lamp.position.set(x, y - 0.1, z - 0.02);

    group.add(lamp);

    const light = new THREE.PointLight(
      '#FFD58A',
      1.1,
      7
    );

    light.position.set(x, y - 0.25, z - 0.2);

    group.add(light);

    parent.add(group);

    return group;
  }

  /**
   * Build a complete detailed two-storey shop.
   */
  createDetailedShop(options = {}) {
    const width = options.width || 10;
    const height = options.height || 7;
    const depth = options.depth || 8;

    const group = this.createGroup(
      options.name || 'KenyanDetailedShop'
    );

    const wallMaterial = new THREE.MeshStandardMaterial({
      color: options.wallColor || this.options.wallColor,
      roughness: 0.85
    });

    group.userData.ownedMaterials = [wallMaterial];

    // Main building shell.
    this.addBox(
      group,
      width,
      height,
      depth,
      wallMaterial,
      [0, height / 2, 0]
    );

    // Ground-floor glass storefront.
    this.addShopfront(group, {
      width: width * 0.72,
      height: 2.65,
      z: -depth / 2 - 0.09
    });

    // Entrance.
    this.addDoor(group, {
      width: 1.05,
      height: 2.25,
      x: width * 0.34,
      z: -depth / 2 - 0.2
    });

    // Upper windows.
    const windowY = 5.2;

    this.addWindow(group, {
      x: -width * 0.28,
      y: windowY,
      z: -depth / 2 - 0.12,
      width: 1.5,
      height: 1.35
    });

    this.addWindow(group, {
      x: width * 0.1,
      y: windowY,
      z: -depth / 2 - 0.12,
      width: 1.5,
      height: 1.35
    });

    // Balcony.
    this.addBalcony(group, {
      x: -width * 0.08,
      y: 4.1,
      z: -depth / 2 - 0.65,
      width: width * 0.72
    });

    // Roof.
    this.addFlatRoof(group, {
      width,
      depth,
      y: height
    });

    // Shop sign.
    this.addShopSign(group, {
      text: options.shopName || 'NAIROBI STORES',
      width: width * 0.72,
      height: 0.8,
      y: 3.15,
      z: -depth / 2 - 0.2,
      color: options.signColor || '#6821A2'
    });

    // Exterior lights.
    this.addExteriorLight(group, {
      x: -width * 0.32,
      y: 3.2,
      z: -depth / 2 - 0.35
    });

    this.addExteriorLight(group, {
      x: width * 0.32,
      y: 3.2,
      z: -depth / 2 - 0.35
    });

    // Air conditioner.
    this.addAirConditioner(group, {
      x: width * 0.37,
      y: 4.5,
      z: -depth / 2 - 0.2
    });

    group.position.set(
      options.x || 0,
      options.y || 0,
      options.z || 0
    );

    return group;
  }

  /**
   * Build a small Kenyan roadside kiosk.
   */
  createKiosk(options = {}) {
    const group = this.createGroup('KenyanRoadsideKiosk');

    const width = options.width || 4;
    const height = options.height || 3;
    const depth = options.depth || 3.5;

    const wall = new THREE.MeshStandardMaterial({
      color: options.wallColor || '#C58D58',
      roughness: 0.9
    });

    group.userData.ownedMaterials = [wall];

    this.addBox(
      group,
      width,
      height,
      depth,
      wall,
      [0, height / 2, 0]
    );

    // Serving window.
    this.addBox(
      group,
      width * 0.65,
      0.9,
      0.12,
      this.materials.darkGlass,
      [0, 2, -depth / 2 - 0.08]
    );

    // Serving counter.
    this.addBox(
      group,
      width * 0.8,
      0.18,
      0.6,
      this.materials.wood,
      [0, 1.4, -depth / 2 - 0.3]
    );

    // Metal roof.
    this.addBox(
      group,
      width + 0.55,
      0.18,
      depth + 0.55,
      this.materials.redRoof,
      [0, height + 0.12, 0]
    );

    this.addShopSign(group, {
      text: options.shopName || 'MAMA NGINA SHOP',
      width: width * 0.95,
      height: 0.55,
      y: 2.85,
      z: -depth / 2 - 0.16,
      color: '#08783B'
    });

    group.position.set(
      options.x || 0,
      options.y || 0,
      options.z || 0
    );

    return group;
  }

  /**
   * Build a taller urban apartment block.
   */
  createApartmentBlock(options = {}) {
    const group = this.createGroup('NairobiApartmentBlock');

    const width = options.width || 14;
    const depth = options.depth || 12;
    const floors = options.floors || 4;
    const floorHeight = 3.1;
    const height = floors * floorHeight;

    const wall = new THREE.MeshStandardMaterial({
      color: options.wallColor || '#C6BBA8',
      roughness: 0.9
    });

    group.userData.ownedMaterials = [wall];

    this.addBox(
      group,
      width,
      height,
      depth,
      wall,
      [0, height / 2, 0]
    );

    for (let floor = 0; floor < floors; floor++) {
      const y = 1.8 + floor * floorHeight;

      for (let column = 0; column < 4; column++) {
        const x = -width * 0.36 + column * width * 0.24;

        this.addWindow(group, {
          x,
          y,
          z: -depth / 2 - 0.12,
          width: 1.5,
          height: 1.35
        });
      }

      if (floor > 0) {
        this.addBalcony(group, {
          x: 0,
          y: floor * floorHeight - 0.2,
          z: -depth / 2 - 0.6,
          width: width * 0.85,
          depth: 0.9
        });
      }
    }

    this.addFlatRoof(group, {
      width,
      depth,
      y: height
    });

    group.position.set(
      options.x || 0,
      options.y || 0,
      options.z || 0
    );

    return group;
  }

  /**
   * Add an array of buildings to a town.
   */
  createShoppingStreet(options = {}) {
    const group = this.createGroup('KenyanShoppingStreet');

    const spacing = options.spacing || 13;
    const count = options.count || 6;

    const shopNames = [
      'NAIROBI STORES',
      'MAMA MB0GA',
      'SAFARI SHOP',
      'FRESH MART',
      'BARAKA SUPPLIES',
      'CITY FASHIONS'
    ];

    const signColors = [
      '#6821A2',
      '#08783B',
      '#D05C25',
      '#1759A6'
    ];

    for (let i = 0; i < count; i++) {
      const shop = this.createDetailedShop({
        name: `ShoppingStreetShop-${i + 1}`,
        shopName: shopNames[i % shopNames.length],
        signColor: signColors[i % signColors.length],
        x: i * spacing,
        z: 0,
        width: 10,
        height: 7,
        depth: 8
      });

      group.add(shop);
    }

    return group;
  }

  /**
   * Remove a generated building group.
   */
  removeGroup(group) {
    this.ensureAvailable();

    if (!this.createdGroups.has(group)) {
      return false;
    }

    group.traverse(object => {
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

    group.userData.ownedMaterials?.forEach(
      material => material.dispose()
    );

    group.removeFromParent();
    this.createdGroups.delete(group);

    return true;
  }

  /**
   * Dispose all generated building assets.
   */
  dispose() {
    if (this.disposed) return;

    for (const group of this.createdGroups) {
      group.traverse(object => {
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

      group.userData.ownedMaterials?.forEach(
        material => material.dispose()
      );

      group.removeFromParent();
    }

    this.createdGroups.clear();

    Object.values(this.materials).forEach(
      material => material.dispose()
    );

    this.disposed = true;
  }
}

export default BuildingDetails;
