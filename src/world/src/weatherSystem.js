
import * as THREE from 'three';

/**
 * WeatherSystem
 *
 * Controls weather, lighting, fog and rain effects
 * for the Kenya Bus Simulator.
 */
export class WeatherSystem {
  constructor(scene, camera = null, options = {}) {
    if (!scene || !scene.isScene) {
      throw new Error(
        'WeatherSystem requires a valid THREE.Scene.'
      );
    }

    this.scene = scene;
    this.camera = camera;

    this.options = {
      rainCount: 1800,
      rainArea: 180,
      defaultWeather: 'sunny',
      ...options
    };

    this.weatherTypes = [
      'sunny',
      'cloudy',
      'rainy',
      'stormy',
      'foggy',
      'misty'
    ];

    this.currentWeather = null;
    this.rain = null;
    this.rainPositions = null;
    this.rainVelocities = null;

    this.cloudGroup = new THREE.Group();
    this.cloudGroup.name = 'WeatherClouds';

    this.weatherGroup = new THREE.Group();
    this.weatherGroup.name = 'WeatherEffects';

    this.scene.add(this.cloudGroup);
    this.scene.add(this.weatherGroup);

    this.originalFog = this.scene.fog;
    this.originalBackground = this.scene.background
      ? this.scene.background.clone()
      : null;

    this.ambientLight = null;
    this.sunLight = null;

    this.lightningTimer = 0;
    this.lightningDuration = 0;
    this.lightningActive = false;

    this.elapsedTime = 0;
    this.disposed = false;

    this.createWeatherLighting();
    this.createClouds();

    this.setWeather(this.options.defaultWeather);
  }

  /**
   * Create lighting controlled by the weather system.
   */
  createWeatherLighting() {
    this.ambientLight = new THREE.AmbientLight(
      0xffffff,
      0.65
    );

    this.sunLight = new THREE.DirectionalLight(
      0xffe1b3,
      1.5
    );

    this.sunLight.position.set(-80, 130, 70);

    this.scene.add(this.ambientLight);
    this.scene.add(this.sunLight);
  }

