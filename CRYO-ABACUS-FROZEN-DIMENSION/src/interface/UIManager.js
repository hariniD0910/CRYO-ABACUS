/**
 * UI Manager
 * Controls DOM-based HUD elements and menu overlays, keeping interface
 * concerns separate from the canvas rendering engine.
 */
export class UIManager {
  constructor() {
    this.statusEl = document.getElementById('engine-status');
    this.fpsEl = document.getElementById('fps-counter');
    this.resolutionEl = document.getElementById('resolution-display');
    this.menuOverlay = document.getElementById('menu-overlay');
    this.initButton = document.getElementById('btn-initialize');
  }

  bindStartAction(callback) {
    if (this.initButton) {
      this.initButton.addEventListener('click', callback);
    }
  }

  hideMenu() {
    if (this.menuOverlay) {
      this.menuOverlay.classList.add('hidden');
    }
  }

  showMenu() {
    if (this.menuOverlay) {
      this.menuOverlay.classList.remove('hidden');
    }
  }

  updateStats({ fps, width, height, state }) {
    if (this.statusEl && state) {
      this.statusEl.textContent = `ENGINE: ${state}`;
    }
    if (this.fpsEl && typeof fps === 'number') {
      this.fpsEl.textContent = `FPS: ${fps}`;
    }
    if (this.resolutionEl && width && height) {
      this.resolutionEl.textContent = `Canvas: ${width}x${height}`;
    }
  }
}
