
import * as THREE from 'three';
import { ALL_DESTINATIONS, STARTER_ROUTES } from './kenyaRegions.js';

/* ==========================================
   KENYA BUS SIMULATOR
   ROAD NETWORK SYSTEM
========================================== */

export class RoadNetwork {
  constructor(scene) {
    this.scene = scene;

    this.roadGroup = new THREE.Group();
    this.markingGroup = new THREE.Group();
    this.junctionGroup = new THREE.Group();

    this.scene.add(this.roadGroup);
    this.scene.add(this.markingGroup);
    this.scene.add(this.junctionGroup);

    this.roadDefinitions = [];
    this.junctions = [];
    this.routeDefinitions = [];

    this.materials = this.createMaterials();

    this.initialize();
  }

  createMaterials() {
    return {
      asphalt: new THREE.MeshStandardMaterial({
        color: 0x292b30,
        roughness: 0.95
      }),

      highway: new THREE.MeshStandardMaterial({
        color: 0x24272d,
        roughness: 0.85
      }),

      dirt: new THREE.MeshStandardMaterial({
        color: 0x987447,
        roughness: 1
      }),

      whiteLine: new THREE.MeshBasicMaterial({
        color: 0xffffff
      }),

      yellowLine: new THREE.MeshBasicMaterial({
        color: 0xffd52a
      }),

      shoulder: new THREE.MeshStandardMaterial({
        color: 0x77736c
      })
    };
  }

  initialize() {
    this.createStarterRoads();
    this.createStarterRoutes();
    this.createJunctions();

    console.log(
      'Kenyan road network initialized:',
      this.roadDefinitions.length,
      'roads'
    );
  }

  /* ROAD DATABASE */

  createStarterRoads() {
    const roads = [
      {
        id: 'thika-superhighway',
        name: 'Thika Superhighway',
        type: 'highway',
        width: 18,
        start: [-30, 0, 0],
        end: [-30, 0, -180],
        lanes: 4,
        speedLimit: 100
      },
      {
        id: 'mombasa-road',
        name: 'Mombasa Road',
        type: 'highway',
        width: 16,
        start: [30, 0, 0],
        end: [30, 0, -180],
        lanes: 4,
        speedLimit: 100
      },
      {
        id: 'ngong-road',
        name: 'Ngong Road',
        type: 'urban',
        width: 12,
        start: [-15, 0, 0],
        end: [-100, 0, -100],
        lanes: 2,
        speedLimit: 60
      },
      {
        id: 'westlands-road',
        name: 'Westlands Road',
        type: 'urban',
        width: 12,
        start: [0, 0, 0],
        end: [100, 0, 0],
        lanes: 2,
        speedLimit: 50
      },
      {
        id: 'rural-road',
        name: 'Central Kenya Rural Road',
        type: 'rural',
        width: 8,
        start: [100, 0, -200],
        end: [100, 0, -450],
        lanes: 2,
        speedLimit: 70
      }
    ];

    roads.forEach(road => this.addRoad(road));
  }

  /* ADD ROAD */

  addRoad(definition) {
    if (!definition.id || !definition.start || !definition.end) {
      throw new Error('Road requires an ID, start and end.');
    }

    if (this.roadDefinitions.some(
      road => road.id === definition.id
    )) {
      console.warn('Duplicate road ID:', definition.id);
      return null;
    }

    const road = {
      ...definition,
      start: [...definition.start],
      end: [...definition.end]
    };

    this.roadDefinitions.push(road);

    this.buildRoadMesh(road);

    return road;
  }

  /* BUILD ROAD GEOMETRY */

  buildRoadMesh(road) {
    const start = new THREE.Vector3(...road.start);
    const end = new THREE.Vector3(...road.end);

    const direction = new THREE.Vector3()
      .subVectors(end, start);

    const length = direction.length();

    if (length === 0) return;

    const middle = new THREE.Vector3()
      .addVectors(start, end)
      .multiplyScalar(0.5);

    const geometry = new THREE.PlaneGeometry(
      road.width,
      length
    );

    const material =
      road.type === 'highway'
        ? this.materials.highway
        : road.type === 'rural'
          ? this.materials.dirt
          : this.materials.asphalt;

    const mesh = new THREE.Mesh(
      geometry,
      material
    );

    mesh.rotation.x = -Math.PI / 2;

    mesh.position.copy(middle);
    mesh.position.y += 0.025;

    mesh.rotation.z = -Math.atan2(
      direction.x,
      direction.z
    );

    mesh.receiveShadow = true;

    this.roadGroup.add(mesh);

    this.buildRoadMarkings(road, start, end, length);
    this.buildRoadShoulders(road, start, end, length);
  }

  /* ROAD MARKINGS */

