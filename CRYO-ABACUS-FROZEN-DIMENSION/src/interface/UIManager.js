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

  bindGameplayControls({ onLaunchRod, onClearColumn, onPause, onResume, onRestart }) {
    this._onLaunchRod = onLaunchRod;
    this._onClearColumn = onClearColumn;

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
    if (currentEl) {
      currentEl.textContent = `+${state.currentBead}`;
      currentEl.className = `bead-orb current ${state.currentBead === 5 ? 'golden' : 'cryon'}`;
    }
    if (nextEl) {
      nextEl.textContent = `+${state.nextBead}`;
      nextEl.className = `bead-orb next ${state.nextBead === 5 ? 'golden' : 'cryon'}`;
    }

    if (pauseOverlay) {
      pauseOverlay.classList.toggle('hidden', !state.isPaused);
    }

    if (rodsContainer) {
      rodsContainer.innerHTML = '';
      state.columns.forEach((col, index) => {
        const sum = state.columnSums[index];
        const target = state.columnTargets[index];
        const colEl = document.createElement('div');
        colEl.className = 'abacus-col';
        if (sum === target) colEl.classList.add('matched');
        else if (sum > target) colEl.classList.add('over');

        const targetLabel = document.createElement('div');
        targetLabel.className = 'col-target';
        targetLabel.textContent = `Target: ${target}`;

        const rodArea = document.createElement('div');
        rodArea.className = 'col-rod-area';
        rodArea.addEventListener('click', () => {
          if (this._onLaunchRod) this._onLaunchRod(index);
        });

        col.forEach((val) => {
          const bead = document.createElement('span');
          bead.className = `bead-orb ${val === 5 ? 'golden' : 'cryon'}`;
          bead.style.zIndex = '1';
          bead.textContent = `+${val}`;
          rodArea.appendChild(bead);
        });

        const footer = document.createElement('div');
        footer.className = 'col-footer';

        const sumBadge = document.createElement('span');
        sumBadge.className = 'rod-sum';
        sumBadge.textContent = `${sum}/${target}`;

        const clearBtn = document.createElement('button');
        clearBtn.className = 'col-clear-btn';
        clearBtn.type = 'button';
        clearBtn.textContent = 'Clear';
        clearBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this._onClearColumn) this._onClearColumn(index);
        });

        footer.appendChild(sumBadge);
        footer.appendChild(clearBtn);

        colEl.appendChild(targetLabel);
        colEl.appendChild(rodArea);
        colEl.appendChild(footer);
        rodsContainer.appendChild(colEl);
      });
    }
  }
}
