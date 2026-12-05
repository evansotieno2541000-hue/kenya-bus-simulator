
/**
 * Kenya Bus Simulator
 * Navigation System
 *
 * Handles destinations, route planning, GPS guidance,
 * distance calculations and journey progress.
 */

import * as THREE from 'three';

export class NavigationSystem {
  constructor(options = {}) {
    this.options = {
      defaultSpeedKmh: 60,
      arrivalDistance: 12,
      offRouteDistance: 45,
      ...options
    };

    this.destinations = new Map();
    this.routes = new Map();
    this.listeners = new Map();

    this.currentRoute = null;
    this.currentDestination = null;

    this.currentWaypointIndex = 0;
    this.distanceTravelled = 0;
    this.distanceRemaining = 0;

    this.currentPosition = new THREE.Vector3();

    this.isNavigating = false;
    this.hasArrived = false;
    this.isOffRoute = false;

    this.lastPosition = null;
    this.lastInstruction = null;

    this.disposed = false;

    this.registerKenyanDestinations();
    this.registerStarterRoutes();
  }

  /**
   * Register starter Kenyan destinations.
   *
   * Coordinates are game-world coordinates, not GPS
   * coordinates or surveyed real-world road positions.
   */
  registerKenyanDestinations() {
    const locations = [
      {
        id: 'nairobi',
        name: 'Nairobi',
        county: 'Nairobi',
        region: 'Central Kenya',
        position: [0, 0, -400]
      },
      {
        id: 'thika',
        name: 'Thika',
        county: 'Kiambu',
        region: 'Central Kenya',
        position: [0, 0, -150]
      },
      {
        id: 'nakuru',
        name: 'Nakuru',
        county: 'Nakuru',
        region: 'Rift Valley',
        position: [0, 0, -800]
      },
      {
        id: 'eldoret',
        name: 'Eldoret',
        county: 'Uasin Gishu',
        region: 'Rift Valley',
        position: [0, 0, -1150]
      },
      {
        id: 'mombasa',
        name: 'Mombasa',
        county: 'Mombasa',
        region: 'Coast',
        position: [0, 0, 500]
      },
      {
        id: 'kisumu',
        name: 'Kisumu',
        county: 'Kisumu',
        region: 'Western Kenya',
        position: [0, 0, -1400]
      },
      {
        id: 'nyeri',
        name: 'Nyeri',
        county: 'Nyeri',
        region: 'Central Kenya',
        position: [0, 0, -50]
      },
      {
        id: 'machakos',
        name: 'Machakos',
        county: 'Machakos',
        region: 'Eastern Kenya',
        position: [0, 0, -250]
      },
      {
        id: 'nanyuki',
        name: 'Nanyuki',
        county: 'Laikipia',
        region: 'Central Kenya',
        position: [0, 0, 100]
      },
      {
        id: 'diani',
        name: 'Diani',
        county: 'Kwale',
        region: 'Coast',
        position: [0, 0, 700]
      }
    ];

    locations.forEach(location => {
      this.registerDestination(location);
    });
  }

  /**
   * Register a destination.
   */
  registerDestination(destination) {
    this.ensureAvailable();

    if (!destination || !destination.id || !destination.name) {
      throw new Error(
        'Destination requires an id and name.'
      );
    }

    const position = Array.isArray(destination.position)
      ? new THREE.Vector3(...destination.position)
      : destination.position?.clone
        ? destination.position.clone()
        : new THREE.Vector3(
            Number(destination.position?.x) || 0,
            Number(destination.position?.y) || 0,
            Number(destination.position?.z) || 0
          );

    const record = {
      id: String(destination.id),
      name: String(destination.name),
      county: destination.county || 'Unknown',
      region: destination.region || 'Kenya',
      description: destination.description || '',
      position,
      category: destination.category || 'town'
    };

    this.destinations.set(record.id, record);

    this.emit('destinationRegistered', {
      id: record.id,
      name: record.name
    });

    return record;
  }

