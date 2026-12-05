
import * as THREE from 'three';

/**
 * Kenya Bus Simulator
 * Bus Controller
 *
 * Connects player input to the vehicle physics system.
 * Supports keyboard and touch-screen controls.
 */
export class BusController {
  constructor(physics, vehicle, options = {}) {
    if (!physics || typeof physics.update !== 'function') {
      throw new Error(
        'BusController requires a valid BusPhysics instance.'
      );
    }

    if (!vehicle || !vehicle.isObject3D) {
      throw new Error(
        'BusController requires a valid THREE.Object3D vehicle.'
      );
    }

    this.physics = physics;
    this.vehicle = vehicle;

    this.options = {
      keyboardEnabled: true,
      touchEnabled: true,
      preventPageScroll: true,
      steeringSensitivity: 1,
      ...options
    };

    this.keys = new Set();

    this.controls = {
      accelerate: false,
      brake: false,
      left: false,
      right: false,
      handbrake: false,
      reverse: false
    };

    this.engineOn = true;
    this.paused = false;
    this.disposed = false;

    this.touchBindings = [];
    this.boundElements = new Map();

    this.lastInput = {
      throttle: 0,
      brake: 0,
      steering: 0
    };

    this.keyMap = {
      accelerate: ['ArrowUp', 'KeyW'],
      brake: ['ArrowDown', 'KeyS'],
      left: ['ArrowLeft', 'KeyA'],
      right: ['ArrowRight', 'KeyD'],
      handbrake: ['Space'],
      reverse: ['KeyR']
    };

    this.onKeyDown = this.handleKeyDown.bind(this);
    this.onKeyUp = this.handleKeyUp.bind(this);
    this.onBlur = this.releaseAllControls.bind(this);
    this.onVisibilityChange =
      this.handleVisibilityChange.bind(this);

    this.initialize();
  }

  /**
   * Register global input listeners.
   */
  initialize() {
    if (this.options.keyboardEnabled) {
      window.addEventListener('keydown', this.onKeyDown);
      window.addEventListener('keyup', this.onKeyUp);
      window.addEventListener('blur', this.onBlur);

      document.addEventListener(
        'visibilitychange',
        this.onVisibilityChange
      );
    }
  }

  /**
   * Find which driving action belongs to a key.
   */
  getActionFromKey(code) {
    for (const [action, keys] of Object.entries(this.keyMap)) {
      if (keys.includes(code)) {
        return action;
      }
    }

    return null;
  }

  /**
   * Handle keyboard presses.
   */
  handleKeyDown(event) {
    this.ensureAvailable();

    if (this.paused) {
      return;
    }

    const action = this.getActionFromKey(event.code);

    if (!action) {
      return;
    }

    if (this.options.preventPageScroll) {
      event.preventDefault();
    }

    this.keys.add(event.code);

    if (action === 'reverse') {
      this.controls.reverse = true;
      return;
    }

    this.controls[action] = true;
  }

  /**
   * Handle keyboard releases.
   */
  handleKeyUp(event) {
    if (this.disposed) {
      return;
    }

    const action = this.getActionFromKey(event.code);

    if (!action) {
      return;
    }

    this.keys.delete(event.code);

    if (action === 'reverse') {
      this.controls.reverse = false;
      return;
    }

    this.controls[action] = false;
  }

  /**
   * Release all controls when the browser loses focus.
   */
  releaseAllControls() {
    this.keys.clear();

    Object.keys(this.controls).forEach(key => {
      this.controls[key] = false;
    });

    this.applyInputs();
  }

  /**
   * Release controls when the browser tab is hidden.
   */
  handleVisibilityChange() {
    if (document.hidden) {
      this.releaseAllControls();
    }
  }

  /**
   * Connect a touch button to a driving action.
   *
   * Example:
   * controller.bindTouchButton(
   *   document.querySelector('#accelerate-button'),
   *   'accelerate'
   * );
   */
  bindTouchButton(element, action) {
    this.ensureAvailable();

    if (!element || !element.addEventListener) {
      return false;
    }

    const validActions = [
      'accelerate',
      'brake',
      'left',
      'right',
      'handbrake'
    ];

    if (!validActions.includes(action)) {
      throw new Error(
        `Invalid touch control action: ${action}`
      );
    }

    const start = event => {
      if (this.paused) {
        return;
      }

      if (event.cancelable) {
        event.preventDefault();
      }

      this.controls[action] = true;
    };

    const end = event => {
      if (event.cancelable) {
        event.preventDefault();
      }

      this.controls[action] = false;
    };

    element.addEventListener('pointerdown', start);
    element.addEventListener('pointerup', end);
    element.addEventListener('pointercancel', end);
    element.addEventListener('pointerleave', end);
    element.addEventListener('lostpointercapture', end);

    const binding = {
      element,
      action,
      start,
      end
    };

    this.touchBindings.push(binding);

    this.boundElements.set(element, action);

    return true;
  }