  buildRoadMarkings(road, start, end, length) {
    if (road.type === 'rural') return;

    const count = Math.max(
      2,
      Math.floor(length / 12)
    );

    const direction = new THREE.Vector3()
      .subVectors(end, start)
      .normalize();

    const centre = new THREE.Vector3()
      .addVectors(start, end)
      .multiplyScalar(0.5);

    const angle = Math.atan2(
      direction.x,
      direction.z
    );

    for (let i = 0; i < count; i++) {
      const t = i / count;

      const position = new THREE.Vector3()
        .lerpVectors(start, end, t);

      const line = new THREE.Mesh(
        new THREE.PlaneGeometry(0.16, 4),
        this.materials.whiteLine
      );

      line.rotation.x = -Math.PI / 2;
      line.rotation.z = -angle;

      line.position.set(
        position.x,
        0.055,
        position.z
      );

      this.markingGroup.add(line);
    }

    if (road.type === 'highway' && road.lanes > 2) {
      this.buildHighwayDivider(road, centre, angle, length);
    }
  }

  buildHighwayDivider(road, centre, angle, length) {
    const divider = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, length),
      this.materials.yellowLine
    );

    divider.rotation.x = -Math.PI / 2;
    divider.rotation.z = -angle;

    divider.position.copy(centre);
    divider.position.y = 0.06;

    this.markingGroup.add(divider);
  }

  /* ROAD SHOULDERS */

  buildRoadShoulders(road, start, end, length) {
    const direction = new THREE.Vector3()
      .subVectors(end, start);

    const angle = Math.atan2(
      direction.x,
      direction.z
    );

    [-1, 1].forEach(side => {
      const shoulder = new THREE.Mesh(
        new THREE.PlaneGeometry(
          road.type === 'highway' ? 1.5 : 1,
          length
        ),
        this.materials.shoulder
      );

      shoulder.rotation.x = -Math.PI / 2;
      shoulder.rotation.z = -angle;

      const midpoint = new THREE.Vector3()
        .addVectors(start, end)
        .multiplyScalar(0.5);

      const offset = new THREE.Vector3(
        Math.cos(angle) * side,
        0,
        -Math.sin(angle) * side
      );

      shoulder.position.copy(midpoint);
      shoulder.position.addScaledVector(
        offset,
        road.width / 2 + 0.7
      );

      shoulder.position.y = 0.018;

      this.roadGroup.add(shoulder);
    });
  }

  /* JUNCTIONS */

  createJunctions() {
    const junctionDefinitions = [
      {
        id: 'nairobi-central-junction',
        name: 'Nairobi Central Junction',
        position: [0, 0.06, 0],
        width: 24,
        depth: 24
      },
      {
        id: 'highway-interchange',
        name: 'Highway Interchange',
        position: [-30, 0.06, -90],
        width: 28,
        depth: 22
      }
    ];

    junctionDefinitions.forEach(junction => {
      this.addJunction(junction);
    });
  }

  addJunction(definition) {
    const junction = {
      ...definition,
      position: [...definition.position]
    };

    const geometry = new THREE.PlaneGeometry(
      definition.width,
      definition.depth
    );

    const mesh = new THREE.Mesh(
      geometry,
      this.materials.asphalt
    );

    mesh.rotation.x = -Math.PI / 2;

    mesh.position.set(
      ...definition.position
    );

    mesh.receiveShadow = true;

    this.junctionGroup.add(mesh);

    this.junctions.push(junction);

    return junction;
  }

  /* ROUTE DEFINITIONS */

  createStarterRoutes() {
    this.routeDefinitions = STARTER_ROUTES.map(route => ({
      ...route,
      available: true
    }));
  }

  /* ROUTE LOOKUP */

  getRoute(routeId) {
    return this.routeDefinitions.find(
      route => route.id === routeId
    ) || null;
  }

  getAvailableRoutes() {
    return this.routeDefinitions.filter(
      route => route.available
    );
  }

  /* DESTINATION LOOKUP */

  getDestination(destinationId) {
    return ALL_DESTINATIONS.find(
      destination => destination.id === destinationId
    ) || null;
  }

  /* DISTANCE CALCULATION */

  calculateDistance(start, end) {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);

    return a.distanceTo(b);
  }

  /* NEAREST ROAD */

  findNearestRoad(position) {
    const point = new THREE.Vector3(...position);

    let nearest = null;
    let shortestDistance = Infinity;

    this.roadDefinitions.forEach(road => {
      const start = new THREE.Vector3(...road.start);
      const end = new THREE.Vector3(...road.end);

      const segment = new THREE.Vector3()
        .subVectors(end, start);

      const lengthSquared = segment.lengthSq();

      const t = lengthSquared === 0
        ? 0
        : THREE.MathUtils.clamp(
            new THREE.Vector3()
              .subVectors(point, start)
              .dot(segment) / lengthSquared,
            0,
            1
          );

      const closest = start.clone()
        .addScaledVector(segment, t);

      const distance = point.distanceTo(closest);

      if (distance < shortestDistance) {
        shortestDistance = distance;

        nearest = {
          road,
          distance,
          closestPoint: closest
        };
      }
    });

    return nearest;
  }

  /* ROAD SPEED LIMIT */

  getSpeedLimit(roadId) {
    const road = this.roadDefinitions.find(
      item => item.id === roadId
    );

    return road ? road.speedLimit : 50;
  }

  /* ROAD TYPE */

  getRoadType(roadId) {
    const road = this.roadDefinitions.find(
      item => item.id === roadId
    );

    return road ? road.type : 'unknown';
  }

  /* CLEANUP */

  dispose() {
    [
      this.roadGroup,
      this.markingGroup,
      this.junctionGroup
    ].forEach(group => {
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