  /**
   * Register starter routes.
   */
  registerStarterRoutes() {
    const routes = [
      {
        id: 'nairobi-thika',
        name: 'Nairobi - Thika',
        from: 'nairobi',
        to: 'thika',
        speedLimit: 80,
        difficulty: 'easy',
        waypoints: [
          [0, 0, -400],
          [0, 0, -320],
          [0, 0, -240],
          [0, 0, -150]
        ]
      },
      {
        id: 'nairobi-nakuru',
        name: 'Nairobi - Nakuru',
        from: 'nairobi',
        to: 'nakuru',
        speedLimit: 80,
        difficulty: 'medium',
        waypoints: [
          [0, 0, -400],
          [0, 0, -500],
          [0, 0, -620],
          [0, 0, -700],
          [0, 0, -800]
        ]
      },
      {
        id: 'nakuru-eldoret',
        name: 'Nakuru - Eldoret',
        from: 'nakuru',
        to: 'eldoret',
        speedLimit: 80,
        difficulty: 'medium',
        waypoints: [
          [0, 0, -800],
          [0, 0, -900],
          [0, 0, -1030],
          [0, 0, -1150]
        ]
      },
      {
        id: 'nairobi-machakos',
        name: 'Nairobi - Machakos',
        from: 'nairobi',
        to: 'machakos',
        speedLimit: 80,
        difficulty: 'easy',
        waypoints: [
          [0, 0, -400],
          [0, 0, -350],
          [0, 0, -300],
          [0, 0, -250]
        ]
      },
      {
        id: 'nairobi-nyeri',
        name: 'Nairobi - Nyeri',
        from: 'nairobi',
        to: 'nyeri',
        speedLimit: 80,
        difficulty: 'medium',
        waypoints: [
          [0, 0, -400],
          [0, 0, -300],
          [0, 0, -180],
          [0, 0, -50]
        ]
      },
      {
        id: 'nairobi-nanyuki',
        name: 'Nairobi - Nanyuki',
        from: 'nairobi',
        to: 'nanyuki',
        speedLimit: 80,
        difficulty: 'medium',
        waypoints: [
          [0, 0, -400],
          [0, 0, -250],
          [0, 0, -80],
          [0, 0, 100]
        ]
      },
      {
        id: 'mombasa-diani',
        name: 'Mombasa - Diani',
        from: 'mombasa',
        to: 'diani',
        speedLimit: 60,
        difficulty: 'easy',
        waypoints: [
          [0, 0, 500],
          [0, 0, 560],
          [0, 0, 630],
          [0, 0, 700]
        ]
      }
    ];

    routes.forEach(route => {
      this.registerRoute(route);
    });
  }

  /**
   * Register a route.
   */
  registerRoute(route) {
    this.ensureAvailable();

    if (!route || !route.id || !route.from || !route.to) {
      throw new Error(
        'Route requires an id, origin and destination.'
      );
    }

    const waypoints = (route.waypoints || []).map(point => {
      if (point?.isVector3) {
        return point.clone();
      }

      return new THREE.Vector3(
        Number(point[0]) || 0,
        Number(point[1]) || 0,
        Number(point[2]) || 0
      );
    });

    if (waypoints.length < 2) {
      throw new Error(
        'A route requires at least two waypoints.'
      );
    }

    const record = {
      id: String(route.id),
      name: route.name || `${route.from} - ${route.to}`,
      from: String(route.from),
      to: String(route.to),
      speedLimit: Number(route.speedLimit) || 80,
      difficulty: route.difficulty || 'medium',
      waypoints,
      distance: this.calculateRouteDistance(waypoints)
    };

    this.routes.set(record.id, record);

    return record;
  }

  /**
   * Calculate route length in game-world units.
   *
   * These values are not guaranteed to represent
   * actual kilometres until world scale is calibrated.
   */
  calculateRouteDistance(waypoints) {
    let distance = 0;

    for (let i = 1; i < waypoints.length; i++) {
      distance += waypoints[i - 1].distanceTo(
        waypoints[i]
      );
    }

    return distance;
  }

  /**
   * Get all destinations.
   */
  getDestinations() {
    return Array.from(this.destinations.values()).map(
      destination => ({
        ...destination,
        position: destination.position.clone()
      })
    );
  }

  /**
   * Get all registered routes.
   */
  getRoutes() {
    return Array.from(this.routes.values()).map(route => ({
      id: route.id,
      name: route.name,
      from: route.from,
      to: route.to,
      distance: route.distance,
      speedLimit: route.speedLimit,
      difficulty: route.difficulty
    }));
  }

  /**
   * Find a destination.
   */
  getDestination(id) {
    const destination = this.destinations.get(id);

    if (!destination) {
      return null;
    }

    return {
      ...destination,
      position: destination.position.clone()
    };
  }

  /**
   * Find a route.
   */
  getRoute(id) {
    const route = this.routes.get(id);

    if (!route) {
      return null;
    }

    return {
      ...route,
      waypoints: route.waypoints.map(point => point.clone())
    };
  }

  /**
   * Find routes to a destination.
   */
  getRoutesTo(destinationId) {
    return this.getRoutes().filter(
      route => route.to === destinationId
    );
  }

