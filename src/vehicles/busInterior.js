
import * as THREE from 'three';

/**
 * Kenya Bus Simulator
 * 3D Bus Interior Builder
 *
 * Builds a reusable interior for city buses,
 * matatus and long-distance coaches.
 *
 * Vehicle front faces local negative Z.
 */
export class BusInterior {
  constructor(options = {}) {
    this.options = {
      type: 'city',
      passengerRows: 7,
      seatsPerRow: 2,
      seatSpacing: 2.1,
      aisleWidth: 0.9,
      bodyWidth: 4.2,
      bodyLength: 15,
      bodyHeight: 3.2,
      seatColor: 0x542080,
      trimColor: 0xf0b429,
      floorColor: 0x25232c,
      dashboardColor: 0x17151e,
      ...options
    };

    this.group = new THREE.Group();
    this.group.name = 'KenyaBusInterior';

    this.materials = {};
    this.disposables = new Set();

    this.initializeMaterials();
    this.build();
  }

  initializeMaterials() {
    this.materials.floor = this.createMaterial(
      this.options.floorColor,
      0.9
    );

    this.materials.seat = this.createMaterial(
      this.options.seatColor,
      0.8
    );

    this.materials.seatTrim = this.createMaterial(
      this.options.trimColor,
      0.65
    );

    this.materials.dashboard = this.createMaterial(
      this.options.dashboardColor,
      0.45
    );

    this.materials.metal = this.createMaterial(
      0x858b98,
      0.35,
      0.75
    );

    this.materials.black = this.createMaterial(
      0x08090d,
      0.8
    );

    this.materials.glass = new THREE.MeshStandardMaterial({
      color: 0x8dc8e8,
      roughness: 0.12,
      metalness: 0.15,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide
    });

    this.materials.light = new THREE.MeshStandardMaterial({
      color: 0xffe5ad,
      emissive: 0xffc766,
      emissiveIntensity: 1.4,
      roughness: 0.3
    });

    this.materials.screen = new THREE.MeshStandardMaterial({
      color: 0x152a3c,
      emissive: 0x0c3855,
      emissiveIntensity: 0.7,
      roughness: 0.25
    });

    this.materials.rubber = this.createMaterial(
      0x171717,
      0.95
    );
  }