  /**
   * Bind the standard simulator dashboard buttons.
   */
  bindDefaultTouchControls() {
    this.ensureAvailable();

    const bindings = [
      ['#accelerate-button', 'accelerate'],
      ['#brake-button', 'brake'],
      ['#left-button', 'left'],
      ['#right-button', 'right']
    ];

    bindings.forEach(([selector, action]) => {
      const element = document.querySelector(selector);

      if (element && !this.boundElements.has(element)) {
        this.bindTouchButton(element, action);
      }
    });

    return this.touchBindings.length;
  }

  /**
   * Calculate the player's steering direction.
   */
  calculateSteering() {
    let steering = 0;

    if (this.controls.left) {
      steering -= 1;
    }

    if (this.controls.right) {
      steering += 1;
    }

    return THREE.MathUtils.clamp(
      steering * this.options.steeringSensitivity,
      -1,
      1
    );
  }

  /**
   * Calculate throttle and brake input.
   */
  calculateThrottle() {
    if (this.controls.brake) {
      return 0;
    }

    if (this.controls.reverse) {
      return 0;
    }

    return this.controls.accelerate ? 1 : 0;
  }

  calculateBrake() {
    return this.controls.brake ? 1 : 0;
  }

  /**
   * Send input values to the physics system.
   */
  applyInputs() {
    if (this.disposed) {
      return;
    }

    const throttle = this.paused
      ? 0
      : this.calculateThrottle();

    const brake = this.paused
      ? 1
      : this.calculateBrake();

    const steering = this.paused
      ? 0
      : this.calculateSteering();

    this.physics.setThrottle(throttle);
    this.physics.setBrake(brake);
    this.physics.setSteering(steering);
    this.physics.setHandbrake(
      !this.paused && this.controls.handbrake
    );

    this.lastInput = {
      throttle,
      brake,
      steering
    };
  }

  /**
   * Update the controller.
   *
   * Call once per frame before physics.update().
   */
  update() {
    this.ensureAvailable();

    this.applyInputs();

    return this.getInputState();
  }

  /**
   * Pause player input.
   */
  pause() {
    this.ensureAvailable();

    this.paused = true;
    this.releaseAllControls();

    this.physics.setThrottle(0);
    this.physics.setBrake(1);
    this.physics.setSteering(0);
    this.physics.setHandbrake(true);
  }

  /**
   * Resume player input.
   */
  resume() {
    this.ensureAvailable();

    this.paused = false;

    this.physics.setBrake(0);
    this.physics.setHandbrake(false);
  }

  /**
   * Toggle pause state.
   */
  togglePause() {
    if (this.paused) {
      this.resume();
    } else {
      this.pause();
    }

    return this.paused;
  }

  /**
   * Turn the engine on.
   */
  startEngine() {
    this.ensureAvailable();

    this.engineOn = this.physics.startEngine();

    return this.engineOn;
  }

  /**
   * Turn the engine off.
   */
  stopEngine() {
    this.ensureAvailable();

    this.engineOn = false;

    return this.physics.stopEngine();
  }

  /**
   * Change a control programmatically.
   */
  setControl(action, active) {
    this.ensureAvailable();

    if (!Object.prototype.hasOwnProperty.call(
      this.controls,
      action
    )) {
      return false;
    }

    this.controls[action] = Boolean(active);

    return true;
  }

  /**
   * Return current player input.
   */
  getInputState() {
    return {
      ...this.controls,
      paused: this.paused,
      engineOn: this.engineOn,
      throttle: this.lastInput.throttle,
      brake: this.lastInput.brake,
      steering: this.lastInput.steering
    };
  }

  /**
   * Remove all event listeners.
   */
  dispose() {
    if (this.disposed) {
      return;
    }

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);

    document.removeEventListener(
      'visibilitychange',
      this.onVisibilityChange
    );

    this.touchBindings.forEach(binding => {
      const {
        element,
        start,
        end
      } = binding;

      element.removeEventListener('pointerdown', start);
      element.removeEventListener('pointerup', end);
      element.removeEventListener('pointercancel', end);
      element.removeEventListener('pointerleave', end);
      element.removeEventListener(
        'lostpointercapture',
        end
      );
    });

    this.touchBindings.length = 0;
    this.boundElements.clear();

    this.releaseAllControls();

    this.disposed = true;
  }

  ensureAvailable() {
    if (this.disposed) {
      throw new Error(
        'BusController has already been disposed.'
      );
    }
  }
}

export default BusController;