  /**
   * Start navigation using a registered route.
   */
  startRoute(routeId) {
    this.ensureAvailable();

    const route = this.routes.get(routeId);

    if (!route) {
      this.emit('navigationError', {
        message: 'Route not found.',
        routeId
      });

      return false;
    }

    this.currentRoute = route;
    this.currentDestination =
      this.destinations.get(route.to) || null;

    this.currentWaypointIndex = 1;
    this.distanceTravelled = 0;
    this.distanceRemaining = route.distance;

    this.isNavigating = true;
    this.hasArrived = false;
    this.isOffRoute = false;

    this.lastPosition = null;
    this.lastInstruction = null;

    this.emit('navigationStarted', {
      routeId: route.id,
      routeName: route.name,
      destination: this.currentDestination?.name || route.to,
      distance: route.distance
    });

    return true;
  }

  /**
   * Start navigation directly to a destination.
   *
   * A straight-line route is generated if no registered
   * route exists. This is a game-world approximation.
   */
  navigateTo(destinationId, startPosition = null) {
    this.ensureAvailable();

    const destination = this.destinations.get(destinationId);

    if (!destination) {
      return false;
    }

    const start = startPosition?.clone
      ? startPosition.clone()
      : new THREE.Vector3(
          Number(startPosition?.x) || 0,
          Number(startPosition?.y) || 0,
          Number(startPosition?.z) || 0
        );

    const existingRoute = Array.from(
      this.routes.values()
    ).find(route => route.to === destinationId);

    if (existingRoute) {
      return this.startRoute(existingRoute.id);
    }

    const routeId = `custom-${destinationId}`;

    this.registerRoute({
      id: routeId,
      name: `Journey to ${destination.name}`,
      from: 'current-location',
      to: destinationId,
      waypoints: [
        start,
        destination.position.clone()
      ]
    });

    return this.startRoute(routeId);
  }

  /**
   * Stop current navigation.
   */
  stopNavigation() {
    if (!this.isNavigating) {
      return false;
    }

    const previousRoute = this.currentRoute;

    this.isNavigating = false;
    this.currentRoute = null;
    this.currentDestination = null;

    this.currentWaypointIndex = 0;
    this.distanceRemaining = 0;

    this.lastPosition = null;

    this.emit('navigationStopped', {
      routeId: previousRoute?.id
    });

    return true;
  }

  /**
   * Calculate distance to a waypoint.
   */
  getDistanceToWaypoint(position, index = this.currentWaypointIndex) {
    if (!this.currentRoute) {
      return null;
    }

    const waypoint = this.currentRoute.waypoints[index];

    if (!waypoint) {
      return null;
    }

    return position.distanceTo(waypoint);
  }

  /**
   * Calculate remaining route distance.
   */
  calculateRemainingDistance(position) {
    if (!this.currentRoute) {
      return 0;
    }

    const waypoints = this.currentRoute.waypoints;

    if (this.currentWaypointIndex >= waypoints.length) {
      return 0;
    }

    let distance = position.distanceTo(
      waypoints[this.currentWaypointIndex]
    );

    for (
      let i = this.currentWaypointIndex + 1;
      i < waypoints.length;
      i++
    ) {
      distance += waypoints[i - 1].distanceTo(
        waypoints[i]
      );
    }

    return distance;
  }

  /**
   * Generate a direction instruction.
   */
  getDirectionInstruction(position) {
    if (!this.currentRoute || !this.isNavigating) {
      return {
        text: 'Choose a destination',
        action: 'none',
        distance: 0
      };
    }

    const waypoint =
      this.currentRoute.waypoints[
        this.currentWaypointIndex
      ];

    if (!waypoint) {
      return {
        text: 'You have arrived',
        action: 'arrived',
        distance: 0
      };
    }

    const distance = position.distanceTo(waypoint);

    if (distance <= 20) {
      return {
        text: 'Continue along the route',
        action: 'continue',
        distance
      };
    }

    const direction = waypoint.clone().sub(position);

    const angle = Math.atan2(
      direction.x,
      -direction.z
    );

    const degrees =
      THREE.MathUtils.radToDeg(angle);

    let action = 'continue';
    let text = 'Continue straight';

    if (degrees > 35 && degrees < 145) {
      action = 'right';
      text = 'Turn right ahead';
    } else if (degrees < -35 && degrees > -145) {
      action = 'left';
      text = 'Turn left ahead';
    } else if (Math.abs(degrees) >= 145) {
      action = 'u-turn';
      text = 'Prepare for a U-turn';
    }

    return {
      text,
      action,
      distance,
      degrees
    };
  }

