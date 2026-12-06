import * as THREE from 'three';

/* ==========================================
   KENYA BUS SIMULATOR
   Main 3D Engine (PC + Sideways Mobile)
========================================== */

const VEHICLES = [
  {
    id: 'matatu-purple',
    name: 'Manyanga Nganya (33-Seater)',
    description: 'Fast Nairobi street matatu with purple & gold livery.',
    bodyColor: 0x7623d9,
    accentColor: 0xfacc15,
    maxSpeed: 125,
    accel: 16,
    turnSpeed: 1.05,
    length: 6.2
  },
  {
    id: 'super-metro',
    name: 'Super Metro City Bus',
    description: 'Smooth orange & white commuter bus for city stages.',
    bodyColor: 0xe66718,
    accentColor: 0xf8fafc,
    maxSpeed: 105,
    accel: 12,
    turnSpeed: 0.85,
    length: 7.5
  },
  {
    id: 'eazy-coach',
    name: 'Eazy Coach Express (45-Seater)',
    description: 'Long-distance highway coach for Nairobi–Nakuru routes.',
    bodyColor: 0x166534,
    accentColor: 0xfacc15,
    maxSpeed: 135,
    accel: 13,
    turnSpeed: 0.78,
    length: 8.6
  }
];

class KenyaBusSimulator {
  constructor() {
    this.canvas = document.querySelector('#game-canvas');
    if (!this.canvas) {
      throw new Error('Game canvas #game-canvas was not found.');
    }

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.sunlight = null;
    this.bus = null;
    this.clock = new THREE.Clock();

    this.isRunning = false;
    this.isPaused = false;
    this.cameraMode = 0;
    this.busStages = [];
    this.traffic = [];
    this.audioCtx = null;

    this.player = {
      money: 25000,
      speed: 0,
      selectedBus: 'matatu-purple',
      location: 'NAIROBI CBD & UPPER HILL'
    };

    this.keys = {
      accelerate: false,
      brake: false,
      left: false,
      right: false
    };

    this.init();
  }

  getPrefs() {
    return (
      window.KBSControllerConfig || {
        controllerMode: 'auto',
        layoutSide: 'standard',
        sensitivity: 100,
        showActionButtons: true,
        haptics: true,
        sound: true,
        shadows: true
      }
    );
  }

  init() {
    try {
      this.createScene();
      this.createCamera();
      this.createRenderer();
      this.createLighting();
      this.createGroundAndRoad();
      this.createModernCityBlocks();
      this.createBusStages();
      this.createTraffic();
      this.buildSelectedBus();
      this.renderGarage();
      this.setupControls();
      this.setupMenus();
      this.setupSettingsSync();
      this.setupResize();
      this.updateMoneyUI();
      this.animate();
    } finally {
      this.hideLoadingScreen();
    }
  }

  /* ==========================================
     SCENE, CAMERA, RENDERER & LIGHTING
  ========================================== */

  createScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8ecae6);
    this.scene.fog = new THREE.Fog(0x8ecae6, 140, 750);
  }

  createCamera() {
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    this.camera = new THREE.PerspectiveCamera(65, w / h, 0.1, 1400);
    this.camera.position.set(0, 6.2, 13.5);
    this.camera.lookAt(0, 1.8, -6);
  }

  createRenderer() {
    const prefs = this.getPrefs();
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });

    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = Boolean(prefs.shadows);
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
  }

  createLighting() {
    const prefs = this.getPrefs();
    const hemi = new THREE.HemisphereLight(0xd8f3dc, 0x5c4033, 1.9);
    this.scene.add(hemi);

    this.sunlight = new THREE.DirectionalLight(0xffe5b4, 2.8);
    this.sunlight.position.set(80, 120, 60);
    this.sunlight.castShadow = Boolean(prefs.shadows);
    this.sunlight.shadow.mapSize.set(2048, 2048);
    this.sunlight.shadow.camera.left = -140;
    this.sunlight.shadow.camera.right = 140;
    this.sunlight.shadow.camera.top = 140;
    this.sunlight.shadow.camera.bottom = -140;
    this.scene.add(this.sunlight);
  }

  /* ==========================================
     GROUND, ROAD & MODERN BUILDINGS
  ========================================== */

  createGroundAndRoad() {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1600, 1600),
      new THREE.MeshStandardMaterial({ color: 0x4f7d3a, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.12;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 1400),
      new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.92 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -650);
    road.receiveShadow = true;
    this.scene.add(road);

    const dashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 75; i++) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 7), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.025, 20 - i * 18);
      this.scene.add(dash);
    }
  }

  createModernCityBlocks() {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.15,
      metalness: 0.35
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.75
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.4,
      metalness: 0.4
    });

    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -35 - i * 58;
      const x = side * (22 + (i % 3) * 4);
      const floors = 4 + (i % 8);
      const h = floors * 3.4;
      const w = 12 + (i % 3) * 3;
      const d = 11;

      const bldg = new THREE.Group();

      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat);
      body.position.y = h / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      bldg.add(body);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.5, d + 0.4), steelMat);
      trim.position.y = h;
      bldg.add(trim);

      const signBand = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 1.1, 0.2), accentMat);
      signBand.position.set(0, 2.4, side > 0 ? -d / 2 - 0.12 : d / 2 + 0.12);
      bldg.add(signBand);

      bldg.position.set(x, 0, z);
      this.scene.add(bldg);
    }
  }

  createBusStages() {
    const stages = [
      { name: 'Kencom Stage', z: -90, fare: 500 },
      { name: 'Globe Stage', z: -230, fare: 750 },
      { name: 'Westlands Stage', z: -410, fare: 1000 },
      { name: 'Naivasha Stop', z: -680, fare: 1500 },
      { name: 'Nakuru Terminus', z: -980, fare: 2500 }
    ];

    const ringGeo = new THREE.RingGeometry(2.4, 3.1, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide });

    stages.forEach(stage => {
      const zone = new THREE.Mesh(ringGeo, ringMat);
      zone.rotation.x = -Math.PI / 2;
      zone.position.set(5.2, 0.04, stage.z);
      this.scene.add(zone);

      this.busStages.push({
        ...stage,
        x: 5.2,
        collected: false,
        mesh: zone
      });
    });
  }

  createTraffic() {
    const colors = [0xdc2626, 0x2563eb, 0xf59e0b, 0xf8fafc];
    for (let i = 0; i < 8; i++) {
      const car = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 1.3, 4.3),
        new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.4 })
      );
      car.position.y = 0.85;
      car.castShadow = true;

      const oncoming = i % 2 === 0;
      car.position.set(oncoming ? 3.8 : -3.8, 0.85, -80 - i * 130);
      this.scene.add(car);

      this.traffic.push({
        mesh: car,
        speed: oncoming ? 18 : -16
      });
    }
  }

  /* ==========================================
     VEHICLE & GARAGE
  ========================================== */

  getSpec() {
    return VEHICLES.find(v => v.id === this.player.selectedBus) || VEHICLES[0];
  }

  buildSelectedBus() {
    const pos = this.bus ? this.bus.position.clone() : new THREE.Vector3(0, 0, 0);
    const rot = this.bus ? this.bus.rotation.y : 0;
    if (this.bus) this.scene.remove(this.bus);

    const spec = this.getSpec();
    this.bus = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 2.2, spec.length),
      new THREE.MeshStandardMaterial({ color: spec.bodyColor, roughness: 0.4, metalness: 0.35 })
    );
    body.position.y = 1.65;
    body.castShadow = true;
    this.bus.add(body);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.62, 0.4, spec.length + 0.05),
      new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.35 })
    );
    stripe.position.y = 1.5;
    this.bus.add(stripe);

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.7, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x142a43, roughness: 0.2, metalness: 0.6 })
    );
    glass.position.set(0, 2.3, -spec.length / 2 - 0.03);
    this.bus.add(glass);

    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
    const zAxle = spec.length / 2 - 1.1;
    [
      [-1.32, 0.6, zAxle],
      [1.32, 0.6, zAxle],
      [-1.32, 0.6, -zAxle],
      [1.32, 0.6, -zAxle]
    ].forEach(p => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.32, 20), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(...p);
      w.castShadow = true;
      this.bus.add(w);
    });

    this.bus.position.copy(pos);
    this.bus.rotation.y = rot;
    this.scene.add(this.bus);
  }

  renderGarage() {
    const list = document.querySelector('#vehicle-list');
    if (!list) return;
    list.innerHTML = '';

    VEHICLES.forEach(v => {
      const card = document.createElement('div');
      card.className = `vehicle-card ${v.id === this.player.selectedBus ? 'selected' : ''}`;
      card.innerHTML = `
        <h3>${v.name}</h3>
        <p>${v.description}</p>
        <div class="vehicle-stats">
          <span>MAX: ${v.maxSpeed} KM/H</span>
          <span>•</span>
          <span>TURN: ${Math.round(v.turnSpeed * 100)}%</span>
        </div>
      `;
      card.addEventListener('click', () => {
        this.player.selectedBus = v.id;
        const lbl = document.querySelector('#selected-bus-label');
        if (lbl) lbl.textContent = v.name.toUpperCase();
        this.buildSelectedBus();
        this.renderGarage();
      });
      list.appendChild(card);
    });
  }

  /* ==========================================
     AUDIO, HAPTICS & CONTROLS
  ========================================== */

  unlockAudio() {
    if (!this.audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) this.audioCtx = new Ctx();
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  vibrate(ms = 15) {
    if (this.getPrefs().haptics && navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (_) {}
    }
  }

  playHorn() {
    this.vibrate(25);
    if (!this.getPrefs().sound) return;
    this.unlockAudio();
    if (!this.audioCtx) return;

    const now = this.audioCtx.currentTime;
    [340, 425].forEach(freq => {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.42);
    });
  }

  playFareChime() {
    this.vibrate(35);
    if (!this.getPrefs().sound) return;
    this.unlockAudio();
    if (!this.audioCtx) return;

    const now = this.audioCtx.currentTime;
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(880, now + 0.12);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(this.audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  setupControls() {
    window.addEventListener('keydown', e => this.setKey(e.key, true));
    window.addEventListener('keyup', e => this.setKey(e.key, false));

    this.bindHold('#accelerate-button', 'accelerate');
    this.bindHold('#brake-button', 'brake');
    this.bindHold('#left-button', 'left');
    this.bindHold('#right-button', 'right');

    this.bindClick('#horn-button', () => this.playHorn());
    this.bindClick('#camera-button', () => {
      this.cameraMode = (this.cameraMode + 1) % 3;
      const names = ['CHASE CAM', 'DRIVER CAM', 'SIDE VIEW'];
      this.showToast(`CAMERA: ${names[this.cameraMode]}`);
    });
    this.bindClick('#pause-button', () => this.togglePause());
  }

  setKey(key, pressed) {
    const k = key.toLowerCase();
    if (k === 'w' || k === 'arrowup') this.keys.accelerate = pressed;
    if (k === 's' || k === 'arrowdown' || k === ' ') this.keys.brake = pressed;
    if (k === 'a' || k === 'arrowleft') this.keys.left = pressed;
    if (k === 'd' || k === 'arrowright') this.keys.right = pressed;
    if (k === 'h' && pressed) this.playHorn();
    if (k === 'c' && pressed) {
      this.cameraMode = (this.cameraMode + 1) % 3;
      const names = ['CHASE CAM', 'DRIVER CAM', 'SIDE VIEW'];
      this.showToast(`CAMERA: ${names[this.cameraMode]}`);
    }
    if (k === 'escape' && pressed) this.togglePause();
  }

  bindHold(selector, control) {
    const btn = document.querySelector(selector);
    if (!btn) return;
    const down = e => {
      e.preventDefault();
      this.unlockAudio();
      this.vibrate(10);
      this.keys[control] = true;
    };
    const up = () => {
      this.keys[control] = false;
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointerleave', up);
    btn.addEventListener('pointercancel', up);
  }

  bindClick(selector, fn) {
    const btn = document.querySelector(selector);
    if (btn) btn.addEventListener('click', fn);
  }

  /* ==========================================
     MENUS, SETTINGS SYNC & LOOP
  ========================================== */

  setupMenus() {
    this.bindClick('#play-button', () => this.startDriving());
    this.bindClick('#garage-button', () => this.showScreen('#garage-screen'));
    this.bindClick('#settings-button', () => this.showScreen('#settings-screen'));
    this.bindClick('#select-vehicle-button', () => this.startDriving());
    this.bindClick('#resume-button', () => this.resumeGame());
    this.bindClick('#exit-button', () => this.exitToMenu());

    document.querySelectorAll('.back-button').forEach(btn => {
      btn.addEventListener('click', () => {
        this.showScreen(btn.getAttribute('data-screen') || '#main-menu');
      });
    });
  }

  setupSettingsSync() {
    window.addEventListener('kbs:controller-updated', e => {
      const cfg = e.detail || this.getPrefs();
      if (this.renderer) this.renderer.shadowMap.enabled = Boolean(cfg.shadows);
      if (this.sunlight) this.sunlight.castShadow = Boolean(cfg.shadows);
    });
  }

  showScreen(selector) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const el = document.querySelector(selector);
    if (el) el.classList.add('active');
  }

  startDriving() {
    this.unlockAudio();
    this.showScreen('#dashboard');
    this.isRunning = true;
    this.isPaused = false;
  }

  togglePause() {
    if (!this.isRunning) return;
    this.isPaused = !this.isPaused;
    const pause = document.querySelector('#pause-menu');
    if (pause) pause.classList.toggle('active', this.isPaused);
    this.keys.accelerate = false;
    this.keys.brake = false;
    this.keys.left = false;
    this.keys.right = false;
  }

  resumeGame() {
    this.isPaused = false;
    const pause = document.querySelector('#pause-menu');
    if (pause) pause.classList.remove('active');
  }

  exitToMenu() {
    this.isRunning = false;
    this.isPaused = false;
    const pause = document.querySelector('#pause-menu');
    if (pause) pause.classList.remove('active');
    this.showScreen('#main-menu');
  }

  showToast(text) {
    const toast = document.querySelector('#fare-toast');
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('visible');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => toast.classList.remove('visible'), 2400);
  }

  updateDriving(delta) {
    if (!this.isRunning || this.isPaused || !this.bus) return;

    const spec = this.getSpec();
    const prefs = this.getPrefs();
    const sensScale = (prefs.sensitivity || 100) / 100;

    if (this.keys.accelerate) {
      this.player.speed += spec.accel * delta;
    } else {
      this.player.speed -= 5.5 * delta;
    }

    if (this.keys.brake) {
      this.player.speed -= 28 * delta;
    }

    this.player.speed = THREE.MathUtils.clamp(this.player.speed, 0, spec.maxSpeed);

    if (this.player.speed > 0.5) {
      if (this.keys.left) this.bus.rotation.y += spec.turnSpeed * sensScale * delta;
      if (this.keys.right) this.bus.rotation.y -= spec.turnSpeed * sensScale * delta;
    }

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.bus.quaternion);
    this.bus.position.addScaledVector(forward, this.player.speed * delta * 0.2);
    this.bus.position.x = THREE.MathUtils.clamp(this.bus.position.x, -42, 42);

    this.updateStagesAndTraffic(delta);
    this.updateCamera();
    this.updateHud();
  }

  updateStagesAndTraffic(delta) {
    const z = this.bus.position.z;
    if (z > -260) this.player.location = 'NAIROBI CBD & UPPER HILL';
    else if (z > -560) this.player.location = 'WAIYAKI WAY & WESTLANDS';
    else this.player.location = 'RIFT VALLEY & NAKURU HUB';

    let nextStage = null;
    for (const st of this.busStages) {
      if (!st.collected) {
        if (!nextStage && st.z < z) nextStage = st;
        const d = Math.hypot(this.bus.position.x - st.x, this.bus.position.z - st.z);
        if (d < 7.5 && this.player.speed < 12) {
          st.collected = true;
          st.mesh.material.color.setHex(0x94a3b8);
          this.player.money += st.fare;
          this.updateMoneyUI();
          this.playFareChime();
          this.showToast(`${st.name.toUpperCase()}: +KSh ${st.fare.toLocaleString()}!`);
        }
      }
    }

    const dest = document.querySelector('#destination');
    if (dest) {
      dest.textContent = nextStage
        ? `${nextStage.name.toUpperCase()} (${Math.max(0, Math.round(z - nextStage.z))}M)`
        : 'TERMINUS REACHED!';
    }

    for (const item of this.traffic) {
      item.mesh.position.z += item.speed * delta;
      if (item.mesh.position.z > 60) item.mesh.position.z = -1150;
      else if (item.mesh.position.z < -1200) item.mesh.position.z = 40;
    }
  }

  updateCamera() {
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.bus.quaternion);
    let targetPos;
    let lookPos;

    if (this.cameraMode === 1) {
      targetPos = this.bus.position.clone().add(new THREE.Vector3(0, 3.3, 0)).addScaledVector(forward, 1.5);
      lookPos = this.bus.position.clone().add(new THREE.Vector3(0, 2.6, 0)).addScaledVector(forward, 25);
      this.camera.position.lerp(targetPos, 0.25);
    } else if (this.cameraMode === 2) {
      targetPos = new THREE.Vector3(this.bus.position.x + 12, this.bus.position.y + 6.5, this.bus.position.z + 8);
      lookPos = new THREE.Vector3(this.bus.position.x, this.bus.position.y + 1.8, this.bus.position.z - 4);
      this.camera.position.lerp(targetPos, 0.1);
    } else {
      targetPos = this.bus.position.clone().add(new THREE.Vector3(0, 6.2, 0)).addScaledVector(forward, -13.5);
      lookPos = this.bus.position.clone().add(new THREE.Vector3(0, 1.8, 0)).addScaledVector(forward, 6);
      this.camera.position.lerp(targetPos, 0.1);
    }

    this.camera.lookAt(lookPos);
  }

  updateHud() {
    const spd = document.querySelector('#speed-value');
    if (spd) spd.textContent = String(Math.round(this.player.speed));
    const loc = document.querySelector('#current-location');
    if (loc) loc.textContent = this.player.location;
  }

  updateMoneyUI() {
    const fmt = `KSh ${this.player.money.toLocaleString()}`;
    const m1 = document.querySelector('#player-money');
    const m2 = document.querySelector('#dashboard-money');
    if (m1) m1.textContent = fmt;
    if (m2) m2.textContent = fmt;
  }

  setupResize() {
    window.addEventListener('resize', () => {
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    });
  }

  hideLoadingScreen() {
    const loader = document.querySelector('#loading-screen');
    if (!loader) return;
    loader.style.opacity = '0';
    setTimeout(() => {
      loader.style.display = 'none';
    }, 450);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const delta = Math.min(this.clock.getDelta(), 0.05);
    this.updateDriving(delta);
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  try {
    window.kenyaBusGame = new KenyaBusSimulator();
  } catch (err) {
    console.error('Kenya Bus Simulator error:', err);
    const loader = document.querySelector('#loading-screen');
    if (loader) loader.style.display = 'none';
  }
});
