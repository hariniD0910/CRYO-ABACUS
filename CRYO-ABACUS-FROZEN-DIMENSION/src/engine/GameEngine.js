import { EnvironmentRenderer } from './EnvironmentRenderer.js';

/**
 * Core Game Engine
 * Handles the main requestAnimationFrame loop, delta-time calculation,
 * canvas sizing, and high-level engine state.
 */
export class GameEngine {
  constructor(canvas, onStatsUpdate) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onStatsUpdate = onStatsUpdate;
    this.environment = new EnvironmentRenderer();

    this.state = 'BOOT'; // BOOT | MENU | ACTIVE
    this.isRunning = false;
    this.lastTime = 0;
    this.fps = 0;
    this._frameCount = 0;
    this._fpsTimer = 0;

    this._handleResize = this._handleResize.bind(this);
    this._loop = this._loop.bind(this);
  }

  init() {
    this._handleResize();
    window.addEventListener('resize', this._handleResize);
    this.state = 'MENU';
    this.start();
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();
    requestAnimationFrame(this._loop);
  }

  stop() {
    this.isRunning = false;
  }

  setState(nextState) {
    this.state = nextState;
  }

  setRealm(realmId) {
    this.environment.setRealm(realmId);
  }

  _handleResize() {
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (this.onStatsUpdate) {
      this.onStatsUpdate({
        fps: this.fps,
        width,
        height,
        state: this.state,
      });
    }
  }

  _loop(now) {
    if (!this.isRunning) return;

    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    this._update(dt);
    this._render();
    this._trackFps(dt);

    requestAnimationFrame(this._loop);
  }

  _update(dt) {
    this.environment.update(dt);
    if (this.onUpdate && this.state === 'ACTIVE') {
      this.onUpdate(dt);
    }
  }

  _render() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.environment.render(this.ctx, width, height);
  }

  _trackFps(dt) {
    this._frameCount += 1;
    this._fpsTimer += dt;

    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._frameCount / this._fpsTimer);
      this._frameCount = 0;
      this._fpsTimer = 0;

      if (this.onStatsUpdate) {
        this.onStatsUpdate({
          fps: this.fps,
          width: window.innerWidth,
          height: window.innerHeight,
          state: this.state,
        });
      }
    }
  }
}
