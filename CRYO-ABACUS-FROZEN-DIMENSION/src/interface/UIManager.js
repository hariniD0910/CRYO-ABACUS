/**
 * UI Manager
 * Controls DOM-based HUD elements, full-screen navigation, and screen transitions,
 * keeping interface concerns separate from the canvas rendering engine.
 */
export class UIManager {
  constructor() {
    this.statusEl = document.getElementById('engine-status');
    this.fpsEl = document.getElementById('fps-counter');
    this.resolutionEl = document.getElementById('resolution-display');

    this.screens = {
      menu: document.getElementById('screen-menu'),
      game: document.getElementById('screen-game'),
      levels: document.getElementById('screen-levels'),
      settings: document.getElementById('screen-settings'),
      howto: document.getElementById('screen-howto'),
      achievements: document.getElementById('screen-achievements'),
      quit: document.getElementById('screen-quit'),
    };

    this.startButton = document.getElementById('btn-start');
    this.levelsButton = document.getElementById('btn-levels');
    this.settingsButton = document.getElementById('btn-settings');
    this.howtoButton = document.getElementById('btn-howto');
    this.achievementsButton = document.getElementById('btn-achievements');
    this.quitButton = document.getElementById('btn-quit');

    this.onStartGame = null;
    this.onReturnMenu = null;
  }

  bindNavigation({ onStartGame, onReturnMenu }) {
    this.onStartGame = onStartGame;
    this.onReturnMenu = onReturnMenu;

    if (this.startButton) {
      this.startButton.addEventListener('click', () => this.enterGame());
    }
    if (this.levelsButton) {
      this.levelsButton.addEventListener('click', () => this.showScreen('levels'));
    }
    if (this.settingsButton) {
      this.settingsButton.addEventListener('click', () => this.showScreen('settings'));
    }
    if (this.howtoButton) {
      this.howtoButton.addEventListener('click', () => this.showScreen('howto'));
    }
    if (this.achievementsButton) {
      this.achievementsButton.addEventListener('click', () => this.showScreen('achievements'));
    }
    if (this.quitButton) {
      this.quitButton.addEventListener('click', () => this.showScreen('quit'));
    }

    document.querySelectorAll('[data-back]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.showScreen('menu');
        if (this.onReturnMenu) this.onReturnMenu();
      });
    });

    const infoBar = document.getElementById('map-info-bar');
    document.querySelectorAll('.portal-node').forEach((node) => {
      node.addEventListener('mouseenter', () => {
        if (infoBar) {
          infoBar.textContent = `${node.dataset.name}: ${node.dataset.desc}`;
        }
      });

      node.addEventListener('click', () => {
        if (node.classList.contains('locked')) {
          if (infoBar) {
            infoBar.textContent = `${node.dataset.name} is sealed. Complete the previous realm to unlock it.`;
          }
          return;
        }
        this.enterGame(node.dataset.realm);
      });
    });
  }

  enterGame(realmId = 1) {
    this.showScreen('game');
    if (this.onStartGame) this.onStartGame(realmId);
  }

  showScreen(name) {
    Object.entries(this.screens).forEach(([key, el]) => {
      if (!el) return;
      el.classList.toggle('active', key === name);
    });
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
