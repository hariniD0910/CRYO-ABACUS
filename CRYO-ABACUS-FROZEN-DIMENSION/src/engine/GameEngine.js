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

    this.state = 'BOOT'; // BOOT | MENU | ACTIVE
    this.isRunning = false;
    this.lastTime = 0;
    this.fps = 0;
    this._frameCount = 0;
    this._fpsTimer = 0;
    this._pulse = 0;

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
    this._pulse += dt;
  }

  _render() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ctx = this.ctx;

    // Deep cryo background
    ctx.fillStyle = '#060d18';
    ctx.fillRect(0, 0, width, height);

    // Subtle dimensional grid to verify canvas rendering
    const gridSize = 48;
    const alpha = 0.05 + Math.sin(this._pulse * 1.5) * 0.02;
    ctx.strokeStyle = `rgba(125, 249, 255, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 1;

    ctx.beginPath();
    for (let x = 0; x <= width; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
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
