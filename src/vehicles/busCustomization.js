
import * as THREE from 'three';

/**
 * Kenya Bus Simulator
 * Bus Customization System
 *
 * Provides paint, trim, stripes, roof panels,
 * and custom names for player-owned vehicles.
 *
 * Styles are original game designs, not official
 * liveries or replicas of real bus operators.
 */
export class BusCustomization {
  constructor(options = {}) {
    this.options = {
      defaultPaint: 0x7027d9,
      defaultTrim: 0xffffff,
      maxDecals: 20,
      ...options
    };

    this.vehicles = new Map();
    this.presets = this.createPresets();
    this.nextVehicleId = 1;
  }

  /**
   * Original Kenyan-inspired customization presets.
   */
  createPresets() {
    return {
      moneyFestInspired: {
        name: 'Purple Festival',
        paint: 0x7027d9,
        trim: 0xe9b8ff,
        stripe: 0xffd700,
        roof: 0x25103f,
        description: 'Purple paint with golden accents.'
      },

      oppositeInspired: {
        name: 'Neon Street',
        paint: 0x171717,
        trim: 0xeeeeee,
        stripe: 0x00e5ff,
        roof: 0x292929,
        description: 'Dark paint with bright neon details.'
      },

      safari: {
        name: 'Safari Gold',
        paint: 0x98702e,
        trim: 0xffdf91,
        stripe: 0x292929,
        roof: 0x66502c,
        description: 'Warm golden touring style.'
      },

      coastal: {
        name: 'Coastal Blue',
        paint: 0x087ca7,
        trim: 0xffffff,
        stripe: 0x45d9d0,
        roof: 0x06445e,
        description: 'Ocean-inspired blue and white.'
      },

      express: {
        name: 'Highway Express',
        paint: 0xc82c37,
        trim: 0xffffff,
        stripe: 0xffd700,
        roof: 0x292929,
        description: 'Bold red long-distance coach style.'
      },

      classic: {
        name: 'Classic White',
        paint: 0xf1f0e9,
        trim: 0x303030,
        stripe: 0x7027d9,
        roof: 0xe1e1e1,
        description: 'Clean white body with purple details.'
      }
    };
  }

  /**
   * Register a vehicle for customization.
   */
  registerVehicle(vehicle, name = 'Player Bus') {
    this.validateVehicle(vehicle);

    const id = `bus-${this.nextVehicleId++}`;

    this.vehicles.set(id, {
      id,
      vehicle,
      name,
      originalMaterials: new Map(),
      customObjects: [],
      decals: [],
      preset: null,
      paint: this.options.defaultPaint,
      trim: this.options.defaultTrim,
      stripe: null,
      roof: null
    });

    vehicle.userData.customizationId = id;
    vehicle.userData.customName = name;

    return id;
  }

  /**
   * Check that the supplied object is a Three.js vehicle.
   */
  validateVehicle(vehicle) {
    if (!vehicle || !vehicle.isObject3D) {
      throw new Error(
        'A valid THREE.Object3D vehicle is required.'
      );
    }
  }

  /**
   * Get a registered vehicle record.
   */
  getRecord(vehicleId) {
    const record = this.vehicles.get(vehicleId);

    if (!record) {
      throw new Error(
        `Vehicle "${vehicleId}" is not registered.`
      );
    }

    return record;
  }

  /**
   * Set body paint colour.
   */
  setPaint(vehicleId, color) {
    const record = this.getRecord(vehicleId);
    const paintColor = new THREE.Color(color);

    record.vehicle.traverse(object => {
      if (!object.isMesh || !object.material) {
        return;
      }

      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];

      materials.forEach(material => {
        if (!material.color) {
          return;
        }

        if (!record.originalMaterials.has(material)) {
          record.originalMaterials.set(
            material,
            material.color.clone()
          );
        }

        // Avoid painting glass, tyres, lights and interior.
        const protectedMaterial =
          material.transparent ||
          material.emissive?.getHex() === 0xffc45c ||
          material.emissive?.getHex() === 0xc90000;

        if (!protectedMaterial) {
          material.color.copy(paintColor);
          material.needsUpdate = true;
        }
      });
    });

    record.paint = paintColor.getHex();

