
import * as THREE from 'three';

/**
 * Kenya Bus Simulator - Bus Models
 *
 * Creates original stylized 3D bus and matatu models.
 * These are fictional starter designs, not exact replicas
 * of real operators or copyrighted vehicle artwork.
 */
export class BusModels {
  constructor(options = {}) {
    this.options = {
      defaultColor: 0x7027d9,
      windowColor: 0x182a3b,
      wheelColor: 0x171717,
      detailColor: 0xe9d9ff,
      ...options
    };

    this.materials = this.createMaterials();
    this.createdVehicles = [];
  }

  /**
   * Shared materials.
   */
  createMaterials() {
    return {
      purple: new THREE.MeshStandardMaterial({
        color: 0x7027d9,
        metalness: 0.3,
        roughness: 0.45
      }),

      red: new THREE.MeshStandardMaterial({
        color: 0xd92b35,
        metalness: 0.25,
        roughness: 0.5
      }),

      blue: new THREE.MeshStandardMaterial({
        color: 0x176bd1,
        metalness: 0.3,
        roughness: 0.45
      }),

      white: new THREE.MeshStandardMaterial({
        color: 0xf0eee8,
        metalness: 0.2,
        roughness: 0.5
      }),

      black: new THREE.MeshStandardMaterial({
        color: 0x151515,
        roughness: 0.85
      }),

      glass: new THREE.MeshStandardMaterial({
        color: 0x172b40,
        metalness: 0.25,
        roughness: 0.2
      }),

      chrome: new THREE.MeshStandardMaterial({
        color: 0xc6cbd2,
        metalness: 0.85,
        roughness: 0.25
      }),

      rubber: new THREE.MeshStandardMaterial({
        color: 0x111111,
        roughness: 1
      }),

      headlight: new THREE.MeshStandardMaterial({
        color: 0xfff1c2,
        emissive: 0xffc45c,
        emissiveIntensity: 0.8
      }),

      taillight: new THREE.MeshStandardMaterial({
        color: 0xff2525,
        emissive: 0xc90000,
        emissiveIntensity: 0.5
      }),

      interior: new THREE.MeshStandardMaterial({
        color: 0x30313a,
        roughness: 0.9
      }),

      seat: new THREE.MeshStandardMaterial({
        color: 0x8c276e,
        roughness: 0.8
      })
    };
  }

  /**
   * Make a reusable box component.
   */
  createBox(
    width,
    height,
    depth,
    material,
    position = [0, 0, 0]
  ) {
    const geometry = new THREE.BoxGeometry(
      width,
      height,
      depth
    );

    const mesh = new THREE.Mesh(
      geometry,
      material
    );

    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    return mesh;
  }