  createMaterial(color, roughness = 0.7, metalness = 0) {
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness
    });

    this.disposables.add(material);

    return material;
  }

  createBox(name, size, position, material, options = {}) {
    const geometry = new THREE.BoxGeometry(
      size[0],
      size[1],
      size[2]
    );

    this.disposables.add(geometry);

    const mesh = new THREE.Mesh(geometry, material);

    mesh.name = name;
    mesh.position.set(
      position[0],
      position[1],
      position[2]
    );

    mesh.castShadow = options.castShadow ?? true;
    mesh.receiveShadow = options.receiveShadow ?? true;

    this.group.add(mesh);

    return mesh;
  }

  createCylinder(
    name,
    radiusTop,
    radiusBottom,
    height,
    position,
    material,
    rotation = [0, 0, 0]
  ) {
    const geometry = new THREE.CylinderGeometry(
      radiusTop,
      radiusBottom,
      height,
      16
    );

    this.disposables.add(geometry);

    const mesh = new THREE.Mesh(geometry, material);

    mesh.name = name;
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);

    mesh.castShadow = true;
    this.group.add(mesh);

    return mesh;
  }

  createSphere(name, radius, position, material) {
    const geometry = new THREE.SphereGeometry(
      radius,
      16,
      12
    );

    this.disposables.add(geometry);

    const mesh = new THREE.Mesh(geometry, material);

    mesh.name = name;
    mesh.position.set(...position);

    this.group.add(mesh);

    return mesh;
  }

  build() {
    this.createFloor();
    this.createInteriorWalls();
    this.createWindows();
    this.createDriverCabin();
    this.createPassengerSeats();
    this.createOverheadInterior();
    this.createLighting();
    this.createEntrance();
  }

  /**
   * Interior floor.
   */
  createFloor() {
    const length = this.options.bodyLength - 1.2;
    const width = this.options.bodyWidth - 0.35;

    this.createBox(
      'InteriorFloor',
      [width, 0.12, length],
      [0, 0.95, 0],
      this.materials.floor
    );

    // Raised centre aisle.
    this.createBox(
      'CentreAisle',
      [this.options.aisleWidth, 0.025, length - 1],
      [0, 1.025, 0.25],
      this.materials.rubber
    );

    // Decorative floor strips.
    for (let i = 0; i < 5; i++) {
      const z = -5.8 + i * 2.7;

      this.createBox(
        `FloorGripStrip_${i}`,
        [this.options.bodyWidth - 0.55, 0.025, 0.06],
        [0, 1.035, z],
        this.materials.metal
      );
    }
  }

  /**
   * Side walls and front/rear interior panels.
   */
  createInteriorWalls() {
    const halfWidth = this.options.bodyWidth / 2;
    const length = this.options.bodyLength;

    this.createBox(
      'LeftInteriorWall',
      [0.12, 1.9, length - 0.6],
      [-halfWidth + 0.12, 2.0, 0],
      this.materials.dashboard
    );

    this.createBox(
      'RightInteriorWall',
      [0.12, 1.9, length - 0.6],
      [halfWidth - 0.12, 2.0, 0],
      this.materials.dashboard
    );

    this.createBox(
      'RearInteriorPanel',
      [this.options.bodyWidth - 0.3, 1.9, 0.12],
      [0, 2.0, length / 2 - 0.3],
      this.materials.dashboard
    );
  }

  /**
   * Side windows.
   *
   * These are stylized transparent interior window panels.
   */
  createWindows() {
    const halfWidth = this.options.bodyWidth / 2;
    const windowHeight = 0.85;
    const windowWidth = 1.35;
    const startZ = -5.7;

    for (let i = 0; i < 7; i++) {
      const z = startZ + i * 1.65;

      for (const side of [-1, 1]) {
        const window = new THREE.Mesh(
          new THREE.BoxGeometry(
            0.045,
            windowHeight,
            windowWidth
          ),
          this.materials.glass
        );

        window.name = `InteriorWindow_${side}_${i}`;

        window.position.set(
          side * (halfWidth - 0.17),
          2.35,
          z
        );

        this.group.add(window);
        this.disposables.add(window.geometry);
      }
    }
  }

  /**
   * Driver's area.
   */
  createDriverCabin() {
    // Driver seat.
    this.createSeat(
      'DriverSeat',
      -0.9,
      -5.3,
      1.05,
      0.82
    );

    // Driver's dashboard.
    this.createBox(
      'DriverDashboard',
      [2.7, 0.5, 0.85],
      [0, 1.65, -6.35],
      this.materials.dashboard
    );

    // Instrument display.
    this.createBox(
      'InstrumentDisplay',
      [0.85, 0.38, 0.045],
      [0, 1.95, -6.72],
      this.materials.screen
    );

    // Steering column.
    this.createCylinder(
      'SteeringColumn',
      0.09,
      0.09,
      0.65,
      [-0.9, 1.85, -6.1],
      this.materials.metal,
      [Math.PI / 3, 0, 0]
    );

    // Steering wheel.
    const wheelGeometry = new THREE.TorusGeometry(
      0.34,
      0.045,
      10,
      32
    );

    this.disposables.add(wheelGeometry);

    const steeringWheel = new THREE.Mesh(
      wheelGeometry,
      this.materials.black
    );

    steeringWheel.name = 'SteeringWheel';
    steeringWheel.position.set(-0.9, 2.1, -6.0);
    steeringWheel.rotation.x = Math.PI / 2.6;

    this.group.add(steeringWheel);

    // Steering wheel centre.
    this.createCylinder(
      'SteeringWheelHub',
      0.09,
      0.09,
      0.08,
      [-0.9, 2.1, -6.0],
      this.materials.metal,
      [Math.PI / 2, 0, 0]
    );

    // Gear lever.
    this.createCylinder(
      'GearLever',
      0.045,
      0.045,
      0.55,
      [0.35, 1.55, -5.5],
      this.materials.metal
    );

    this.createSphere(
      'GearKnob',
      0.11,
      [0.35, 1.83, -5.5],
      this.materials.black
    );

    // Driver partition.
    this.createBox(
      'DriverPartition',
      [0.08, 1.35, 2.3],
      [0.95, 1.75, -5.3],
      this.materials.metal
    );
  }

  /**
   * Create a detailed passenger seat.
   */
  createSeat(name, x, z, width = 0.75, height = 0.9) {
    const seat = new THREE.Group();
    seat.name = name;

    const baseGeometry = new THREE.BoxGeometry(
      width,
      0.18,
      0.68
    );

    const base = new THREE.Mesh(
      baseGeometry,
      this.materials.seat
    );

    base.position.y = 0.52;
    base.castShadow = true;

    seat.add(base);
    this.disposables.add(baseGeometry);

    const backGeometry = new THREE.BoxGeometry(
      width,
      height,
      0.16
    );

    const back = new THREE.Mesh(
      backGeometry,
      this.materials.seat
    );

    back.position.set(0, 1.0, 0.26);
    back.rotation.x = -0.08;

    seat.add(back);
    this.disposables.add(backGeometry);

    // Headrest.
    const headrest = new THREE.Mesh(
      new THREE.BoxGeometry(
        width * 0.68,
        0.24,
        0.16
      ),
      this.materials.seatTrim
    );

    headrest.position.set(
      0,
      1.65,
      0.27
    );

    seat.add(headrest);
    this.disposables.add(headrest.geometry);

    // Seat cushion trim.
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(
        width * 0.92,
        0.035,
        0.55
      ),
      this.materials.seatTrim
    );

    trim.position.set(0, 0.62, 0);

    seat.add(trim);
    this.disposables.add(trim.geometry);

    // Seat support.
    const support = new THREE.Mesh(
      new THREE.BoxGeometry(
        width * 0.72,
        0.38,
        0.1
      ),
      this.materials.metal
    );

    support.position.set(0, 0.27, 0.2);

    seat.add(support);
    this.disposables.add(support.geometry);

    seat.position.set(x, 1.08, z);

    this.group.add(seat);

    return seat;
  }

  /**
   * Arrange passenger seats in rows.
   */
  createPassengerSeats() {
    const rows = this.options.passengerRows;
    const spacing = this.options.seatSpacing;
    const halfWidth = this.options.bodyWidth / 2;

    const sideOffset = this.options.aisleWidth / 2 + 0.58;

    for (let row = 0; row < rows; row++) {
      const z = -3.5 + row * spacing;

      if (z > this.options.bodyLength / 2 - 2) {
        break;
      }

      // Left passenger seat.
      this.createSeat(
        `LeftPassengerSeat_${row}`,
        -sideOffset,
        z
      );

      // Right passenger seat.
      this.createSeat(
        `RightPassengerSeat_${row}`,
        sideOffset,
        z
      );
    }

    // Additional matatu bench-style seating.
    if (this.options.type === 'matatu') {
      this.createBox(
        'RearBench',
        [this.options.bodyWidth - 0.65, 0.2, 0.85],
        [0, 1.65, 5.8],
        this.materials.seat
      );

      this.createBox(
        'RearBenchBack',
        [this.options.bodyWidth - 0.65, 0.9, 0.18],
        [0, 2.15, 6.1],
        this.materials.seat
      );
    }
  }

  /**
   * Overhead panels and luggage shelves.
   */
  createOverheadInterior() {
    const halfWidth = this.options.bodyWidth / 2;

    this.createBox(
      'InteriorCeiling',
      [this.options.bodyWidth - 0.2, 0.12, this.options.bodyLength - 0.5],
      [0, 3.0, 0],
      this.materials.dashboard
    );

    for (const side of [-1, 1]) {
      this.createBox(
        `LuggageShelf_${side}`,
        [0.55, 0.12, this.options.bodyLength - 2],
        [side * (halfWidth - 0.5), 2.85, 0.2],
        this.materials.metal
      );

      this.createBox(
        `ShelfTrim_${side}`,
        [0.04, 0.09, this.options.bodyLength - 2],
        [side * (halfWidth - 0.22), 2.91, 0.2],
        this.materials.seatTrim
      );
    }
  }

  /**
   * Interior ceiling lights.
   */
  createLighting() {
    const lightPositions = [-5, -2, 1, 4, 6];

    lightPositions.forEach((z, index) => {
      const fixture = this.createBox(
        `CeilingLightFixture_${index}`,
        [0.45, 0.07, 0.28],
        [0, 2.9, z],
        this.materials.light
      );

      fixture.castShadow = false;
    });

    const cabinLight = new THREE.PointLight(
      0xffe6b0,
      1.2,
      12
    );

    cabinLight.position.set(0, 2.65, 0);
    cabinLight.name = 'InteriorCabinLight';

    this.group.add(cabinLight);
    this.disposables.add(cabinLight);
  }

  /**
   * Entrance steps near the front passenger door.
   */
  createEntrance() {
    for (let i = 0; i < 3; i++) {
      this.createBox(
        `EntranceStep_${i}`,
        [0.9, 0.16, 0.48],
        [
          this.options.bodyWidth / 2 - 0.55,
          1.05 + i * 0.18,
          -5.8 + i * 0.38
        ],
        this.materials.metal
      );
    }
  }

  /**
   * Change the interior seat color.
   */
  setSeatColor(color) {
    this.materials.seat.color.set(color);
    this.materials.seatTrim.color.set(color);
  }

  /**
   * Change the interior trim color.
   */
  setTrimColor(color) {
    this.materials.seatTrim.color.set(color);
  }

  /**
   * Add the interior to a vehicle group.
   */
  attachTo(vehicle) {
    if (!vehicle || !vehicle.isObject3D) {
      throw new Error(
        'A valid Three.js vehicle group is required.'
      );
    }

    vehicle.add(this.group);

    return this.group;
  }

  /**
   * Remove interior from its current vehicle.
   */
  detach() {
    this.group.removeFromParent();
  }

  /**
   * Clean up geometries and materials.
   */
  dispose() {
    this.detach();

    this.group.traverse(object => {
      if (object.geometry) {
        object.geometry.dispose();
      }
    });

    this.disposables.forEach(resource => {
      resource.dispose();
    });

    this.disposables.clear();
    this.group.clear();
  }
}

export default BusInterior;