  /**
   * Generate soft stylized clouds.
   */
  createClouds() {
    const cloudMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1
    });

    const random = this.createRandom(7251);

    for (let i = 0; i < 22; i++) {
      const cloud = new THREE.Group();

      const puffCount = 3 + Math.floor(random() * 4);

      for (let j = 0; j < puffCount; j++) {
        const geometry = new THREE.SphereGeometry(
          5 + random() * 5,
          8,
          6
        );

        const puff = new THREE.Mesh(
          geometry,
          cloudMaterial
        );

        puff.position.set(
          (random() - 0.5) * 12,
          random() * 3,
          (random() - 0.5) * 7
        );

        puff.scale.y = 0.45;
        cloud.add(puff);
      }

      cloud.position.set(
        (random() - 0.5) * 240,
        55 + random() * 35,
        (random() - 0.5) * 240
      );

      cloud.userData.speed = 0.8 + random() * 1.2;

      this.cloudGroup.add(cloud);
    }

    this.cloudMaterial = cloudMaterial;
  }

  /**
   * Create a repeatable random generator.
   */
  createRandom(seed) {
    let value = seed >>> 0;

    return () => {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  /**
   * Create rain particles.
   */
  createRain() {
    if (this.rain) {
      return;
    }

    const count = this.options.rainCount;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count);

    const random = this.createRandom(9173);
    const area = this.options.rainArea;

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (random() - 0.5) * area;
      positions[i * 3 + 1] = random() * 80 + 10;
      positions[i * 3 + 2] = (random() - 0.5) * area;

      velocities[i] = 35 + random() * 45;
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );

    const material = new THREE.PointsMaterial({
      color: 0xc9e6ff,
      size: 0.16,
      transparent: true,
      opacity: 0.7,
      sizeAttenuation: true
    });

    this.rain = new THREE.Points(
      geometry,
      material
    );

    this.rain.name = 'RainParticles';

    this.rainPositions = positions;
    this.rainVelocities = velocities;

    this.weatherGroup.add(this.rain);
  }

  /**
   * Remove rain particles.
   */
  removeRain() {
    if (!this.rain) {
      return;
    }

    this.weatherGroup.remove(this.rain);

    this.rain.geometry.dispose();
    this.rain.material.dispose();

    this.rain = null;
    this.rainPositions = null;
    this.rainVelocities = null;
  }

  /**
   * Configure the selected weather.
   */
  setWeather(type) {
    this.ensureAvailable();

    if (!this.weatherTypes.includes(type)) {
      console.warn(`Unknown weather type: ${type}`);
      return false;
    }

    this.currentWeather = type;

    switch (type) {
      case 'sunny':
        this.applySunnyWeather();
        break;

      case 'cloudy':
        this.applyCloudyWeather();
        break;

      case 'rainy':
        this.applyRainyWeather();
        break;

      case 'stormy':
        this.applyStormyWeather();
        break;

      case 'foggy':
        this.applyFoggyWeather();
        break;

      case 'misty':
        this.applyMistyWeather();
        break;
    }

    return true;
  }

  /**
   * Bright Kenyan afternoon.
   */
  applySunnyWeather() {
    this.removeRain();

    this.ambientLight.intensity = 0.75;
    this.sunLight.intensity = 2.0;
    this.sunLight.color.set(0xffe0ad);

    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0x87ceeb, 180, 950);

    this.setCloudVisibility(0.25);
  }

  /**
   * Overcast afternoon.
   */
  applyCloudyWeather() {
    this.removeRain();

    this.ambientLight.intensity = 0.85;
    this.sunLight.intensity = 0.8;
    this.sunLight.color.set(0xc5d0dc);

    this.scene.background = new THREE.Color(0x9caab8);
    this.scene.fog = new THREE.Fog(0x9caab8, 120, 700);

    this.setCloudVisibility(1);
  }

  /**
   * Normal rainfall.
   */
  applyRainyWeather() {
    this.createRain();

    this.ambientLight.intensity = 0.55;
    this.sunLight.intensity = 0.45;
    this.sunLight.color.set(0xa9b7c8);

    this.scene.background = new THREE.Color(0x788b9c);
    this.scene.fog = new THREE.Fog(0x788b9c, 90, 480);

    this.setCloudVisibility(1);
  }

  /**
   * Dark storm conditions.
   */
  applyStormyWeather() {
    this.createRain();

    this.ambientLight.intensity = 0.3;
    this.sunLight.intensity = 0.2;
    this.sunLight.color.set(0x8d9aaf);

    this.scene.background = new THREE.Color(0x394653);
    this.scene.fog = new THREE.Fog(0x394653, 65, 350);

    this.setCloudVisibility(1);
  }

  /**
   * Dense fog.
   */
  applyFoggyWeather() {
    this.removeRain();

    this.ambientLight.intensity = 0.8;
    this.sunLight.intensity = 0.5;

    this.scene.background = new THREE.Color(0xbac4c9);
    this.scene.fog = new THREE.Fog(0xbac4c9, 15, 170);

    this.setCloudVisibility(0.4);
  }

  /**
   * Gentle early morning mist.
   */
  applyMistyWeather() {
    this.removeRain();

    this.ambientLight.intensity = 0.85;
    this.sunLight.intensity = 1.0;
    this.sunLight.color.set(0xffe6cb);

    this.scene.background = new THREE.Color(0xc5d1d0);
    this.scene.fog = new THREE.Fog(0xc5d1d0, 35, 300);

    this.setCloudVisibility(0.5);
  }

  /**
   * Control cloud visibility.
   */
  setCloudVisibility(opacity) {
    this.cloudGroup.visible = opacity > 0;

    this.cloudGroup.traverse(object => {
      if (!object.isMesh) {
        return;
      }

      object.material.transparent = opacity < 1;
      object.material.opacity = opacity;
    });
  }

  /**
   * Move rain particles downwards.
   */
  updateRain(deltaTime) {
    if (!this.rain || !this.rainPositions) {
      return;
    }

    const count = this.rainVelocities.length;
    const area = this.options.rainArea;

    for (let i = 0; i < count; i++) {
      const yIndex = i * 3 + 1;
      const zIndex = i * 3 + 2;

      this.rainPositions[yIndex] -=
        this.rainVelocities[i] * deltaTime;

      this.rainPositions[zIndex] +=
        deltaTime * 3;

      if (this.rainPositions[yIndex] < 0) {
        this.rainPositions[yIndex] = 70 +
          Math.random() * 30;

        this.rainPositions[i * 3] =
          (Math.random() - 0.5) * area;

        this.rainPositions[zIndex] =
          (Math.random() - 0.5) * area;
      }
    }

    this.rain.geometry.attributes.position.needsUpdate = true;
  }

  /**
   * Animate clouds across the sky.
   */
  updateClouds(deltaTime) {
    this.cloudGroup.children.forEach(cloud => {
      cloud.position.x +=
        cloud.userData.speed * deltaTime;

      if (cloud.position.x > 150) {
        cloud.position.x = -150;
      }
    });
  }

  /**
   * Trigger a brief lightning flash during storms.
   */
  updateLightning(deltaTime) {
    if (this.currentWeather !== 'stormy') {
      this.lightningActive = false;
      return;
    }

    this.lightningTimer -= deltaTime;

    if (this.lightningTimer <= 0) {
      this.lightningTimer = 4 + Math.random() * 8;
      this.lightningDuration = 0.12;
      this.lightningActive = true;
    }

    if (this.lightningActive) {
      this.lightningDuration -= deltaTime;

      this.sunLight.intensity = 4.5;

      if (this.lightningDuration <= 0) {
        this.lightningActive = false;
        this.sunLight.intensity = 0.2;
      }
    }
  }

  /**
   * Follow the player's bus with the weather effects.
   */
  followCamera() {
    if (!this.camera || !this.rain) {
      return;
    }

    this.rain.position.copy(this.camera.position);
    this.cloudGroup.position.x = 0;
  }

  /**
   * Update all weather effects.
   *
   * Call this inside the main animation loop.
   */
  update(deltaTime) {
    this.ensureAvailable();

    if (!Number.isFinite(deltaTime) || deltaTime <= 0) {
      return;
    }

    const dt = Math.min(deltaTime, 0.1);

    this.elapsedTime += dt;

    this.updateClouds(dt);
    this.updateRain(dt);
    this.updateLightning(dt);
    this.followCamera();
  }

  /**
   * Return current weather details.
   */
  getWeatherInfo() {
    return {
      weather: this.currentWeather,
      raining: Boolean(this.rain),
      cloudsVisible: this.cloudGroup.visible,
      lightningActive: this.lightningActive
    };
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error(
        'WeatherSystem has already been disposed.'
      );
    }
  }

  /**
   * Clean up weather resources.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    this.removeRain();

    this.scene.remove(this.cloudGroup);
    this.scene.remove(this.weatherGroup);

    this.cloudGroup.traverse(object => {
      if (object.geometry) {
        object.geometry.dispose();
      }
    });

    if (this.cloudMaterial) {
      this.cloudMaterial.dispose();
    }

    this.scene.remove(this.ambientLight);
    this.scene.remove(this.sunLight);

    this.scene.fog = this.originalFog;
    this.scene.background = this.originalBackground;

    this.disposed = true;
  }
}

export default WeatherSystem;
