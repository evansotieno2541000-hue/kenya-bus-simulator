
/**
 * Kenya Bus Simulator
 * Road Sign System
 *
 * Creates Kenyan-inspired road signage:
 * - Speed limits
 * - Town directions
 * - Warning signs
 * - Junction signs
 * - Overtaking restrictions
 * - Road information boards
 */

import * as THREE from 'three';

export class RoadSignSystem {
  constructor(scene, options = {}) {
    if (!scene || !scene.isScene) {
      throw new Error(
        'RoadSignSystem requires a THREE.Scene.'
      );
    }

    this.scene = scene;

    this.options = {
      roadCenterZ: -400,
      roadWidth: 14,
      defaultSide: 1,
      signSpacing: 100,
      ...options
    };

    this.group = new THREE.Group();
    this.group.name = 'KenyanRoadSigns';

    this.scene.add(this.group);

    this.signs = [];
    this.listeners = new Map();
    this.nextSignId = 1;
    this.disposed = false;

    this.materials = this.createMaterials();

    this.createStarterSigns();
  }

  /**
   * Shared materials.
   */
  createMaterials() {
    return {
      white: new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        roughness: 0.65
      }),

      red: new THREE.MeshStandardMaterial({
        color: '#D52121',
        roughness: 0.55
      }),

      yellow: new THREE.MeshStandardMaterial({
        color: '#FFD12D',
        roughness: 0.7
      }),

      green: new THREE.MeshStandardMaterial({
        color: '#087A3A',
        roughness: 0.6
      }),

      blue: new THREE.MeshStandardMaterial({
        color: '#1559A6',
        roughness: 0.6
      }),

      black: new THREE.MeshStandardMaterial({
        color: '#161616',
        roughness: 0.85
      }),