    return record.paint;
  }

  /**
   * Restore the original material colours.
   */
  restoreOriginalPaint(vehicleId) {
    const record = this.getRecord(vehicleId);

    record.originalMaterials.forEach((color, material) => {
      if (material.color) {
        material.color.copy(color);
        material.needsUpdate = true;
      }
    });

    record.paint = this.options.defaultPaint;

    return true;
  }

  /**
   * Add a decorative stripe on both sides.
   */
  addSideStripes(vehicleId, color = 0xffd700) {
    const record = this.getRecord(vehicleId);
    const dimensions = record.vehicle.userData.dimensions;

    if (!dimensions) {
      return false;
    }

    this.removeCustomType(record, 'stripe');

    const material = new THREE.MeshStandardMaterial({
      color,
      metalness: 0.3,
      roughness: 0.4
    });

    const { width, length } = dimensions;

    [-1, 1].forEach(side => {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(
          0.055,
          0.15,
          length * 0.86
        ),
        material
      );

      stripe.position.set(
        side * (width / 2 + 0.04),
        1.15,
        0
      );

      stripe.castShadow = true;
      stripe.userData.customType = 'stripe';

      record.vehicle.add(stripe);
      record.customObjects.push(stripe);
    });

    record.stripe = new THREE.Color(color).getHex();

    return true;
  }

  /**
   * Add a coloured roof panel.
   */
  setRoofColor(vehicleId, color = 0x252525) {
    const record = this.getRecord(vehicleId);
    const dimensions = record.vehicle.userData.dimensions;

    if (!dimensions) {
      return false;
    }

    this.removeCustomType(record, 'roof');

    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.5
    });

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(
        dimensions.width * 0.92,
        0.08,
        dimensions.length * 0.9
      ),
      material
    );

    roof.position.set(
      0,
      dimensions.height * 1.03,
      0
    );

    roof.userData.customType = 'roof';
    roof.castShadow = true;

    record.vehicle.add(roof);
    record.customObjects.push(roof);

    record.roof = new THREE.Color(color).getHex();

    return true;
  }

  /**
   * Apply a complete style preset.
   */
  applyPreset(vehicleId, presetName) {
    const record = this.getRecord(vehicleId);
    const preset = this.presets[presetName];

    if (!preset) {
      throw new Error(
        `Unknown customization preset: ${presetName}`
      );
    }

    this.setPaint(vehicleId, preset.paint);

    this.addSideStripes(
      vehicleId,
      preset.stripe
    );

    this.setRoofColor(
      vehicleId,
      preset.roof
    );

    record.trim = preset.trim;
    record.preset = presetName;

    record.vehicle.userData.customStyle =
      preset.name;

    return this.getCustomizationInfo(vehicleId);
  }

  /**
   * Remove custom objects of a selected type.
   */
  removeCustomType(record, type) {
    const remaining = [];

    record.customObjects.forEach(object => {
      if (object.userData.customType === type) {
        record.vehicle.remove(object);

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
      } else {
        remaining.push(object);
      }
    });

    record.customObjects = remaining;
  }

  /**
   * Add a simple decorative decal.
   */
  addDecal(vehicleId, text, options = {}) {
    const record = this.getRecord(vehicleId);

    if (record.decals.length >= this.options.maxDecals) {
      return false;
    }

    const label = String(text || '').trim();

    if (!label) {
      return false;
    }

    const {
      color = '#ffffff',
      background = '#7027d9',
      side = 1,
      height = 1.9,
      position = 0
    } = options;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;

    const context = canvas.getContext('2d');

    if (!context) {
      return false;
    }

    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = color;
    context.font = 'bold 46px Arial';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(
      label.slice(0, 24),
      canvas.width / 2,
      canvas.height / 2,
      480
    );

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      side: THREE.DoubleSide
    });

    const dimensions = record.vehicle.userData.dimensions;

    if (!dimensions) {
      material.dispose();
      texture.dispose();
      return false;
    }

    const decal = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 0.6),
      material
    );

    decal.position.set(
      side * (dimensions.width / 2 + 0.045),
      height,
      position
    );

    decal.rotation.y = side === 1
      ? Math.PI / 2
      : -Math.PI / 2;

    decal.userData.customType = 'decal';

    record.vehicle.add(decal);
    record.customObjects.push(decal);

    record.decals.push({
      text: label,
      object: decal
    });

    return decal;
  }

  /**
   * Change the bus's displayed name.
   */
  setVehicleName(vehicleId, name) {
    const record = this.getRecord(vehicleId);
    const cleanName = String(name || '').trim();

    if (!cleanName || cleanName.length > 32) {
      return false;
    }

    record.name = cleanName;
    record.vehicle.userData.customName = cleanName;

    return cleanName;
  }

  /**
   * Return customization information.
   */
  getCustomizationInfo(vehicleId) {
    const record = this.getRecord(vehicleId);

    return {
      id: record.id,
      name: record.name,
      paint: `#${record.paint.toString(16).padStart(6, '0')}`,
      trim: record.trim,
      stripe: record.stripe,
      roof: record.roof,
      preset: record.preset,
      decals: record.decals.map(item => item.text)
    };
  }

  /**
   * Return all available preset names.
   */
  getAvailablePresets() {
    return Object.entries(this.presets).map(
      ([id, preset]) => ({
        id,
        name: preset.name,
        description: preset.description
      })
    );
  }

  /**
   * Unregister a vehicle and remove its custom parts.
   */
  unregisterVehicle(vehicleId) {
    const record = this.getRecord(vehicleId);

    record.customObjects.forEach(object => {
      record.vehicle.remove(object);

      object.traverse(child => {
        if (child.geometry) {
          child.geometry.dispose();
        }

        if (child.material) {
          const materials = Array.isArray(child.material)
            ? child.material
            : [child.material];

          materials.forEach(material => {
            if (material.map) {
              material.map.dispose();
            }

            material.dispose();
          });
        }
      });
    });

    record.originalMaterials.clear();

    delete record.vehicle.userData.customizationId;

    this.vehicles.delete(vehicleId);

    return true;
  }

  /**
   * Release all registered customization data.
   */
  dispose() {
    for (const vehicleId of [...this.vehicles.keys()]) {
      this.unregisterVehicle(vehicleId);
    }
  }
}

export default BusCustomization;
