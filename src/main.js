import * as THREE from 'three';
import { KenyaEnvironmentBuilder } from './environmentBuilder.js';

/* ==========================================
   KENYA BUS SIMULATOR
   Main 3D Game Engine
========================================== */

class KenyaBusSimulator {
  constructor() {
    this.canvas = document.querySelector('#game-canvas');

    if (!this.canvas) {
      throw new Error('Game canvas #game-canvas was not found.');
    }

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.envBuilder = null;
    this.clock = new THREE.Clock();

    this.isRunning = false;
    this.isPaused = false;

    this.player = {
      money: 25000,
      speed: 0,
      selectedBus: 'matatu-purple',
      location: 'Nairobi CBD'
    };

    this.keys = {
      accelerate: false,
      brake: false,
      left: false,
      right: false
    };

    this.init();
  }

  init() {
    this.createScene();
    this.createCamera();
    this.createRenderer();
    this.createLighting();
    this.createGround();
    this.createRoad();
    this.createEnvironment();
    this.createTestBus();
    this.setupControls();
    this.setupMenus();
    this.setupResize();

    this.updateMoney();
    this.hideLoadingScreen();

    this.animate();

    console.log('Kenya Bus Simulator engine initialized!');
  }

  /* SCENE */

  createScene() {
    this.scene = new THREE.Scene();

    this.scene.background = new THREE.Color(0x91c9ef);

    this.scene.fog = new THREE.Fog(
      0x91c9ef,
      120,
      700
    );
  }

  /* CAMERA */

  createCamera() {
    this.camera = new THREE.PerspectiveCamera(
      65,
      window.innerWidth / window.innerHeight,
      0.1,
      1200
    );

    this.camera.position.set(0, 6, 13);

    this.camera.lookAt(0, 1, 0);
  }

  /* RENDERER */

  createRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });

    this.renderer.setSize(
      window.innerWidth,
      window.innerHeight
    );

    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 2)
    );

    this.renderer.shadowMap.enabled = true;

    this.renderer.shadowMap.type =
      THREE.PCFSoftShadowMap;

    this.renderer.outputColorSpace =
      THREE.SRGBColorSpace;

    this.renderer.toneMapping =
      THREE.ACESFilmicToneMapping;

    this.renderer.toneMappingExposure = 1.15;
  }

  /* LIGHTING */

  createLighting() {
    const skyLight = new THREE.HemisphereLight(
      0xc5e5ff,
      0x51402d,
      2
    );

    this.scene.add(skyLight);

    const sunlight = new THREE.DirectionalLight(
      0xffe2a6,
      3
    );

    sunlight.position.set(80, 120, 60);

    sunlight.castShadow = true;

    sunlight.shadow.mapSize.set(2048, 2048);

    sunlight.shadow.camera.left = -100;
    sunlight.shadow.camera.right = 100;
    sunlight.shadow.camera.top = 100;
    sunlight.shadow.camera.bottom = -100;

    this.scene.add(sunlight);
  }

  /* GROUND */

  createGround() {
    const groundGeometry = new THREE.PlaneGeometry(
      1200,
      1200
    );

    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x547d43,
      roughness: 1
    });

    const ground = new THREE.Mesh(
      groundGeometry,
      groundMaterial
    );

    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.12;
    ground.receiveShadow = true;

    this.scene.add(ground);
  }

  /* TEST ROAD */

  createRoad() {
    const roadGeometry = new THREE.PlaneGeometry(
      14,
      1000
    );

    const roadMaterial = new THREE.MeshStandardMaterial({
      color: 0x292b31,
      roughness: 0.95
    });

    const road = new THREE.Mesh(
      roadGeometry,
      roadMaterial
    );

    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -450);
    road.receiveShadow = true;

    this.scene.add(road);

    this.createRoadMarkings();
  }

  createRoadMarkings() {
    const lineMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff
    });

    for (let i = 0; i < 50; i++) {
      const line = new THREE.Mesh(
        new THREE.PlaneGeometry(0.18, 7),
        lineMaterial
      );

      line.rotation.x = -Math.PI / 2;

      line.position.set(
        0,
        0.025,
        20 - i * 18
      );

      this.scene.add(line);
    }
  }

  /* KENYAN ENVIRONMENT & BUILDINGS */

  createEnvironment() {
    this.envBuilder = new KenyaEnvironmentBuilder(this.scene, {
      enableWorld: false
    });

    this.envBuilder.buildStarterEnvironment();

    // Place a nearby street of Kenyan shops/kiosks along both sides of the road
    const buildingsManager = this.envBuilder.getBuildingsManager();
    if (buildingsManager) {
      buildingsManager.createShoppingStreet({
        count: 10,
        spacing: 18,
        zStart: -35,
        sideOffset: 16
      });
    }
  }

  /* TEMPORARY TEST BUS */

  createTestBus() {
    this.bus = new THREE.Group();

    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0x7623d9,
      metalness: 0.35,
      roughness: 0.4
    });

    const windowMaterial = new THREE.MeshStandardMaterial({
      color: 0x142a43,
      metalness: 0.6,
      roughness: 0.2
    });

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 2.1, 6),
      bodyMaterial
    );

    body.position.y = 1.65;
    body.castShadow = true;

    this.bus.add(body);

    const upperBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.75, 5.5),
      bodyMaterial
    );

    upperBody.position.y = 3.05;
    upperBody.castShadow = true;

    this.bus.add(upperBody);

    const frontWindow = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 0.65, 0.08),
      windowMaterial
    );

    frontWindow.position.set(0, 2.65, 3.04);

    this.bus.add(frontWindow);

    const rearWindow = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 0.65, 0.08),
      windowMaterial
    );

    rearWindow.position.set(0, 2.65, -3.04);

    this.bus.add(rearWindow);

    this.createBusWheels();

    this.bus.position.set(0, 0, 0);

    this.scene.add(this.bus);
  }

  createBusWheels() {
    const wheelMaterial = new THREE.MeshStandardMaterial({
      color: 0x111111,
      roughness: 0.9
    });

    const wheelPositions = [
      [-1.3, 0.65, 2],
      [1.3, 0.65, 2],
      [-1.3, 0.65, -2],
      [1.3, 0.65, -2]
    ];

    wheelPositions.forEach(position => {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(
          0.55,
          0.55,
          0.3,
          24
        ),
        wheelMaterial
      );

      wheel.rotation.z = Math.PI / 2;

      wheel.position.set(...position);

      wheel.castShadow = true;

      this.bus.add(wheel);
    });
  }

  /* KEYBOARD AND TOUCH CONTROLS */

  setupControls() {
    window.addEventListener('keydown', event => {
      this.setKey(event.key, true);
    });

    window.addEventListener('keyup', event => {
      this.setKey(event.key, false);
    });

    this.bindHoldButton(
      '#accelerate-button',
      'accelerate'
    );

    this.bindHoldButton(
      '#brake-button',
      'brake'
    );

    this.bindHoldButton(
      '#left-button',
      'left'
    );

    this.bindHoldButton(
      '#right-button',
      'right'
    );
  }

  setKey(key, pressed) {
    const normalized = key.toLowerCase();

    if (normalized === 'w' || normalized === 'arrowup') {
      this.keys.accelerate = pressed;
    }

    if (normalized === 's' || normalized === 'arrowdown') {
      this.keys.brake = pressed;
    }

    if (normalized === 'a' || normalized === 'arrowleft') {
      this.keys.left = pressed;
    }

    if (normalized === 'd' || normalized === 'arrowright') {
      this.keys.right = pressed;
    }

    if (normalized === 'escape' && pressed) {
      this.togglePause();
    }
  }

  bindHoldButton(selector, control) {
    const button = document.querySelector(selector);

    if (!button) return;

    const start = event => {
      event.preventDefault();
      this.keys[control] = true;
    };

    const stop = () => {
      this.keys[control] = false;
    };

    button.addEventListener('pointerdown', start);
    button.addEventListener('pointerup', stop);
    button.addEventListener('pointerleave', stop);
    button.addEventListener('pointercancel', stop);
  }

  /* MENU CONNECTIONS */

  setupMenus() {
    this.bindButton('#play-button', () => {
      this.startDriving();
    });

    this.bindButton('#garage-button', () => {
      this.showScreen('#garage-screen');
    });

    this.bindButton('#settings-button', () => {
      this.showScreen('#settings-screen');
    });

    this.bindButton('#resume-button', () => {
      this.resumeGame();
    });

    this.bindButton('#exit-button', () => {
      this.exitToMenu();
    });

    this.bindButton('#select-vehicle-button', () => {
      this.showScreen('#main-menu');
    });
  }

  bindButton(selector, callback) {
    const button = document.querySelector(selector);

    if (button) {
      button.addEventListener('click', callback);
    }
  }

  showScreen(selector) {
    document.querySelectorAll('.screen').forEach(screen => {
      screen.classList.remove('active');
    });

    const target = document.querySelector(selector);

    if (target) {
      target.classList.add('active');
    }
  }

  startDriving() {
    this.showScreen('#dashboard');
    this.isRunning = true;
    this.isPaused = false;
  }

  togglePause() {
    if (!this.isRunning) return;

    this.isPaused = !this.isPaused;

    const pauseMenu = document.querySelector('#pause-menu');

    if (pauseMenu) {
      pauseMenu.classList.toggle(
        'active',
        this.isPaused
      );
    }

    this.keys.accelerate = false;
    this.keys.brake = false;
    this.keys.left = false;
    this.keys.right = false;
  }

  resumeGame() {
    this.isPaused = false;

    const pauseMenu = document.querySelector('#pause-menu');

    if (pauseMenu) {
      pauseMenu.classList.remove('active');
    }
  }

  exitToMenu() {
    this.isRunning = false;
    this.isPaused = false;

    const pauseMenu = document.querySelector('#pause-menu');

    if (pauseMenu) {
      pauseMenu.classList.remove('active');
    }

    this.showScreen('#main-menu');
  }

  /* DRIVING UPDATE */

  updateDriving(delta) {
    if (!this.isRunning || this.isPaused) return;

    if (this.keys.accelerate) {
      this.player.speed += 12 * delta;
    } else {
      this.player.speed -= 5 * delta;
    }

    if (this.keys.brake) {
      this.player.speed -= 24 * delta;
    }

    this.player.speed = THREE.MathUtils.clamp(
      this.player.speed,
      0,
      120
    );

    if (this.keys.left) {
      this.bus.rotation.y += 0.8 * delta;
    }

    if (this.keys.right) {
      this.bus.rotation.y -= 0.8 * delta;
    }

    const forward = new THREE.Vector3(0, 0, -1);

    forward.applyQuaternion(this.bus.quaternion);

    this.bus.position.addScaledVector(
      forward,
      this.player.speed * delta * 0.18
    );

    this.updateCamera();
    this.updateDashboard();
  }

  updateCamera() {
    const targetPosition = new THREE.Vector3(
      this.bus.position.x,
      this.bus.position.y + 6,
      this.bus.position.z + 13
    );

    this.camera.position.lerp(
      targetPosition,
      0.08
    );

    const lookTarget = new THREE.Vector3(
      this.bus.position.x,
      this.bus.position.y + 1.5,
      this.bus.position.z
    );

    this.camera.lookAt(lookTarget);
  }

  updateDashboard() {
    const speedElement = document.querySelector('#speed-value');

    if (speedElement) {
      speedElement.textContent = Math.round(this.player.speed);
    }

    const locationElement = document.querySelector('#current-location');

    if (locationElement) {
      locationElement.textContent = this.player.location;
    }

    const moneyElement = document.querySelector('#dashboard-money');

    if (moneyElement) {
      moneyElement.textContent = this.player.money.toLocaleString();
    }
  }

  updateMoney() {
    const moneyElement = document.querySelector('#player-money');

    if (moneyElement) {
      moneyElement.textContent =
        this.player.money.toLocaleString();
    }
  }

  /* WINDOW RESIZING */

  setupResize() {
    window.addEventListener('resize', () => {
      this.camera.aspect =
        window.innerWidth / window.innerHeight;

      this.camera.updateProjectionMatrix();

      this.renderer.setSize(
        window.innerWidth,
        window.innerHeight
      );

      this.renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2)
      );
    });
  }

  /* LOADING SCREEN */

  hideLoadingScreen() {
    const loadingScreen =
      document.querySelector('#loading-screen');

    if (!loadingScreen) return;

    loadingScreen.style.opacity = '0';

    setTimeout(() => {
      loadingScreen.style.display = 'none';
    }, 500);
  }

  /* MAIN ANIMATION LOOP */

  animate() {
    requestAnimationFrame(() => this.animate());

    const delta = Math.min(
      this.clock.getDelta(),
      0.05
    );

    this.updateDriving(delta);

    this.renderer.render(
      this.scene,
      this.camera
    );
  }
}

/* START GAME */

window.addEventListener('DOMContentLoaded', () => {
  try {
    window.kenyaBusGame = new KenyaBusSimulator();
  } catch (error) {
    console.error(
      'Failed to start Kenya Bus Simulator:',
      error
    );

    const status = document.querySelector('#loading-status');

    if (status) {
      status.textContent =
        'Game loading failed. Please refresh the page.';
    }
  }
});
