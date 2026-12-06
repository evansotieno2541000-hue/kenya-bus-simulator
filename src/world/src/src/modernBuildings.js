import * as THREE from 'three';

/**
 * ModernKenyanBuildings
 *
 * Procedural modern 3D + "4D" (time-animated) Kenyan architecture:
 * - Glass curtain-wall office & CBD towers (e.g., Upper Hill / Westlands style)
 * - Modern multi-story apartments with cantilevered balconies & rooftop gardens
 * - Contemporary retail malls & supermarkets with glowing LED fascias
 * - Modern bus terminals with arched canopies & digital departure boards
 *
 * "4D" layer: animates time-dependent elements every frame via update(elapsedTime, options)
 * (pulsing LED signs, spinning rooftop turbines, time-of-day window emissives, beacon lights).
 */
export class ModernKenyanBuildings {
  constructor(scene) {
    if (!scene || !scene.isScene) {
      throw new Error('ModernKenyanBuildings requires a valid THREE.Scene.');
    }

    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'ModernKenyanArchitecture';
    this.scene.add(this.group);

    this.animatedProps = [];
    this.placed = [];

    this.materials = this.initMaterials();
  }

  initMaterials() {
    const matte = (color, roughness = 0.75, metalness = 0.05) =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness });

    return {
      concrete: matte(0xd6d9de, 0.82, 0.08),
      darkSteel: matte(0x1e242b, 0.38, 0.78),
      brushedAluminum: matte(0xb8c2cc, 0.32, 0.85),
      terracotta: matte(0xc85a32, 0.72, 0.05),
      kenyaGreen: matte(0x15803d, 0.6, 0.15),
      kenyaRed: matte(0xb91c1c, 0.6, 0.15),
      accentGold: matte(0xf59e0b, 0.35, 0.65),
      turf: matte(0x2e7d32, 0.9, 0.0),
      glassCurtain: new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.12,
        metalness: 0.25,
        transmission: 0.25,
        transparent: true,
        opacity: 0.88,
        reflectivity: 0.9
      }),
      darkGlass: new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.15,
        metalness: 0.8
      }),
      warmLight: new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.8,
        roughness: 0.3
      }),
      beaconRed: new THREE.MeshBasicMaterial({
        color: 0xff2a55
      })
    };
  }

  createLedSignTexture(title, bgHex = '#0f172a', accentHex = '#22c55e') {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Modern neon border bar
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, canvas.width, 14);
    ctx.fillRect(0, canvas.height - 14, canvas.width, 14);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 68px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(title).toUpperCase().slice(0, 24), 512, 132);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  addMesh(parent, geometry, material, x, y, z, shadow = true) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    if (shadow) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
    parent.add(mesh);
    return mesh;
  }

  /**
   * 1. Modern Glass Curtain-Wall Tower with 4D Rooftop Beacon & Turbine
   */
  createModernTower(config = {}) {
    const floors = config.floors || 10;
    const floorH = 3.4;
    const width = config.width || 14;
    const depth = config.depth || 14;
    const totalH = floors * floorH;

    const tower = new THREE.Group();

    // Podium base
    const podiumH = 4.2;
    this.addMesh(
      tower,
      new THREE.BoxGeometry(width + 2.4, podiumH, depth + 2.4),
      this.materials.darkSteel,
      0,
      podiumH / 2,
      0
    );

    // Main glass core
    this.addMesh(
      tower,
      new THREE.BoxGeometry(width, totalH, depth),
      this.materials.glassCurtain,
      0,
      podiumH + totalH / 2,
      0
    );

    // Horizontal architectural spandrel bands & vertical mullions
    for (let f = 1; f <= floors; f++) {
      const yPos = podiumH + f * floorH;
      this.addMesh(
        tower,
        new THREE.BoxGeometry(width + 0.35, 0.28, depth + 0.35),
        this.materials.brushedAluminum,
        0,
        yPos,
        0,
        false
      );

      // Subtle glowing interior office strips on alternating floors ("4D" time-reactive)
      if (f % 2 === 0) {
        const strip = this.addMesh(
          tower,
          new THREE.BoxGeometry(width + 0.08, 0.35, depth + 0.08),
          this.materials.warmLight,
          0,
          yPos - floorH * 0.45,
          0,
          false
        );
        this.animatedProps.push({
          type: 'pulseEmissive',
          material: strip.material,
          phase: f * 0.7 + (config.phase || 0)
        });
      }
    }

    // Vertical structural fins on front & back
    for (let i = -2; i <= 2; i++) {
      const finX = (i / 2) * (width * 0.44);
      this.addMesh(
        tower,
        new THREE.BoxGeometry(0.35, totalH, depth + 0.55),
        this.materials.darkSteel,
        finX,
        podiumH + totalH / 2,
        0,
        false
      );
    }

    // Rooftop crown & 4D spinning wind/solar rig + aviation beacon
    const roofY = podiumH + totalH;
    this.addMesh(
      tower,
      new THREE.BoxGeometry(width + 1.2, 0.9, depth + 1.2),
      this.materials.darkSteel,
      0,
      roofY + 0.45,
      0
    );

    const turbinePivot = new THREE.Group();
    turbinePivot.position.set(0, roofY + 2.4, 0);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 0.22, 0.55),
      this.materials.brushedAluminum
    );
    const blade2 = blade.clone();
    blade2.rotation.y = Math.PI / 2;
    turbinePivot.add(blade, blade2);
    tower.add(turbinePivot);

    this.animatedProps.push({
      type: 'spinY',
      object: turbinePivot,
      speed: 1.4
    });

    const beacon = this.addMesh(
      tower,
      new THREE.SphereGeometry(0.32, 12, 12),
      this.materials.beaconRed,
      0,
      roofY + 4.2,
      0,
      false
    );
    this.animatedProps.push({
      type: 'beacon',
      mesh: beacon,
      phase: config.phase || 0
    });

    // Front illuminated sign
    const signTex = this.createLedSignTexture(
      config.name || 'NAIROBI TOWERS',
      '#090d16',
      '#38bdf8'
    );
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.75, 1.4), signMat);
    sign.position.set(0, podiumH - 1.5, depth / 2 + 1.28);
    tower.add(sign);

    return tower;
  }

  /**
   * 2. Contemporary Kenyan Apartment Block with Balconies & Rooftop Garden
   */
  createModernApartment(config = {}) {
    const floors = config.floors || 6;
    const floorH = 3.1;
    const width = config.width || 16;
    const depth = config.depth || 11;
    const h = floors * floorH;

    const apt = new THREE.Group();

    // Main facade body
    this.addMesh(
      apt,
      new THREE.BoxGeometry(width, h, depth),
      this.materials.concrete,
      0,
      h / 2,
      0
    );

    // Terracotta accent panel
    this.addMesh(
      apt,
      new THREE.BoxGeometry(width * 0.34, h + 0.4, depth + 0.25),
      this.materials.terracotta,
      -width * 0.28,
      h / 2,
      0
    );

    // Balconies & windows per floor
    for (let f = 0; f < floors; f++) {
      const y = 1.6 + f * floorH;

      // Balcony slab
      this.addMesh(
        apt,
        new THREE.BoxGeometry(width * 0.55, 0.22, 1.4),
        this.materials.darkSteel,
        width * 0.16,
        y - 0.8,
        depth / 2 + 0.65,
        false
      );

      // Glass balcony railing
      this.addMesh(
        apt,
        new THREE.BoxGeometry(width * 0.55, 0.95, 0.08),
        this.materials.glassCurtain,
        width * 0.16,
        y - 0.25,
        depth / 2 + 1.3,
        false
      );
    }

    // Rooftop green garden deck
    this.addMesh(
      apt,
      new THREE.BoxGeometry(width + 0.4, 0.4, depth + 0.4),
      this.materials.turf,
      0,
      h + 0.2,
      0
    );

    return apt;
  }

  /**
   * 3. Modern Retail Mall / Supermarket with LED Marquee
   */
  createModernMall(config = {}) {
    const width = config.width || 22;
    const height = config.height || 7.5;
    const depth = config.depth || 14;

    const mall = new THREE.Group();

    this.addMesh(
      mall,
      new THREE.BoxGeometry(width, height, depth),
      this.materials.concrete,
      0,
      height / 2,
      0
    );

    // Wide glass storefront
    this.addMesh(
      mall,
      new THREE.BoxGeometry(width * 0.86, height * 0.52, 0.25),
      this.materials.glassCurtain,
      0,
      height * 0.28,
      depth / 2 + 0.08,
      false
    );

    // Cantilevered canopy over entrance
    this.addMesh(
      mall,
      new THREE.BoxGeometry(width * 0.92, 0.35, 3.2),
      this.materials.darkSteel,
      0,
      height * 0.58,
      depth / 2 + 1.4
    );

    // Animated LED Signboard
    const tex = this.createLedSignTexture(
      config.name || 'SARIT / JUNCTION PLAZA',
      '#111827',
      '#f59e0b'
    );
    const mat = new THREE.MeshBasicMaterial({ map: tex });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.72, 1.5), mat);
    board.position.set(0, height - 1.1, depth / 2 + 0.22);
    mall.add(board);

    this.animatedProps.push({
      type: 'signPulse',
      mesh: board,
      phase: config.phase || 0
    });

    return mall;
  }

  /**
   * 4. Modern Kenyan Bus / Matatu Terminus Hub
   */
  createModernTerminus(config = {}) {
    const width = config.width || 26;
    const height = config.height || 6.5;
    const depth = config.depth || 13;

    const hub = new THREE.Group();

    // Raised boarding platform
    this.addMesh(
      hub,
      new THREE.BoxGeometry(width + 2, 0.5, depth + 4),
      this.materials.brushedAluminum,
      0,
      0.25,
      0
    );

    // Main concourse block
    this.addMesh(
      hub,
      new THREE.BoxGeometry(width * 0.55, height * 0.8, depth * 0.7),
      this.materials.darkSteel,
      -width * 0.18,
      0.5 + (height * 0.4),
      -1.5
    );

    // Sweeping modern roof canopy over bus bays
    const canopy = this.addMesh(
      hub,
      new THREE.BoxGeometry(width + 1.5, 0.35, depth + 2.5),
      this.materials.kenyaGreen,
      0,
      height,
      0.5
    );
    canopy.rotation.x = 0.06;

    // Accent stripe in Kenyan red & gold
    this.addMesh(
      hub,
      new THREE.BoxGeometry(width + 1.55, 0.25, depth + 2.55),
      this.materials.kenyaRed,
      0,
      height - 0.25,
      0.5,
      false
    );

    const tex = this.createLedSignTexture(
      config.name || 'GREENLINE TERMINUS',
      '#052e16',
      '#facc15'
    );
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(width * 0.65, 1.45),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    sign.position.set(0, height + 0.95, depth / 2 + 1.4);
    hub.add(sign);

    return hub;
  }

  /**
   * Place a modern building at (x, y, z) facing the road.
   */
  placeBuilding(type, { x = 0, y = 0, z = 0, rotationY = 0, name, floors, phase = 0 } = {}) {
    let model;
    const cfg = { name, floors, phase };

    switch (type) {
      case 'tower':
        model = this.createModernTower(cfg);
        break;
      case 'apartment':
        model = this.createModernApartment(cfg);
        break;
      case 'mall':
        model = this.createModernMall(cfg);
        break;
      case 'terminus':
        model = this.createModernTerminus(cfg);
        break;
      default:
        model = this.createModernTower(cfg);
    }

    model.position.set(x, y, z);
    model.rotation.y = rotationY;
    this.group.add(model);
    this.placed.push(model);
    return model;
  }

  /**
   * Populate a modern Kenyan corridor (Nairobi CBD / Upper Hill / Highway hubs).
   */
  populateModernCorridor() {
    const corridor = [
      { type: 'terminus', x: -24, z: -45, rot: Math.PI / 2, name: 'CBD CENTRAL HUB', phase: 0.1 },
      { type: 'mall', x: 25, z: -75, rot: -Math.PI / 2, name: 'KICC / CBD PLAZA', phase: 0.5 },
      { type: 'tower', x: -26, z: -125, rot: Math.PI / 2, floors: 12, name: 'UPPER HILL TOWER', phase: 1.0 },
      { type: 'apartment', x: 26, z: -175, rot: -Math.PI / 2, floors: 7, phase: 1.4 },
      { type: 'tower', x: -28, z: -245, rot: Math.PI / 2, floors: 14, name: 'BRITAM / SKYLINE', phase: 2.0 },
      { type: 'mall', x: 27, z: -315, rot: -Math.PI / 2, name: 'WESTGATE MODERN', phase: 2.5 },
      { type: 'apartment', x: -26, z: -410, rot: Math.PI / 2, floors: 6, phase: 3.1 },
      { type: 'tower', x: 28, z: -510, rot: -Math.PI / 2, floors: 11, name: 'GIGIRI GLASS HUB', phase: 3.7 },
      { type: 'mall', x: -26, z: -690, rot: Math.PI / 2, name: 'NAIVASHA JUNCTION', phase: 4.2 },
      { type: 'terminus', x: 26, z: -980, rot: -Math.PI / 2, name: 'NAKURU EXPRESS HUB', phase: 4.8 }
    ];

    corridor.forEach(item => {
      this.placeBuilding(item.type, {
        x: item.x,
        y: 0,
        z: item.z,
        rotationY: item.rot,
        floors: item.floors,
        name: item.name,
        phase: item.phase
      });
    });
  }

  /**
   * "4D" frame update: animates time-based building properties.
   */
  update(elapsedTime, busSpeed = 0) {
    const speedBoost = 1 + Math.min(busSpeed / 60, 2);

    for (const prop of this.animatedProps) {
      if (prop.type === 'spinY' && prop.object) {
        prop.object.rotation.y += prop.speed * 0.016 * speedBoost;
      } else if (prop.type === 'pulseEmissive' && prop.material) {
        const wave = 0.5 + 0.5 * Math.sin(elapsedTime * 2.2 + prop.phase);
        prop.material.emissiveIntensity = 0.25 + wave * 1.15;
      } else if (prop.type === 'beacon' && prop.mesh) {
        const blink = Math.sin(elapsedTime * 5 + prop.phase) > 0.2;
        prop.mesh.visible = blink;
      } else if (prop.type === 'signPulse' && prop.mesh) {
        const s = 1 + 0.015 * Math.sin(elapsedTime * 3 + prop.phase);
        prop.mesh.scale.set(s, s, 1);
      }
    }
  }
}

export default ModernKenyanBuildings;
