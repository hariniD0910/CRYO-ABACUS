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

  bindGameplayControls({ onLaunchRod, onPause, onResume, onRestart }) {
    this._onLaunchRod = onLaunchRod;

    const pauseBtn = document.getElementById('btn-pause');
    const resumeBtn = document.getElementById('btn-resume');
    const restartBtn = document.getElementById('btn-restart');

    if (pauseBtn && onPause) pauseBtn.addEventListener('click', onPause);
    if (resumeBtn && onResume) resumeBtn.addEventListener('click', onResume);
    if (restartBtn && onRestart) restartBtn.addEventListener('click', onRestart);
  }

  renderGameState(state) {
    const levelEl = document.getElementById('hud-level');
    const targetEl = document.getElementById('hud-target');
    const timeEl = document.getElementById('hud-time');
    const scoreEl = document.getElementById('hud-score');
    const totalEl = document.getElementById('hud-total-sum');
    const feedbackEl = document.getElementById('game-feedback');
    const currentEl = document.getElementById('launcher-current');
    const nextEl = document.getElementById('launcher-next');
    const pauseOverlay = document.getElementById('pause-overlay');
    const rodsContainer = document.getElementById('abacus-rods');

    if (levelEl) levelEl.textContent = state.realmName;
    if (targetEl) targetEl.textContent = state.targetSum;
    if (timeEl) timeEl.textContent = `${state.timeLeft}s`;
    if (scoreEl) scoreEl.textContent = state.score;
    if (totalEl) totalEl.textContent = state.totalSum;
    if (feedbackEl) feedbackEl.textContent = state.feedback;
    if (currentEl) currentEl.textContent = state.currentBead;
    if (nextEl) nextEl.textContent = state.nextBead;

    if (pauseOverlay) {
      pauseOverlay.classList.toggle('hidden', !state.isPaused);
    }

    if (rodsContainer) {
      rodsContainer.innerHTML = '';
      state.rods.forEach((rod, index) => {
        const rodEl = document.createElement('div');
        rodEl.className = 'abacus-rod';
        rodEl.addEventListener('click', () => {
          if (this._onLaunchRod) this._onLaunchRod(index);
        });

        const beadsWrap = document.createElement('div');
        beadsWrap.className = 'rod-beads';
        rod.forEach((val) => {
          const bead = document.createElement('span');
          bead.className = 'bead-orb';
          bead.textContent = val;
          beadsWrap.appendChild(bead);
        });

        const sumBadge = document.createElement('span');
        sumBadge.className = 'rod-sum';
        sumBadge.textContent = state.rodSums[index];

        rodEl.appendChild(beadsWrap);
        rodEl.appendChild(sumBadge);
        rodsContainer.appendChild(rodEl);
      });
    }
  }
}