  /**
   * Create a cylindrical wheel.
   */
  createWheel(radius = 0.48, width = 0.32) {
    const group = new THREE.Group();

    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(
        radius,
        radius,
        width,
        24
      ),
      this.materials.rubber
    );

    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(
        radius * 0.53,
        radius * 0.53,
        width + 0.025,
        20
      ),
      this.materials.chrome
    );

    rim.rotation.z = Math.PI / 2;

    group.add(tire, rim);

    return group;
  }

  /**
   * Add four wheels to a vehicle.
   */
  addWheels(group, width, length, radius = 0.48) {
    const x = width / 2 + 0.02;
    const frontZ = -length * 0.29;
    const rearZ = length * 0.3;

    const positions = [
      [x, radius, frontZ],
      [-x, radius, frontZ],
      [x, radius, rearZ],
      [-x, radius, rearZ]
    ];

    positions.forEach(position => {
      const wheel = this.createWheel(radius);
      wheel.position.set(...position);
      group.add(wheel);
    });
  }

  /**
   * Add side windows.
   */
  addSideWindows(
    group,
    width,
    length,
    height,
    count = 7,
    startZ = -0.2
  ) {
    const windowWidth = length * 0.075;
    const windowHeight = height * 0.3;
    const spacing = (length * 0.78) / count;

    for (let side of [-1, 1]) {
      for (let i = 0; i < count; i++) {
        const z = startZ +
          (i - (count - 1) / 2) * spacing;

        const window = this.createBox(
          0.035,
          windowHeight,
          windowWidth,
          this.materials.glass,
          [
            side * (width / 2 + 0.018),
            height * 0.62,
            z
          ]
        );

        group.add(window);
      }
    }
  }

  /**
   * Add front and rear windshields.
   */
  addWindshields(group, width, height, length) {
    const front = this.createBox(
      width * 0.76,
      height * 0.27,
      0.04,
      this.materials.glass,
      [0, height * 0.68, -length / 2 - 0.025]
    );

    const rear = this.createBox(
      width * 0.76,
      height * 0.25,
      0.04,
      this.materials.glass,
      [0, height * 0.67, length / 2 + 0.025]
    );

    group.add(front, rear);
  }

  /**
   * Add lights to the front and rear.
   */
  addVehicleLights(group, width, height, length) {
    const frontZ = -length / 2 - 0.04;
    const rearZ = length / 2 + 0.04;

    [-1, 1].forEach(side => {
      const headlight = this.createBox(
        0.24,
        0.15,
        0.07,
        this.materials.headlight,
        [side * width * 0.34, height * 0.35, frontZ]
      );

      const taillight = this.createBox(
        0.2,
        0.25,
        0.07,
        this.materials.taillight,
        [side * width * 0.35, height * 0.4, rearZ]
      );

      group.add(headlight, taillight);
    });
  }

  /**
   * Add a simple passenger interior.
   */
  addInterior(group, width, height, length) {
    const floor = this.createBox(
      width * 0.82,
      0.12,
      length * 0.84,
      this.materials.interior,
      [0, 0.55, 0]
    );

    group.add(floor);

    const seatCount = Math.max(
      3,
      Math.floor(length / 1.3)
    );

    for (let i = 0; i < seatCount; i++) {
      const z = -length * 0.35 + i * 1.15;

      [-1, 1].forEach(side => {
        const seat = this.createBox(
          width * 0.27,
          0.65,
          0.75,
          this.materials.seat,
          [side * width * 0.22, 1.05, z]
        );

        group.add(seat);
      });
    }
  }

  /**
   * Create a basic vehicle body.
   */
  createVehicleBody(config = {}) {
    const width = config.width ?? 2.7;
    const height = config.height ?? 3.3;
    const length = config.length ?? 10;

    const group = new THREE.Group();

    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: config.color ?? this.options.defaultColor,
      metalness: 0.3,
      roughness: 0.45
    });

    const lowerBody = this.createBox(
      width,
      height * 0.65,
      length,
      bodyMaterial,
      [0, height * 0.38, 0]
    );

    const upperBody = this.createBox(
      width * 0.94,
      height * 0.32,
      length * 0.92,
      bodyMaterial,
      [0, height * 0.86, 0]
    );

    group.add(lowerBody, upperBody);

    this.addSideWindows(
      group,
      width,
      length,
      height,
      config.windowCount ?? 7
    );

    this.addWindshields(
      group,
      width,
      height,
      length
    );

    this.addVehicleLights(
      group,
      width,
      height,
      length
    );

    this.addWheels(
      group,
      width,
      length,
      config.wheelRadius ?? 0.48
    );

    if (config.interior !== false) {
      this.addInterior(group, width, height, length);
    }

    group.userData.vehicleType =
      config.type ?? 'custom';

    group.userData.vehicleName =
      config.name ?? 'Kenyan Bus';

    group.userData.dimensions = {
      width,
      height,
      length
    };

    group.userData.paintColor =
      config.color ?? this.options.defaultColor;

    this.createdVehicles.push(group);

    return group;
  }

  /**
   * Standard city bus.
   */
  createCityBus(color = 0x7027d9) {
    return this.createVehicleBody({
      name: 'Nairobi City Bus',
      type: 'city-bus',
      width: 2.7,
      height: 3.4,
      length: 10,
      color,
      windowCount: 7
    });
  }

  /**
   * Long-distance intercity coach.
   */
  createLuxuryCoach(color = 0x176bd1) {
    return this.createVehicleBody({
      name: 'Luxury Highway Coach',
      type: 'luxury-coach',
      width: 2.9,
      height: 3.7,
      length: 13,
      color,
      windowCount: 9,
      wheelRadius: 0.55
    });
  }

  /**
   * Matatu-style minibus.
   */
  createMatatu(color = 0xd92b35) {
    return this.createVehicleBody({
      name: 'Kenyan Matatu',
      type: 'matatu',
      width: 2.25,
      height: 2.8,
      length: 5.8,
      color,
      windowCount: 5,
      wheelRadius: 0.4
    });
  }

  /**
   * Create a smaller shuttle bus.
   */
  createShuttle(color = 0xf0eee8) {
    return this.createVehicleBody({
      name: 'Passenger Shuttle',
      type: 'shuttle',
      width: 2.35,
      height: 2.9,
      length: 6.8,
      color,
      windowCount: 5,
      wheelRadius: 0.42
    });
  }

  /**
   * Add a decorative stripe along the sides.
   */
  addSideStripe(
    vehicle,
    color = 0xffd700,
    height = 1.15
  ) {
    if (!vehicle || !vehicle.userData.dimensions) {
      return false;
    }

    const { width, length } = vehicle.userData.dimensions;

    const material = new THREE.MeshStandardMaterial({
      color,
      metalness: 0.35,
      roughness: 0.4
    });

    [-1, 1].forEach(side => {
      const stripe = this.createBox(
        0.045,
        0.12,
        length * 0.88,
        material,
        [side * (width / 2 + 0.035), height, 0]
      );

      vehicle.add(stripe);
    });

    return true;
  }

  /**
   * Add a decorative roof panel.
   */
  addRoofPanel(vehicle, color = 0x171717) {
    if (!vehicle || !vehicle.userData.dimensions) {
      return false;
    }

    const { width, height, length } =
      vehicle.userData.dimensions;

    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.5
    });

    const panel = this.createBox(
      width * 0.92,
      0.08,
      length * 0.9,
      material,
      [0, height * 1.03, 0]
    );

    vehicle.add(panel);

    return panel;
  }

  /**
   * Remove a generated vehicle from the tracking list.
   */
  removeVehicle(vehicle) {
    const index = this.createdVehicles.indexOf(vehicle);

    if (index === -1) {
      return false;
    }

    this.createdVehicles.splice(index, 1);

    this.disposeObject(vehicle);

    return true;
  }

  /**
   * Dispose of geometry and materials in an object tree.
   */
  disposeObject(object) {
    object.traverse(child => {
      if (child.geometry) {
        child.geometry.dispose();
      }

      if (child.material) {
        const materials = Array.isArray(child.material)
          ? child.material
          : [child.material];

        materials.forEach(material => {
          material.dispose();
        });
      }
    });
  }

  /**
   * Dispose of all vehicles and shared materials.
   */
  dispose() {
    this.createdVehicles.forEach(vehicle => {
      this.disposeObject(vehicle);
    });

    this.createdVehicles.length = 0;

    Object.values(this.materials).forEach(material => {
      material.dispose();
    });
  }
}

export default BusModels;
