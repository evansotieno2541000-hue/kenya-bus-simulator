
import * as THREE from 'three';

/**
 * Kenya Bus Simulator
 * Passenger System
 *
 * Manages passenger spawning, waiting queues,
 * boarding, seating, fares and satisfaction.
 */
export class PassengerSystem {
  constructor(options = {}) {
    this.options = {
      maxPassengers: 24,
      boardingDistance: 5,
      boardingTime: 1.2,
      baseFare: 50,
      currency: 'KES',
      passengerSpacing: 0.85,
      ...options
    };

    this.scene = options.scene || null;
    this.bus = options.bus || null;
    this.busInterior = options.busInterior || null;

    this.passengers = [];
    this.waitingPassengers = [];
    this.onboardPassengers = [];

    this.totalFares = 0;
    this.totalPassengersServed = 0;
    this.totalPassengersLost = 0;

    this.nextPassengerId = 1;
    this.boardingQueue = [];
    this.boardingTimer = 0;

    this.isBoarding = false;
    this.isInitialized = false;

    this.passengerGroup = new THREE.Group();
    this.passengerGroup.name = 'PassengerSystem';

    if (this.scene) {
      this.scene.add(this.passengerGroup);
    }

    this.materials = this.createMaterials();
  }

  /**
   * Create reusable passenger materials.
   */
  createMaterials() {
    return {
      skin: [
        new THREE.MeshStandardMaterial({ color: 0x8d5524 }),
        new THREE.MeshStandardMaterial({ color: 0xc68642 }),
        new THREE.MeshStandardMaterial({ color: 0xe0ac69 }),
        new THREE.MeshStandardMaterial({ color: 0x6f3b20 })
      ],

      shirts: [
        new THREE.MeshStandardMaterial({ color: 0x8e44ad }),
        new THREE.MeshStandardMaterial({ color: 0x2980b9 }),
        new THREE.MeshStandardMaterial({ color: 0x16a085 }),
        new THREE.MeshStandardMaterial({ color: 0xe67e22 }),
        new THREE.MeshStandardMaterial({ color: 0xc0392b }),
        new THREE.MeshStandardMaterial({ color: 0xf1c40f })
      ],

      trousers: new THREE.MeshStandardMaterial({
        color: 0x273746
      }),

      shoes: new THREE.MeshStandardMaterial({
        color: 0x171717
      }),

      hair: new THREE.MeshStandardMaterial({
        color: 0x17120f
      }),

      bag: new THREE.MeshStandardMaterial({
        color: 0x59412f
      })
    };
  }

