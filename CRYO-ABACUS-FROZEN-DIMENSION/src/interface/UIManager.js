/**
 * UI Manager
 * Controls DOM-based HUD elements, full-screen main menu, and modal panels,
 * keeping interface concerns separate from the canvas rendering engine.
 */
export class UIManager {
  constructor() {
    this.statusEl = document.getElementById('engine-status');
    this.fpsEl = document.getElementById('fps-counter');
    this.resolutionEl = document.getElementById('resolution-display');
    this.menuOverlay = document.getElementById('menu-overlay');

    this.startButton = document.getElementById('btn-start');
    this.levelsButton = document.getElementById('btn-levels');
    this.settingsButton = document.getElementById('btn-settings');
    this.howtoButton = document.getElementById('btn-howto');
    this.achievementsButton = document.getElementById('btn-achievements');
    this.quitButton = document.getElementById('btn-quit');

    this.modal = document.getElementById('menu-modal');
    this.modalTitle = document.getElementById('modal-title');
    this.modalBody = document.getElementById('modal-body');
    this.modalCloseButton = document.getElementById('btn-modal-close');

    this._bindModalEvents();
  }

  bindStartAction(callback) {
    if (this.startButton) {
      this.startButton.addEventListener('click', callback);
    }

    if (this.levelsButton) {
      this.levelsButton.addEventListener('click', () =>
        this.openModal(
          'Level Select',
          '<p>Choose a frozen realm to enter. Additional realms unlock as you master the Cryo Abacus.</p><p style="margin-top:0.75rem;color:#8ef9ff;">Realm I: Whispering Frostwood (Ready)</p>'
        )
      );
    }

    if (this.settingsButton) {
      this.settingsButton.addEventListener('click', () =>
        this.openModal(
          'Settings',
          '<p>Audio, particle density, and display preferences will be configurable here.</p>'
        )
      );
    }

    if (this.howtoButton) {
      this.howtoButton.addEventListener('click', () =>
        this.openModal(
          'How to Play',
          '<p>Channel the ancient Cryo Abacus to balance frozen runes, unlock sealed ruins, and restore warmth to the Frozen Dimension.</p>'
        )
      );
    }

    if (this.achievementsButton) {
      this.achievementsButton.addEventListener('click', () =>
        this.openModal(
          'Achievements',
          '<p>No achievements unlocked yet. Begin your journey to earn your first Frostborne Seal.</p>'
        )
      );
    }

    if (this.quitButton) {
      this.quitButton.addEventListener('click', () =>
        this.openModal(
          'Quit Game',
          '<p>You may close this browser tab to exit the Frozen Dimension, or close this dialog to return to the menu.</p>'
        )
      );
    }
  }

  _bindModalEvents() {
    if (this.modalCloseButton) {
      this.modalCloseButton.addEventListener('click', () => this.closeModal());
    }
    if (this.modal) {
      this.modal.addEventListener('click', (e) => {
        if (e.target === this.modal) this.closeModal();
      });
    }
  }

  openModal(title, htmlContent) {
    if (!this.modal) return;
    this.modalTitle.textContent = title;
    this.modalBody.innerHTML = htmlContent;
    this.modal.classList.remove('hidden');
  }

  closeModal() {
    if (this.modal) {
      this.modal.classList.add('hidden');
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
