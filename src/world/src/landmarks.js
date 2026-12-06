
import * as THREE from 'three';

/* ==========================================
   KENYA BUS SIMULATOR
   LANDMARKS & CITY ATTRACTIONS
========================================== */

export class KenyaLandmarks {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();

    this.scene.add(this.group);

    this.landmarks = [];
    this.materials = this.createMaterials();
  }

  createMaterials() {
    return {
      concrete: new THREE.MeshStandardMaterial({
        color: 0xb8b4ad,
        roughness: 0.9
      }),

      darkConcrete: new THREE.MeshStandardMaterial({
        color: 0x65636a,
        roughness: 0.85
      }),

      glass: new THREE.MeshStandardMaterial({
        color: 0x316b91,
        metalness: 0.5,
        roughness: 0.2
      }),

      gold: new THREE.MeshStandardMaterial({
        color: 0xd6a52c,
        metalness: 0.6,
        roughness: 0.3
      }),

      green: new THREE.MeshStandardMaterial({
        color: 0x287b3c,
        roughness: 1
      }),

      red: new THREE.MeshStandardMaterial({
        color: 0xa52b27
      }),

      white: new THREE.MeshStandardMaterial({
        color: 0xf1eee8
      }),

      road: new THREE.MeshStandardMaterial({
        color: 0x292b30
      }),

      water: new THREE.MeshStandardMaterial({
        color: 0x267eac,
        roughness: 0.3,
        metalness: 0.2
      })
    };
  }

  /* REGISTER LANDMARK */

  registerLandmark(id, name, type, object, position) {
    object.position.set(...position);

    object.userData.landmarkId = id;
    object.userData.landmarkName = name;
    object.userData.landmarkType = type;

    this.group.add(object);

    this.landmarks.push({
      id,
      name,
      type,
      position: [...position],
      object
    });

    return object;
  }

  /* NAIROBI SKYLINE */

  createNairobiSkyline(position = [0, 0, -100]) {
    const skyline = new THREE.Group();

    const buildings = [
      { x: -35, z: -20, w: 16, d: 16, h: 75 },
      { x: -12, z: -30, w: 14, d: 14, h: 110 },
      { x: 12, z: -15, w: 18, d: 18, h: 88 },
      { x: 36, z: -35, w: 15, d: 16, h: 125 },
      { x: 55, z: -10, w: 12, d: 14, h: 65 }
    ];

    buildings.forEach(data => {
      const building = this.createTower(
        data.w,
        data.h,
        data.d,
        this.materials.glass
      );

      building.position.set(
        data.x,
        0,
        data.z
      );

      skyline.add(building);
    });

    this.registerLandmark(
      'nairobi-skyline',
      'Nairobi Skyline',
      'city-skyline',
      skyline,
      position
    );

    return skyline;
  }

  createTower(width, height, depth, material) {
    const tower = new THREE.Group();

    const structure = new THREE.Mesh(
      new THREE.BoxGeometry(
        width,
        height,
        depth
      ),
      material
    );

    structure.position.y = height / 2;
    structure.castShadow = true;
    structure.receiveShadow = true;

    tower.add(structure);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(
        width + 0.8,
        1,
        depth + 0.8
      ),
      this.materials.darkConcrete
    );

    roof.position.y = height + 0.5;

    tower.add(roof);

    return tower;
  }

  /* KENYATTA INTERNATIONAL CONFERENCE CENTRE
     INSPIRED TOWER MODEL */

  createConferenceTower(position = [0, 0, -180]) {
    const landmark = new THREE.Group();

    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(
        5,
        6,
        38,
        16
      ),
      this.materials.concrete
    );

    tower.position.y = 19;
    tower.castShadow = true;

    landmark.add(tower);

    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(
        7,
        7,
        3,
        16
      ),
      this.materials.gold
    );

    top.position.y = 39;

    landmark.add(top);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(
        12,
        14,
        4,
        16
      ),
      this.materials.darkConcrete
    );

    base.position.y = 2;

    landmark.add(base);

    this.registerLandmark(
      'conference-tower',
      'KICC-inspired Tower',
      'city-landmark',
      landmark,
      position
    );

    return landmark;
  }

  /* NAIROBI NATIONAL PARK STYLE SCENERY */

  createNationalParkEntrance(position = [0, 0, -250]) {
    const entrance = new THREE.Group();

    const pillars = [-7, 7];

    pillars.forEach(x => {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(2, 6, 2),
        this.materials.concrete
      );

      pillar.position.set(x, 3, 0);
      entrance.add(pillar);
    });

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(17, 1.8, 0.7),
      this.materials.green
    );

    sign.position.y = 6.3;

    entrance.add(sign);

    const signText = this.createTextLabel(
      'NAIROBI NATIONAL PARK',
      0xffffff
    );

    signText.position.set(0, 6.35, 0.5);

    entrance.add(signText);

    this.registerLandmark(
      'national-park-gate',
      'Nairobi National Park Entrance',
      'park-entrance',
      entrance,
      position
    );

    return entrance;
  }

  /* MOMBASA COASTAL LANDMARK */

  createCoastalScene(position = [100, 0, -300]) {
    const coast = new THREE.Group();

    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(100, 100),
      this.materials.water
    );

    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0.02, -35);

    coast.add(water);

    for (let i = 0; i < 8; i++) {
      const palm = this.createPalmTree();

      palm.position.set(
        -35 + i * 10,
        0,
        Math.sin(i) * 8
      );

      coast.add(palm);
    }

    this.registerLandmark(
      'mombasa-coast',
      'Mombasa Coastal Scenery',
      'coastal-landmark',
      coast,
      position
    );

    return coast;
  }

  /* PALM TREE */

  createPalmTree() {
    const palm = new THREE.Group();

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.25,
        0.45,
        8,
        10
      ),
      new THREE.MeshStandardMaterial({
        color: 0x8a5732
      })
    );

    trunk.position.y = 4;
    trunk.rotation.z = -0.08;

    palm.add(trunk);

    const leafMaterial = new THREE.MeshStandardMaterial({
      color: 0x267a39,
      side: THREE.DoubleSide
    });

    for (let i = 0; i < 7; i++) {
      const leaf = new THREE.Mesh(
        new THREE.ConeGeometry(
          0.7,
          5,
          5
        ),
        leafMaterial
      );

      leaf.position.y = 8;
      leaf.rotation.z = Math.PI / 2;
      leaf.rotation.y = i * Math.PI / 3.5;

      palm.add(leaf);
    }

    return palm;
  }

  /* KENYAN MARKET */

  createMarket(position = [40, 0, -80]) {
    const market = new THREE.Group();

    const stallColors = [
      0x9f302c,
      0x236f4a,
      0xd3a32d,
      0x5c3294
    ];

    for (let i = 0; i < 4; i++) {
      const stall = new THREE.Group();

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(5, 3, 4),
        new THREE.MeshStandardMaterial({
          color: stallColors[i]
        })
      );

      body.position.y = 1.5;

      stall.add(body);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(5.5, 0.3, 4.5),
        this.materials.red
      );

      roof.position.y = 3.2;

      stall.add(roof);

      stall.position.set(
        i * 6,
        0,
        0
      );

      market.add(stall);
    }

    this.registerLandmark(
      'kenyan-market',
      'Kenyan Street Market',
      'market',
      market,
      position
    );

    return market;
  }

  /* BUS TERMINAL */

  createBusTerminal(position = [-35, 0, -60]) {
    const terminal = new THREE.Group();

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(38, 0.5, 25),
      this.materials.concrete
    );

    floor.position.y = 0.1;

    terminal.add(floor);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(38, 0.8, 25),
      this.materials.red
    );

    roof.position.y = 8;

    terminal.add(roof);

    const columns = [
      [-17, -11],
      [17, -11],
      [-17, 11],
      [17, 11]
    ];

    columns.forEach(([x, z]) => {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 8, 0.8),
        this.materials.concrete
      );

      pillar.position.set(x, 4, z);

      terminal.add(pillar);
    });

    this.registerLandmark(
      'bus-terminal',
      'Kenyan Bus Terminal',
      'transport-hub',
      terminal,
      position
    );

    return terminal;
  }

  /* TEXT LABELS */

  createTextLabel(text, color = 0xffffff) {
    const canvas = document.createElement('canvas');

    canvas.width = 1024;
    canvas.height = 128;

    const context = canvas.getContext('2d');

    context.fillStyle =
      `#${color.toString(16).padStart(6, '0')}`;

    context.font = 'bold 58px Arial';
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    context.fillText(
      text,
      canvas.width / 2,
      canvas.height / 2
    );

    const texture = new THREE.CanvasTexture(canvas);

    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      side: THREE.DoubleSide
    });

    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(15, 1.9),
      material
    );

    return label;
  }

  /* LANDMARK QUERIES */

  getLandmark(id) {
    return this.landmarks.find(
      landmark => landmark.id === id
    ) || null;
  }

  getAllLandmarks() {
    return this.landmarks;
  }

  getLandmarksByType(type) {
    return this.landmarks.filter(
      landmark => landmark.type === type
    );
  }

  removeLandmark(id) {
    const index = this.landmarks.findIndex(
      landmark => landmark.id === id
    );

    if (index === -1) return false;

    const landmark = this.landmarks[index];

    this.group.remove(landmark.object);

    this.landmarks.splice(index, 1);

    return true;
  }

  /* BUILD STARTER LANDMARK COLLECTION */

  buildStarterLandmarks() {
    this.createNairobiSkyline();
    this.createConferenceTower();
    this.createNationalParkEntrance();
    this.createCoastalScene();
    this.createMarket();
    this.createBusTerminal();
  }

  /* CLEANUP */

  dispose() {
    this.group.traverse(object => {
      if (object.geometry) {
        object.geometry.dispose();
      }

      if (object.material) {
        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        materials.forEach(material => {
          if (material.map) {
            material.map.dispose();
          }

          material.dispose();
        });
      }
    });

    this.scene.remove(this.group);
  }
}