  /**
   * Create a stylized 3D passenger.
   */
  createPassengerModel(passenger) {
    const group = new THREE.Group();

    group.name = `Passenger_${passenger.id}`;

    const skinMaterial = this.randomFrom(this.materials.skin);
    const shirtMaterial = this.randomFrom(this.materials.shirts);

    // Body.
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.24, 0.65, 10),
      shirtMaterial
    );

    body.position.y = 1.05;
    body.castShadow = true;

    group.add(body);

    // Head.
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 12, 12),
      skinMaterial
    );

    head.position.y = 1.53;
    head.castShadow = true;

    group.add(head);

    // Hair.
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.195,
        12,
        8,
        0,
        Math.PI * 2,
        0,
        Math.PI / 2
      ),
      this.materials.hair
    );

    hair.position.y = 1.61;

    group.add(hair);

    // Legs.
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, 0.55, 0.16),
        this.materials.trousers
      );

      leg.position.set(side * 0.1, 0.4, 0);
      leg.castShadow = true;

      group.add(leg);

      // Shoes.
      const shoe = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.1, 0.25),
        this.materials.shoes
      );

      shoe.position.set(side * 0.1, 0.1, -0.04);

      group.add(shoe);

      // Arms.
      const arm = new THREE.Mesh(
        new THREE.CylinderGeometry(
          0.055,
          0.065,
          0.52,
          8
        ),
        skinMaterial
      );

      arm.position.set(side * 0.25, 1.03, 0);
      arm.rotation.z = side * -0.12;

      group.add(arm);
    }

    // Optional shoulder bag.
    if (passenger.hasBag) {
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.27, 0.35, 0.13),
        this.materials.bag
      );

      bag.position.set(0.29, 1.08, 0.12);
      group.add(bag);
    }

    group.userData.passengerId = passenger.id;

    return group;
  }

  /**
   * Pick a random item.
   */
  randomFrom(items) {
    return items[
      Math.floor(Math.random() * items.length)
    ];
  }

  /**
   * Generate passenger information.
   */
  createPassengerData(options = {}) {
    const names = [
      'Amina',
      'Brian',
      'Wanjiku',
      'Kevin',
      'Faith',
      'Otieno',
      'Njeri',
      'Kamau',
      'Akinyi',
      'Mwangi',
      'Zawadi',
      'Juma',
      'Wairimu',
      'Baraka',
      'Chebet',
      'Kiptoo'
    ];

    const destinations = [
      'Nairobi CBD',
      'Westlands',
      'Thika',
      'Nakuru',
      'Naivasha',
      'Mombasa',
      'Kisumu',
      'Eldoret',
      'Machakos',
      'Nyeri'
    ];

    const fare = options.fare ??
      this.options.baseFare;

    return {
      id: this.nextPassengerId++,
      name: options.name || this.randomFrom(names),
      destination:
        options.destination ||
        this.randomFrom(destinations),

      fare,
      paid: false,
      hasBag: Math.random() > 0.65,
      satisfaction: 100,
      status: 'waiting',
      seatIndex: null,
      waitTime: 0,
      model: null
    };
  }

  /**
   * Spawn a passenger at a bus stop.
   */
  spawnPassenger(position, options = {}) {
    if (this.passengers.length >= this.options.maxPassengers) {
      return null;
    }

    const passenger = this.createPassengerData(options);

    const model = this.createPassengerModel(passenger);

    model.position.copy(
      position instanceof THREE.Vector3
        ? position
        : new THREE.Vector3(
            position.x || 0,
            position.y || 0,
            position.z || 0
          )
    );

    passenger.model = model;

    this.passengerGroup.add(model);

    this.passengers.push(passenger);
    this.waitingPassengers.push(passenger);

    return passenger;
  }

  /**
   * Spawn a group of waiting passengers.
   */
  spawnPassengerGroup(position, count = 5) {
    const spawned = [];

    for (let i = 0; i < count; i++) {
      const offset = new THREE.Vector3(
        (i % 2) * 0.9,
        0,
        Math.floor(i / 2) * this.options.passengerSpacing
      );

      const passengerPosition = position.clone().add(offset);

      const passenger = this.spawnPassenger(
        passengerPosition
      );

      if (passenger) {
        spawned.push(passenger);
      }
    }

    return spawned;
  }

  /**
   * Check whether the bus is close enough to a stop.
   */
  isBusNearStop(stopPosition) {
    if (!this.bus) {
      return false;
    }

    return this.bus.position.distanceTo(stopPosition) <=
      this.options.boardingDistance;
  }

  /**
   * Begin boarding waiting passengers.
   */
  beginBoarding() {
    if (this.isBoarding || this.waitingPassengers.length === 0) {
      return false;
    }

    this.boardingQueue = [...this.waitingPassengers];

    this.boardingTimer = 0;
    this.isBoarding = true;

    return true;
  }

  /**
   * Find an available seat.
   */
  findAvailableSeat() {
    const maxSeats = this.options.maxPassengers;

    const occupied = new Set(
      this.onboardPassengers.map(
        passenger => passenger.seatIndex
      )
    );

    for (let i = 0; i < maxSeats; i++) {
      if (!occupied.has(i)) {
        return i;
      }
    }

    return -1;
  }

  /**
   * Calculate an approximate seat position.
   */
  getSeatPosition(seatIndex) {
    const row = Math.floor(seatIndex / 2);
    const side = seatIndex % 2 === 0 ? -1 : 1;

    return new THREE.Vector3(
      side * 0.75,
      0,
      -3 + row * 1.7
    );
  }

  /**
   * Board one passenger.
   */
  boardPassenger(passenger) {
    if (!passenger || passenger.status !== 'waiting') {
      return false;
    }

    const seatIndex = this.findAvailableSeat();

    if (seatIndex === -1) {
      return false;
    }

    passenger.status = 'boarding';
    passenger.seatIndex = seatIndex;
    passenger.paid = true;

    this.totalFares += passenger.fare;
    this.onboardPassengers.push(passenger);

    this.waitingPassengers =
      this.waitingPassengers.filter(
        item => item.id !== passenger.id
      );

    const seatPosition = this.getSeatPosition(seatIndex);

    if (this.bus && passenger.model) {
      this.bus.add(passenger.model);

      passenger.model.position.copy(seatPosition);
      passenger.model.rotation.y = Math.PI;
    }

    passenger.status = 'onboard';

    return true;
  }

  /**
   * Update the boarding process.
   */
  updateBoarding(deltaTime) {
    if (!this.isBoarding) {
      return;
    }

    this.boardingTimer += deltaTime;

    if (this.boardingTimer < this.options.boardingTime) {
      return;
    }

    this.boardingTimer = 0;

    const passenger = this.boardingQueue.shift();

    if (passenger) {
      this.boardPassenger(passenger);
    }

    if (
      this.boardingQueue.length === 0 ||
      this.findAvailableSeat() === -1
    ) {
      this.isBoarding = false;
    }
  }

  /**
   * Drop off passengers at their destination.
   */
  dropOffPassengers(destination) {
    const droppedOff = [];

    this.onboardPassengers =
      this.onboardPassengers.filter(passenger => {
        if (passenger.destination !== destination) {
          return true;
        }

        if (passenger.model) {
          this.passengerGroup.attach(passenger.model);

          passenger.model.position.set(
            0,
            0,
            0
          );
        }

        passenger.status = 'completed';

        this.totalPassengersServed++;
        droppedOff.push(passenger);

        this.passengers = this.passengers.filter(
          item => item.id !== passenger.id
        );

        return false;
      });

    return droppedOff;
  }

  /**
   * Increase or decrease passenger satisfaction.
   */
  updateSatisfaction(deltaTime, drivingQuality = 1) {
    for (const passenger of this.onboardPassengers) {
      passenger.satisfaction = THREE.MathUtils.clamp(
        passenger.satisfaction +
          (drivingQuality - 0.5) * deltaTime * 2,
        0,
        100
      );
    }
  }

  /**
   * Update the passenger simulation.
   */
  update(deltaTime, drivingQuality = 1) {
    if (!this.isInitialized) {
      this.isInitialized = true;
    }

    this.updateBoarding(deltaTime);

    this.updateSatisfaction(
      deltaTime,
      drivingQuality
    );

    for (const passenger of this.waitingPassengers) {
      passenger.waitTime += deltaTime;
    }
  }

  /**
   * Get passenger statistics.
   */
  getStatistics() {
    const averageSatisfaction =
      this.onboardPassengers.length > 0
        ? this.onboardPassengers.reduce(
            (total, passenger) =>
              total + passenger.satisfaction,
            0
          ) / this.onboardPassengers.length
        : 100;

    return {
      waiting: this.waitingPassengers.length,
      onboard: this.onboardPassengers.length,
      served: this.totalPassengersServed,
      lost: this.totalPassengersLost,
      totalFares: this.totalFares,
      currency: this.options.currency,
      averageSatisfaction: Math.round(
        averageSatisfaction
      )
    };
  }

  /**
   * Remove a passenger.
   */
  removePassenger(passengerId) {
    const passenger = this.passengers.find(
      item => item.id === passengerId
    );

    if (!passenger) {
      return false;
    }

    if (passenger.model) {
      passenger.model.removeFromParent();
    }

    this.passengers = this.passengers.filter(
      item => item.id !== passengerId
    );

    this.waitingPassengers =
      this.waitingPassengers.filter(
        item => item.id !== passengerId
      );

    this.onboardPassengers =
      this.onboardPassengers.filter(
        item => item.id !== passengerId
      );

    this.boardingQueue =
      this.boardingQueue.filter(
        item => item.id !== passengerId
      );

    return true;
  }

  /**
   * Clear all passengers.
   */
  clearPassengers() {
    this.passengers.forEach(passenger => {
      passenger.model?.removeFromParent();
    });

    this.passengers = [];
    this.waitingPassengers = [];
    this.onboardPassengers = [];
    this.boardingQueue = [];

    this.isBoarding = false;
    this.boardingTimer = 0;
  }

  /**
   * Clean up resources.
   */
  dispose() {
    this.clearPassengers();

    this.materials.skin.forEach(material => material.dispose());
    this.materials.shirts.forEach(material => material.dispose());

    this.materials.trousers.dispose();
    this.materials.shoes.dispose();
    this.materials.hair.dispose();
    this.materials.bag.dispose();

    this.passengerGroup.removeFromParent();
    this.passengerGroup.clear();
  }
}

export default PassengerSystem;