  /**
   * Update navigation using the player's position.
   */
  update(position, deltaTime = 0) {
    if (
      this.disposed ||
      !this.isNavigating ||
      !this.currentRoute ||
      !position
    ) {
      return null;
    }

    const current = position.clone
      ? position.clone()
      : new THREE.Vector3(
          Number(position.x) || 0,
          Number(position.y) || 0,
          Number(position.z) || 0
        );

    if (this.lastPosition) {
      const travelled = this.lastPosition.distanceTo(current);

      this.distanceTravelled += travelled;
    }

    this.currentPosition.copy(current);

    this.lastPosition = current.clone();

    const waypoint =
      this.currentRoute.waypoints[
        this.currentWaypointIndex
      ];

    if (waypoint) {
      const waypointDistance = current.distanceTo(waypoint);

      if (waypointDistance <= this.options.arrivalDistance) {
        this.currentWaypointIndex++;

        this.emit('waypointReached', {
          index: this.currentWaypointIndex - 1,
          position: waypoint.clone()
        });
      }
    }

    this.distanceRemaining =
      this.calculateRemainingDistance(current);

    const totalDistance = this.currentRoute.distance;

    const progress = totalDistance > 0
      ? THREE.MathUtils.clamp(
          1 - this.distanceRemaining / totalDistance,
          0,
          1
        )
      : 1;

    this.updateOffRouteStatus(current);

    const instruction = this.getDirectionInstruction(current);

    if (
      instruction.text !== this.lastInstruction
    ) {
      this.lastInstruction = instruction.text;

      this.emit('directionChanged', instruction);
    }

    if (
      this.currentWaypointIndex >=
        this.currentRoute.waypoints.length ||
      this.distanceRemaining <= this.options.arrivalDistance
    ) {
      this.arriveAtDestination();
    }

    const state = {
      routeName: this.currentRoute?.name || '',
      destination: this.currentDestination?.name || '',
      distanceTravelled: this.distanceTravelled,
      distanceRemaining: this.distanceRemaining,
      progress: progress * 100,
      instruction,
      offRoute: this.isOffRoute,
      arrived: this.hasArrived
    };

    this.emit('navigationUpdated', state);

    return state;
  }

  /**
   * Check whether the player has moved too far
   * away from the planned route.
   */
  updateOffRouteStatus(position) {
    if (!this.currentRoute) {
      return;
    }

    let nearestDistance = Infinity;

    for (const waypoint of this.currentRoute.waypoints) {
      nearestDistance = Math.min(
        nearestDistance,
        position.distanceTo(waypoint)
      );
    }

    const offRoute =
      nearestDistance > this.options.offRouteDistance;

    if (offRoute !== this.isOffRoute) {
      this.isOffRoute = offRoute;

      this.emit(
        offRoute ? 'offRoute' : 'backOnRoute',
        {
          distanceFromRoute: nearestDistance
        }
      );
    }
  }

  /**
   * Finish the journey.
   */
  arriveAtDestination() {
    if (this.hasArrived) {
      return;
    }

    this.hasArrived = true;
    this.isNavigating = false;

    const destination = this.currentDestination;

    this.emit('destinationReached', {
      destinationId: destination?.id,
      destinationName: destination?.name,
      routeId: this.currentRoute?.id,
      distanceTravelled: this.distanceTravelled
    });
  }

  /**
   * Get the active navigation state.
   */
  getNavigationState() {
    if (!this.currentRoute) {
      return {
        isNavigating: false,
        destination: null,
        route: null,
        distanceRemaining: 0,
        progress: 0
      };
    }

    const total = this.currentRoute.distance;

    return {
      isNavigating: this.isNavigating,
      hasArrived: this.hasArrived,
      destination: this.currentDestination?.name || null,
      route: this.currentRoute.name,
      distanceTravelled: this.distanceTravelled,
      distanceRemaining: this.distanceRemaining,
      progress: total > 0
        ? THREE.MathUtils.clamp(
            1 - this.distanceRemaining / total,
            0,
            1
          ) * 100
        : 0,
      waypointIndex: this.currentWaypointIndex,
      waypointCount: this.currentRoute.waypoints.length,
      offRoute: this.isOffRoute
    };
  }

  /**
   * Event subscription.
   */
  on(eventName, callback) {
    this.ensureAvailable();

    if (typeof callback !== 'function') {
      throw new Error('Callback must be a function.');
    }

    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName).add(callback);

    return () => this.off(eventName, callback);
  }

  off(eventName, callback) {
    const listeners = this.listeners.get(eventName);

    if (!listeners) {
      return;
    }

    listeners.delete(callback);

    if (listeners.size === 0) {
      this.listeners.delete(eventName);
    }
  }

  emit(eventName, data = null) {
    const listeners = this.listeners.get(eventName);

    if (!listeners) {
      return;
    }

    listeners.forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(
          `NavigationSystem event error: ${eventName}`,
          error
        );
      }
    });
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error(
        'NavigationSystem has been disposed.'
      );
    }
  }

  /**
   * Release navigation resources.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.stopNavigation();

    this.destinations.clear();
    this.routes.clear();
    this.listeners.clear();

    this.disposed = true;
  }
}

export default NavigationSystem;