      metal: new THREE.MeshStandardMaterial({
        color: '#92999E',
        metalness: 0.75,
        roughness: 0.35
      })
    };
  }

  /**
   * Draw text onto a sign texture.
   */
  createTextTexture(
    lines,
    options = {}
  ) {
    const canvas = document.createElement('canvas');

    canvas.width = 512;
    canvas.height = 512;

    const context = canvas.getContext('2d');

    context.fillStyle = options.background || '#FFFFFF';
    context.fillRect(0, 0, 512, 512);

    if (options.borderColor) {
      context.strokeStyle = options.borderColor;
      context.lineWidth = 18;

      context.strokeRect(
        10,
        10,
        492,
        492
      );
    }

    const textLines = Array.isArray(lines)
      ? lines
      : [String(lines)];

    const fontSize = options.fontSize || 58;

    context.fillStyle = options.textColor || '#111111';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `bold ${fontSize}px Arial`;

    const lineHeight = fontSize * 1.2;

    const startY =
      256 -
      ((textLines.length - 1) * lineHeight) / 2;

    textLines.forEach((line, index) => {
      context.fillText(
        String(line),
        256,
        startY + index * lineHeight,
        460
      );
    });

    const texture = new THREE.CanvasTexture(canvas);

    texture.colorSpace = THREE.SRGBColorSpace;

    return texture;
  }

  /**
   * Create a textured sign panel.
   */
  createPanel(
    lines,
    config = {}
  ) {
    const width = config.width || 3;
    const height = config.height || 2;

    const texture = this.createTextTexture(
      lines,
      {
        background: config.background || '#FFFFFF',
        textColor: config.textColor || '#111111',
        borderColor: config.borderColor,
        fontSize: config.fontSize || 58
      }
    );

    const material = new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.DoubleSide
    });

    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      material
    );

    panel.userData.ownedTexture = texture;
    panel.userData.ownedMaterial = material;

    return panel;
  }

  /**
   * Build the supporting pole.
   */
  createPole(height = 3.5) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.07,
        0.09,
        height,
        10
      ),
      this.materials.metal
    );

    pole.position.y = height / 2;

    return pole;
  }

  /**
   * Create a circular sign.
   */
  createCircularSign(text, config = {}) {
    const group = new THREE.Group();

    const radius = config.radius || 0.85;

    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 48),
      config.background === 'red'
        ? this.materials.white
        : this.materials.white
    );

    disc.position.y = 3.6;
    group.add(disc);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(
        radius * 0.82,
        radius,
        48
      ),
      this.materials.red
    );

    ring.position.set(0, 3.6, 0.015);
    group.add(ring);

    const label = this.createPanel(
      [text],
      {
        width: radius * 1.55,
        height: radius * 1.55,
        background: '#FFFFFF',
        fontSize: 100
      }
    );

    label.position.set(0, 3.6, 0.025);
    group.add(label);

    group.add(this.createPole());

    return group;
  }

  /**
   * Create a triangular warning sign.
   */
  createWarningSign(text, config = {}) {
    const group = new THREE.Group();

    const shape = new THREE.Shape();

    shape.moveTo(0, 1.2);
    shape.lineTo(-1.1, -0.9);
    shape.lineTo(1.1, -0.9);
    shape.closePath();

    const geometry = new THREE.ShapeGeometry(shape);

    const border = new THREE.Mesh(
      geometry,
      this.materials.red
    );

    border.position.y = 4.0;
    group.add(border);

    const innerShape = new THREE.Shape();

    innerShape.moveTo(0, 1.0);
    innerShape.lineTo(-0.9, -0.75);
    innerShape.lineTo(0.9, -0.75);
    innerShape.closePath();

    const inner = new THREE.Mesh(
      new THREE.ShapeGeometry(innerShape),
      this.materials.yellow
    );

    inner.position.set(0, 4.0, 0.02);
    group.add(inner);

    const label = this.createPanel(
      [text],
      {
        width: 1.3,
        height: 1.3,
        background: '#FFD12D',
        fontSize: 90
      }
    );

    label.position.set(0, 4.0, 0.04);
    group.add(label);

    group.add(this.createPole(3.5));

    return group;
  }

  /**
   * Create a rectangular information sign.
   */
  createInformationSign(lines, config = {}) {
    const group = new THREE.Group();

    const panel = this.createPanel(
      lines,
      {
        width: config.width || 4,
        height: config.height || 2,
        background: config.background || '#087A3A',
        textColor: config.textColor || '#FFFFFF',
        fontSize: config.fontSize || 55
      }
    );

    panel.position.y = 4;
    group.add(panel);

    group.add(this.createPole(3.8));

    return group;
  }

  /**
   * Add a sign to the world.
   */
  addSign(config = {}) {
    this.ensureAvailable();

    const type = config.type || 'information';

    const x = Number(config.x) || 0;
    const z = Number(config.z) || 0;

    let model;

    switch (type) {
      case 'speed':
        model = this.createCircularSign(
          String(config.speedLimit || 80)
        );
        break;

      case 'warning':
        model = this.createWarningSign(
          config.symbol || '!'
        );
        break;

      case 'information':
        model = this.createInformationSign(
          config.lines || ['ROAD', 'SIGN']
        );
        break;

      case 'direction':
        model = this.createInformationSign(
          config.lines || ['DESTINATION'],
          {
            background: '#087A3A',
            width: 5,
            height: 2.2
          }
        );
        break;

      case 'restriction':
        model = this.createCircularSign(
          config.symbol || 'NO',
          { background: 'red' }
        );
        break;

      default:
        throw new Error(`Unknown road sign type: ${type}`);
    }

    model.position.set(x, 0, z);

    if (config.rotationY !== undefined) {
      model.rotation.y = config.rotationY;
    }

    this.group.add(model);

    const record = {
      id: this.nextSignId++,
      type,
      name: config.name || `${type} sign`,
      position: new THREE.Vector3(x, 0, z),
      speedLimit: config.speedLimit || null,
      lines: config.lines || [],
      model,
      active: true
    };

    this.signs.push(record);

    this.emit('signAdded', {
      id: record.id,
      type: record.type,
      name: record.name
    });

    return record;
  }

  /**
   * Create a starter collection of road signs.
   */
  createStarterSigns() {
    const center = this.options.roadCenterZ;
    const side = this.options.roadWidth / 2 + 3;

    // Residential area.
    this.addSign({
      type: 'speed',
      name: 'Residential speed limit',
      speedLimit: 40,
      x: side,
      z: center - 430
    });

    this.addSign({
      type: 'warning',
      name: 'Pedestrian crossing',
      symbol: '!',
      x: -side,
      z: center - 370
    });

    this.addSign({
      type: 'information',
      name: 'Town entrance',
      lines: ['KARIBU', 'TOWN'],
      x: side,
      z: center - 300
    });

    // Town centre.
    this.addSign({
      type: 'speed',
      name: 'Town speed limit',
      speedLimit: 50,
      x: side,
      z: center - 150
    });

    this.addSign({
      type: 'warning',
      name: 'Junction ahead',
      symbol: '+',
      x: -side,
      z: center - 90
    });

    this.addSign({
      type: 'restriction',
      name: 'No overtaking',
      symbol: 'NO',
      x: side,
      z: center - 40
    });

    // Highway.
    this.addSign({
      type: 'direction',
      name: 'Nairobi direction',
      lines: ['NAIROBI', 'THIKA'],
      x: -side,
      z: center + 120
    });

    this.addSign({
      type: 'speed',
      name: 'Highway speed limit',
      speedLimit: 80,
      x: side,
      z: center + 170
    });

    this.addSign({
      type: 'warning',
      name: 'Sharp bend',
      symbol: '↪',
      x: -side,
      z: center + 270
    });

    this.addSign({
      type: 'direction',
      name: 'Nakuru direction',
      lines: ['NAKURU', 'ELDORET'],
      x: side,
      z: center + 360
    });

    this.addSign({
      type: 'warning',
      name: 'Slippery road',
      symbol: '!',
      x: -side,
      z: center + 430
    });

    this.addSign({
      type: 'information',
      name: 'Rest area',
      lines: ['REST', 'AREA'],
      x: side,
      z: center + 520
    });
  }

  /**
   * Get the nearest sign.
   */
  getNearestSign(position, maxDistance = 30) {
    if (!position) {
      return null;
    }

    let nearest = null;
    let shortestDistance = maxDistance;

    for (const sign of this.signs) {
      if (!sign.active) {
        continue;
      }

      const distance = position.distanceTo(
        sign.position
      );

      if (distance < shortestDistance) {
        nearest = sign;
        shortestDistance = distance;
      }
    }

    return nearest
      ? {
          sign: nearest,
          distance: shortestDistance
        }
      : null;
  }

  /**
   * Get the nearest speed-limit sign.
   */
  getNearestSpeedSign(position, maxDistance = 100) {
    if (!position) {
      return null;
    }

    const candidates = this.signs
      .filter(sign =>
        sign.active &&
        sign.type === 'speed'
      )
      .map(sign => ({
        sign,
        distance: position.distanceTo(sign.position)
      }))
      .filter(item => item.distance <= maxDistance)
      .sort((a, b) => a.distance - b.distance);

    return candidates[0] || null;
  }

  /**
   * Find the active speed limit sign ahead of the player.
   */
  getSpeedLimitAhead(position) {
    if (!position) {
      return null;
    }

    const ahead = this.signs
      .filter(sign =>
        sign.active &&
        sign.type === 'speed' &&
        sign.position.z < position.z
      )
      .sort((a, b) =>
        b.position.z - a.position.z
      );

    const sign = ahead[0];

    return sign
      ? {
          speedLimit: sign.speedLimit,
          distance: Math.abs(
            position.z - sign.position.z
          ),
          name: sign.name
        }
      : null;
  }

  /**
   * Show signs as the player approaches.
   */
  updatePlayerProximity(position) {
    if (!position) {
      return;
    }

    for (const sign of this.signs) {
      if (!sign.active) {
        continue;
      }

      const distance = position.distanceTo(
        sign.position
      );

      if (distance <= 15 && !sign.wasNear) {
        sign.wasNear = true;

        this.emit('signApproached', {
          id: sign.id,
          type: sign.type,
          name: sign.name,
          speedLimit: sign.speedLimit
        });
      }

      if (distance > 20) {
        sign.wasNear = false;
      }
    }
  }

  /**
   * Add a sign for a particular destination.
   */
  addDestinationSign(destination, position) {
    this.ensureAvailable();

    return this.addSign({
      type: 'direction',
      name: `Direction to ${destination}`,
      lines: [String(destination).toUpperCase()],
      x: position.x,
      z: position.z
    });
  }

  /**
   * Remove a sign.
   */
  removeSign(id) {
    this.ensureAvailable();

    const index = this.signs.findIndex(
      sign => sign.id === id
    );

    if (index === -1) {
      return false;
    }

    const [sign] = this.signs.splice(index, 1);

    this.group.remove(sign.model);

    this.disposeObject(sign.model);

    this.emit('signRemoved', { id });

    return true;
  }

  /**
   * Get all sign information.
   */
  getSigns() {
    return this.signs.map(sign => ({
      id: sign.id,
      type: sign.type,
      name: sign.name,
      position: sign.position.clone(),
      speedLimit: sign.speedLimit,
      lines: [...sign.lines],
      active: sign.active
    }));
  }

  /**
   * Activate or deactivate a sign.
   */
  setSignActive(id, active) {
    this.ensureAvailable();

    const sign = this.signs.find(
      item => item.id === id
    );

    if (!sign) {
      return false;
    }

    sign.active = Boolean(active);
    sign.model.visible = sign.active;

    return true;
  }

  /**
   * Dispose owned sign resources.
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

  /**
   * Event registration.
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
          `RoadSignSystem event error: ${eventName}`,
          error
        );
      }
    });
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error(
        'RoadSignSystem has been disposed.'
      );
    }
  }

  /**
   * Release all sign resources.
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

    this.signs.length = 0;
    this.listeners.clear();

    this.disposed = true;
  }
}

export default RoadSignSystem;
