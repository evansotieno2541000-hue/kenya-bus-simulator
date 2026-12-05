
/**
 * Kenya Bus Simulator
 * Traffic Vehicle Models
 *
 * Additional 3D road vehicles:
 * - Tuk-tuks
 * - Boda bodas
 * - Matatus
 * - Taxis
 * - Private cars
 * - Pickups
 * - Vans
 * - Delivery trucks
 * - Heavy lorries
 * - Police vehicles
 * - Ambulances
 * - School buses
 * - City buses
 * - Luxury coaches
 *
 * Original low-poly game models.
 */

import * as THREE from 'three';

export class TrafficVehicleModels {
  constructor(options = {}) {
    this.options = {
      wheelSegments: 12,
      detailLevel: 'medium',
      ...options
    };

    this.createdVehicles = new Set();
    this.disposed = false;

    this.materials = this.createMaterials();

    this.wheelGeometry = new THREE.CylinderGeometry(
      0.38,
      0.38,
      0.2,
      this.options.wheelSegments
    );

    this.hubGeometry = new THREE.CylinderGeometry(
      0.17,
      0.17,
      0.215,
      this.options.wheelSegments
    );
  }

  createMaterials() {
    const make = (color, options = {}) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.7,
        ...options
      });

    return {
      black: make('#151515', { roughness: 0.95 }),
      rubber: make('#202020', { roughness: 1 }),
      silver: make('#A7ADB2', { metalness: 0.7 }),
      white: make('#F0F0E8'),
      red: make('#D62828'),
      blue: make('#1558A6'),
      green: make('#14813E'),
      yellow: make('#F5C72D'),
      orange: make('#E87522'),
      purple: make('#7138A5'),
      darkBlue: make('#172D4D'),
      glass: make('#83B9D0', {
        transparent: true,
        opacity: 0.48,
        metalness: 0.15,
        roughness: 0.2
      }),
      headlight: make('#FFF0B4', {
        emissive: '#FFD36A',
        emissiveIntensity: 0.8
      }),
      taillight: make('#B41414', {
        emissive: '#A50000',
        emissiveIntensity: 0.6
      }),
      policeBlue: make('#164BDB', {
        emissive: '#103CC0',
        emissiveIntensity: 0.8
      }),
      policeRed: make('#E32222', {
        emissive: '#C80000',
        emissiveIntensity: 0.8
      })
    };
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error(
        'TrafficVehicleModels has been disposed.'
      );
    }
  }

  /**
   * Create a box mesh.
   */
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
   * Create a wheel and optional hub.
   * Vehicle front faces negative Z.
   */
  createWheel(parent, x, y, z, radius = 0.38) {
    const wheel = new THREE.Group();

    const tyre = new THREE.Mesh(
      this.wheelGeometry,
      this.materials.rubber
    );

    tyre.rotation.z = Math.PI / 2;
    tyre.scale.setScalar(radius / 0.38);
    wheel.add(tyre);

    const hub = new THREE.Mesh(
      this.hubGeometry,
      this.materials.silver
    );

    hub.rotation.z = Math.PI / 2;
    hub.scale.setScalar(radius / 0.38);
    wheel.add(hub);

    wheel.position.set(x, y, z);
    parent.add(wheel);

    return wheel;
  }

  /**
   * Add wheels to a normal four-wheel vehicle.
   */
  addFourWheels(parent, width, length, radius = 0.38) {
    const wheels = [];

    const x = width / 2 + 0.015;
    const frontZ = -length * 0.31;
    const rearZ = length * 0.31;

    for (const side of [-1, 1]) {
      wheels.push(
        this.createWheel(
          parent,
          side * x,
          radius,
          frontZ,
          radius
        )
      );

      wheels.push(
        this.createWheel(
          parent,
          side * x,
          radius,
          rearZ,
          radius
        )
      );
    }

    return wheels;
  }

  /**
   * Add windows to a vehicle.
   */
  addWindows(parent, width, height, length) {
    const glassHeight = height * 0.38;
    const glassY = height * 0.77;
    const glassWidth = width * 0.42;

    for (const side of [-1, 1]) {
      this.box(
        parent,
        0.035,
        glassHeight,
        glassWidth,
        this.materials.glass,
        [
          side * (width / 2 + 0.012),
          glassY,
          -length * 0.18
        ]
      );

      this.box(
        parent,
        0.035,
        glassHeight,
        glassWidth,
        this.materials.glass,
        [
          side * (width / 2 + 0.012),
          glassY,
          length * 0.18
        ]
      );
    }

    // Front windscreen.
    this.box(
      parent,
      width * 0.75,
      glassHeight,
      0.035,
      this.materials.glass,
      [0, glassY, -length / 2 - 0.012]
    );
  }

  /**
   * Add headlights and taillights.
   */
  addLights(parent, width, length) {
    for (const side of [-1, 1]) {
      const headlight = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.16, 0.07),
        this.materials.headlight
      );

      headlight.position.set(
        side * width * 0.32,
        0.82,
        -length / 2 - 0.04
      );

      parent.add(headlight);

      const taillight = new THREE.Mesh(
        new THREE.BoxGeometry(0.23, 0.2, 0.07),
        this.materials.taillight
      );

      taillight.position.set(
        side * width * 0.34,
        0.82,
        length / 2 + 0.04
      );

      parent.add(taillight);
    }
  }

  /**
   * Build a regular four-wheel vehicle.
   */
  createCar(config = {}) {
    const group = new THREE.Group();

    const width = config.width || 1.9;
    const length = config.length || 4.3;
    const height = config.height || 1.45;

    const paint = config.paint || this.materials.blue;

    this.box(
      group,
      width,
      height * 0.53,
      length,
      paint,
      [0, height * 0.42, 0]
    );

    this.box(
      group,
      width * 0.82,
      height * 0.53,
      length * 0.48,
      paint,
      [0, height * 0.85, 0.05]
    );

    this.addWindows(
      group,
      width * 0.82,
      height * 0.53,
      length * 0.48
    );

    this.addFourWheels(group, width, length, 0.34);
    this.addLights(group, width, length);

    return group;
  }

  /**
   * Create a tuk-tuk.
   */
  createTukTuk(config = {}) {
    const group = new THREE.Group();

    const paint = config.paint || this.materials.yellow;

    // Front motorcycle-style body.
    this.box(
      group,
      0.9,
      0.8,
      1.1,
      paint,
      [0, 0.95, -0.45]
    );

    // Rear passenger cabin.
    this.box(
      group,
      1.45,
      1.15,
      1.75,
      paint,
      [0, 1.1, 0.65]
    );

    // Roof.
    this.box(
      group,
      1.65,
      0.12,
      1.9,
      this.materials.black,
      [0, 1.95, 0.65]
    );

    // Passenger windows.
    for (const side of [-1, 1]) {
      this.box(
        group,
        0.035,
        0.65,
        1.1,
        this.materials.glass,
        [side * 0.73, 1.45, 0.65]
      );
    }

    // Front windshield.
    this.box(
      group,
      0.9,
      0.65,
      0.04,
      this.materials.glass,
      [0, 1.45, -0.99]
    );

    // Two rear wheels.
    this.createWheel(group, -0.77, 0.38, 1.05, 0.35);
    this.createWheel(group, 0.77, 0.38, 1.05, 0.35);

    // Single front wheel.
    this.createWheel(group, 0, 0.38, -0.9, 0.3);

    this.addLights(group, 1.4, 2.6);

    return group;
  }

  /**
   * Create a boda boda motorcycle.
   */
  createMotorcycle(config = {}) {
    const group = new THREE.Group();

    const paint = config.paint || this.materials.red;

    // Main frame.
    this.box(
      group,
      0.18,
      0.38,
      1.15,
      this.materials.black,
      [0, 0.83, 0]
    );

    // Fuel tank.
    this.box(
      group,
      0.52,
      0.4,
      0.55,
      paint,
      [0, 1.05, -0.12]
    );

    // Seat.
    this.box(
      group,
      0.45,
      0.12,
      0.7,
      this.materials.black,
      [0, 1.25, 0.35]
    );

    // Handlebars.
    this.box(
      group,
      0.95,
      0.08,
      0.09,
      this.materials.silver,
      [0, 1.32, -0.62]
    );

    // Rider silhouette.
    const rider = new THREE.Group();

    const riderBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.65, 0.25),
      this.materials.green
    );

    riderBody.position.y = 1.8;
    rider.add(riderBody);

    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10),
      this.materials.black
    );

    helmet.position.set(0, 2.25, -0.12);
    rider.add(helmet);

    group.add(rider);

    this.createWheel(group, 0, 0.36, -0.68, 0.36);
    this.createWheel(group, 0, 0.36, 0.65, 0.36);

    return group;
  }

  /**
   * Create a pickup truck.
   */
  createPickup(config = {}) {
    const group = new THREE.Group();

    const paint = config.paint || this.materials.white;

    this.box(
      group,
      2,
      0.8,
      4.5,
      paint,
      [0, 0.85, 0]
    );

    // Driver cabin.
    this.box(
      group,
      1.9,
      1.15,
      1.65,
      paint,
      [0, 1.65, -1.05]
    );

    this.box(
      group,
      1.7,
      0.7,
      1.2,
      this.materials.glass,
      [0, 1.75, -1.05]
    );

    // Cargo bed.
    this.box(
      group,
      1.85,
      0.55,
      2.0,
      this.materials.black,
      [0, 1.35, 1.2]
    );

    this.addFourWheels(group, 2, 4.5, 0.38);
    this.addLights(group, 2, 4.5);

    return group;
  }

  /**
   * Create a van.
   */
  createVan(config = {}) {
    const group = new THREE.Group();

    const paint = config.paint || this.materials.white;

    this.box(
      group,
      2.1,
      1.85,
      4.8,
      paint,
      [0, 1.15, 0]
    );

    this.box(
      group,
      1.8,
      0.85,
      0.035,
      this.materials.glass,
      [0, 1.75, -2.42]
    );

    for (const side of [-1, 1]) {
      this.box(
        group,
        0.035,
        0.75,
        1.05,
        this.materials.glass,
        [side * 1.06, 1.65, -1.0]
      );
    }

    this.addFourWheels(group, 2.1, 4.8, 0.4);
    this.addLights(group, 2.1, 4.8);

    return group;
  }

  /**
   * Create a matatu.
   */
  createMatatu(config = {}) {
    const group = this.createVan({
      paint: config.paint || this.materials.purple
    });

    // Roof rack.
    this.box(
      group,
      1.65,
      0.12,
      3.3,
      this.materials.black,
      [0, 2.2, 0]
    );

    // Decorative side stripe.
    this.box(
      group,
      0.04,
      0.18,
      3.8,
      this.materials.yellow,
      [-1.08, 1.05, 0]
    );

    this.box(
      group,
      0.04,
      0.18,
      3.8,
      this.materials.yellow,
      [1.08, 1.05, 0]
    );

    // Front bumper.
    this.box(
      group,
      2.15,
      0.15,
      0.16,
      this.materials.black,
      [0, 0.6, -2.45]
    );

    return group;
  }

  /**
   * Create a taxi.
   */
  createTaxi(config = {}) {
    const group = this.createCar({
      paint: config.paint || this.materials.white
    });

    // Taxi roof sign.
    this.box(
      group,
      0.75,
      0.18,
      0.32,
      this.materials.yellow,
      [0, 1.95, 0]
    );

    return group;
  }

  /**
   * Create a delivery truck or lorry.
   */
  createTruck(config = {}) {
    const group = new THREE.Group();

    const width = config.width || 2.5;
    const length = config.length || 7;
    const paint = config.paint || this.materials.white;

    // Cab.
    this.box(
      group,
      width,
      2.2,
      2.0,
      paint,
      [0, 1.35, -length / 2 + 1.1]
    );

    this.box(
      group,
      width * 0.75,
      0.9,
      0.05,
      this.materials.glass,
      [0, 1.85, -length / 2 + 0.07]
    );

    // Cargo body.
    this.box(
      group,
      width,
      2.5,
      length * 0.55,
      config.cargoMaterial || this.materials.blue,
      [0, 2.0, length * 0.16]
    );

    // Wheels: three axles.
    const x = width / 2 + 0.02;

    for (const side of [-1, 1]) {
      for (const z of [-length * 0.27, 0, length * 0.36]) {
        this.createWheel(group, side * x, 0.48, z, 0.48);
      }
    }

    this.addLights(group, width, length);

    return group;
  }

  /**
   * Create a police car.
   */
  createPoliceVehicle(config = {}) {
    const group = this.createCar({
      paint: this.materials.white
    });

    // Blue side markings.
    this.box(
      group,
      0.04,
      0.22,
      2.4,
      this.materials.blue,
      [-0.97, 0.9, 0]
    );

    this.box(
      group,
      0.04,
      0.22,
      2.4,
      this.materials.blue,
      [0.97, 0.9, 0]
    );

    // Emergency light bar.
    this.box(
      group,
      0.85,
      0.16,
      0.28,
      this.materials.black,
      [0, 1.72, 0]
    );

    this.box(
      group,
      0.35,
      0.15,
      0.25,
      this.materials.policeRed,
      [-0.22, 1.82, 0]
    );

    this.box(
      group,
      0.35,
      0.15,
      0.25,
      this.materials.policeBlue,
      [0.22, 1.82, 0]
    );

    return group;
  }

  /**
   * Create an ambulance.
   */
  createAmbulance(config = {}) {
    const group = this.createVan({
      paint: this.materials.white
    });

    // Red emergency stripe.
    this.box(
      group,
      0.04,
      0.2,
      3.8,
      this.materials.red,
      [-1.07, 1.05, 0]
    );

    this.box(
      group,
      0.04,
      0.2,
      3.8,
      this.materials.red,
      [1.07, 1.05, 0]
    );

    // Emergency roof lights.
    this.box(
      group,
      0.9,
      0.15,
      0.3,
      this.materials.policeRed,
      [0, 2.2, 0]
    );

    return group;
  }

  /**
   * Create a school bus.
   */
  createSchoolBus(config = {}) {
    const group = new THREE.Group();

    const width = 2.5;
    const length = 7;

    this.box(
      group,
      width,
      2.7,
      length,
      this.materials.yellow,
      [0, 1.8, 0]
    );

    this.addWindows(
      group,
      width,
      2.7,
      length
    );

    this.addFourWheels(
      group,
      width,
      length,
      0.48
    );

    this.addLights(group, width, length);

    return group;
  }

  /**
   * Create a city bus.
   */
  createCityBus(config = {}) {
    const group = new THREE.Group();

    const width = 2.6;
    const length = 10;

    this.box(
      group,
      width,
      3.0,
      length,
      config.paint || this.materials.blue,
      [0, 1.95, 0]
    );

    this.addWindows(
      group,
      width,
      3,
      length
    );

    // Long side windows.
    for (const side of [-1, 1]) {
      for (const z of [-2.8, -0.8, 1.2, 3.0]) {
        this.box(
          group,
          0.035,
          0.9,
          1.45,
          this.materials.glass,
          [side * 1.32, 2.35, z]
        );
      }
    }

    const x = width / 2 + 0.02;

    for (const side of [-1, 1]) {
      for (const z of [-3.3, 3.3]) {
        this.createWheel(group, side * x, 0.48, z, 0.48);
      }
    }

    this.addLights(group, width, length);

    return group;
  }

  /**
   * Create a luxury coach.
   */
  createLuxuryCoach(config = {}) {
    const group = this.createCityBus({
      paint: config.paint || this.materials.white
    });

    // Roof luggage compartment styling.
    this.box(
      group,
      2.3,
      0.18,
      7.2,
      this.materials.darkBlue,
      [0, 3.55, 0.2]
    );

    // Coach decorative stripe.
    this.box(
      group,
      0.04,
      0.16,
      8.8,
      this.materials.purple,
      [-1.32, 1.4, 0]
    );

    this.box(
      group,
      0.04,
      0.16,
      8.8,
      this.materials.purple,
      [1.32, 1.4, 0]
    );

    return group;
  }

  /**
   * Supported vehicle types.
   */
  getAvailableTypes() {
    return [
      'car',
      'taxi',
      'tuk-tuk',
      'boda-boda',
      'pickup',
      'van',
      'matatu',
      'truck',
      'lorry',
      'police',
      'ambulance',
      'school-bus',
      'city-bus',
      'luxury-coach'
    ];
  }

  /**
   * Create a vehicle using its type name.
   */
  createVehicle(type, options = {}) {
    this.ensureAvailable();

    let model;

    switch (type) {
      case 'car':
        model = this.createCar(options);
        break;

      case 'taxi':
        model = this.createTaxi(options);
        break;

      case 'tuk-tuk':
        model = this.createTukTuk(options);
        break;

      case 'boda-boda':
        model = this.createMotorcycle(options);
        break;

      case 'pickup':
        model = this.createPickup(options);
        break;

      case 'van':
        model = this.createVan(options);
        break;

      case 'matatu':
        model = this.createMatatu(options);
        break;

      case 'truck':
      case 'lorry':
        model = this.createTruck(options);
        break;

      case 'police':
        model = this.createPoliceVehicle(options);
        break;

      case 'ambulance':
        model = this.createAmbulance(options);
        break;

      case 'school-bus':
        model = this.createSchoolBus(options);
        break;

      case 'city-bus':
        model = this.createCityBus(options);
        break;

      case 'luxury-coach':
        model = this.createLuxuryCoach(options);
        break;

      default:
        throw new Error(
          `Unsupported vehicle type: ${type}`
        );
    }

    model.name = `TrafficVehicle-${type}`;

    model.userData.vehicleType = type;
    model.userData.isTrafficVehicle = true;

    this.createdVehicles.add(model);

    return model;
  }

  /**
   * Remove a created vehicle.
   */
  removeVehicle(model) {
    this.ensureAvailable();

    if (!this.createdVehicles.has(model)) {
      return false;
    }

    if (model.parent) {
      model.parent.remove(model);
    }

    this.createdVehicles.delete(model);

    model.traverse(child => {
      if (child.geometry && child.geometry !== this.wheelGeometry &&
          child.geometry !== this.hubGeometry) {
        child.geometry.dispose();
      }
    });

    return true;
  }

  /**
   * Remove all created vehicles.
   */
  clearVehicles() {
    this.ensureAvailable();

    for (const model of [...this.createdVehicles]) {
      this.removeVehicle(model);
    }
  }

  /**
   * Dispose the model factory.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.clearVehicles();

    this.wheelGeometry.dispose();
    this.hubGeometry.dispose();

    Object.values(this.materials).forEach(
      material => material.dispose()
    );

    this.disposed = true;
  }
}

export default TrafficVehicleModels;
