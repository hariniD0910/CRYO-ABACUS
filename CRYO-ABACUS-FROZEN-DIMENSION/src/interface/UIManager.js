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
    this._storageKey = 'cryo_abacus_progress';
    this._achKey = 'cryo_abacus_achievements';
    this._achievementDefs = [
      { id: 'realm_1', title: 'Frostborne Initiate', desc: 'Complete Realm I: Whispering Frostwood.' },
      { id: 'all_realms', title: 'Sanctuary Master', desc: 'Complete all 5 Realms of the Frozen Dimension.' },
      { id: 'score_1000', title: 'Crystal Collector', desc: 'Reach a score of 1,000+ in a single realm.' },
      { id: 'score_2500', title: 'Grand Abacus Sage', desc: 'Reach a score of 2,500+ in a single realm.' },
      { id: 'acc_90', title: 'Precision Striker', desc: 'Complete a realm with 90%+ accuracy.' },
      { id: 'rank_s', title: 'Rank S Sovereign', desc: 'Earn an S Rank on any realm.' },
    ];
    this.syncLevelMap();
    this.renderAchievements();
  }

  _loadProgress() {
    try {
      const raw = localStorage.getItem(this._storageKey);
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignore storage errors
    }
    return { unlockedLevel: 1, completedLevels: [] };
  }

  _saveProgress(progress) {
    try {
      localStorage.setItem(this._storageKey, JSON.stringify(progress));
    } catch {
      // Ignore storage errors
    }
  }

  markLevelCompleted(realmId) {
    const id = Number(realmId) || 1;
    const progress = this._loadProgress();
    if (!progress.completedLevels.includes(id)) {
      progress.completedLevels.push(id);
    }
    progress.unlockedLevel = Math.max(progress.unlockedLevel, Math.min(10, id + 1));
    this._saveProgress(progress);
    this.syncLevelMap();
  }

  checkAchievements(gameState) {
    let unlocked = [];
    try {
      unlocked = JSON.parse(localStorage.getItem(this._achKey) || '[]');
    } catch {
      unlocked = [];
    }
    const progress = this._loadProgress();
    const unlock = (id) => {
      if (!unlocked.includes(id)) unlocked.push(id);
    };

    if (progress.completedLevels.includes(1)) unlock('realm_1');
    if (progress.completedLevels.length >= 5) unlock('all_realms');
    if (gameState.score >= 1000) unlock('score_1000');
    if (gameState.score >= 2500) unlock('score_2500');
    if (gameState.accuracy >= 90) unlock('acc_90');
    if (gameState.rating === 'S') unlock('rank_s');

    try {
      localStorage.setItem(this._achKey, JSON.stringify(unlocked));
    } catch {
      // Ignore storage errors
    }
    this.renderAchievements();
  }

  renderAchievements() {
    const list = document.querySelector('#screen-achievements .achievement-list');
    if (!list) return;
    let unlocked = [];
    try {
      unlocked = JSON.parse(localStorage.getItem(this._achKey) || '[]');
    } catch {
      unlocked = [];
    }

    list.innerHTML = '';
    this._achievementDefs.forEach((ach) => {
      const isUnlocked = unlocked.includes(ach.id);
      const item = document.createElement('div');
      item.className = `achievement-item ${isUnlocked ? 'unlocked' : 'locked'}`;
      item.innerHTML = `<strong>${isUnlocked ? '★ ' : '🔒 '}${ach.title}</strong><span>${ach.desc}</span>`;
      list.appendChild(item);
    });
  }

  syncLevelMap() {
    const progress = this._loadProgress();
    document.querySelectorAll('.portal-node').forEach((node) => {
      const id = Number(node.dataset.realm);
      const badge = node.querySelector('.portal-badge');
      node.classList.remove('unlocked', 'completed', 'locked');

      if (progress.completedLevels.includes(id)) {
        node.classList.add('completed');
        if (badge) badge.textContent = 'Completed';
      } else if (id <= progress.unlockedLevel) {
        node.classList.add('unlocked');
        if (badge) badge.textContent = 'Unlocked';
      } else {
        node.classList.add('locked');
        if (badge) badge.textContent = 'Locked';
      }
    });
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
    const guide = document.getElementById('aim-guide');
    if (guide) {
      guide.style.opacity = name === 'game' ? '1' : '0';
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

  bindGameplayControls({ onLaunchRod, onClearColumn, onSelectBead, onPause, onResume, onRestart, onNextLevel }) {
    this._onLaunchRod = onLaunchRod;
    this._onClearColumn = onClearColumn;
    this._aimedCol = 0;
    this._isLaunching = false;

    const pauseBtn = document.getElementById('btn-pause');
    const resumeBtn = document.getElementById('btn-resume');
    const restartBtn = document.getElementById('btn-restart');
    const retryBtn = document.getElementById('btn-retry-level');
    const nextBtn = document.getElementById('btn-next-level');
    const launchBtn = document.getElementById('btn-launch');

    if (pauseBtn && onPause) pauseBtn.addEventListener('click', onPause);
    if (resumeBtn && onResume) resumeBtn.addEventListener('click', onResume);
    if (restartBtn && onRestart) restartBtn.addEventListener('click', onRestart);
    if (retryBtn && onRestart) retryBtn.addEventListener('click', onRestart);
    if (nextBtn && onNextLevel) nextBtn.addEventListener('click', onNextLevel);
    if (launchBtn) launchBtn.addEventListener('click', () => this.fireAtColumn(this._aimedCol));

    document.querySelectorAll('.bumper-pad').forEach((pad) => {
      pad.addEventListener('click', () => {
        const nextAngle = pad.dataset.angle === '45' ? '-45' : '45';
        pad.dataset.angle = nextAngle;
        pad.textContent = nextAngle === '45' ? '/' : '\\';
      });
    });

    window.addEventListener('keydown', (e) => {
      if (!this.screens.game || !this.screens.game.classList.contains('active')) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.setAimedColumn(Math.max(0, this._aimedCol - 1));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.setAimedColumn(Math.min(3, this._aimedCol + 1));
      } else if (e.key === 'w' || e.key === 'W' || e.key === 's' || e.key === 'S') {
        const pads = document.querySelectorAll('.bumper-pad');
        const pad = pads[this._aimedCol];
        if (pad) pad.click();
      } else if (e.key === 'q' || e.key === 'Q') {
        if (onSelectBead) onSelectBead(1);
      } else if (e.key === 'e' || e.key === 'E') {
        if (onSelectBead) onSelectBead(5);
      } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (onPause) onPause();
      } else if (e.key === 'r' || e.key === 'R') {
        if (onRestart) onRestart();
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        this.fireAtColumn(this._aimedCol);
      }
    });
  }

  setAimedColumn(colIndex) {
    this._aimedCol = colIndex;
    const roman = ['I', 'II', 'III', 'IV'];
    const label = document.getElementById('aim-col-label');
    if (label) label.textContent = roman[colIndex] || 'I';

    document.querySelectorAll('.abacus-col').forEach((el, idx) => {
      el.classList.toggle('aimed', idx === colIndex);
    });
    this._updateAimGuide();
  }

  _updateAimGuide() {
    const guide = document.getElementById('aim-guide');
    const launcherOrb = document.getElementById('launcher-current');
    const cols = document.querySelectorAll('.abacus-col');
    const targetCol = cols[this._aimedCol];
    if (!guide || !launcherOrb || !targetCol) return;

    const startRect = launcherOrb.getBoundingClientRect();
    const endRect = targetCol.getBoundingClientRect();
    const sx = startRect.left + startRect.width / 2;
    const sy = startRect.top + startRect.height / 2;
    const ex = endRect.left + endRect.width / 2;
    const ey = endRect.bottom - 24;

    const dx = ex - sx;
    const dy = ey - sy;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dx, -dy) * (180 / Math.PI);

    guide.style.left = `${sx}px`;
    guide.style.top = `${sy - dist}px`;
    guide.style.height = `${dist}px`;
    guide.style.transform = `rotate(${angle}deg)`;
  }

  fireAtColumn(colIndex) {
    if (this._isLaunching || !this._onLaunchRod) return;
    this.setAimedColumn(colIndex);

    const launcherOrb = document.getElementById('launcher-current');
    const flyingBead = document.getElementById('flying-bead');
    const cols = document.querySelectorAll('.abacus-col');
    const targetCol = cols[colIndex];

    if (!launcherOrb || !flyingBead || !targetCol) {
      this._onLaunchRod(colIndex);
      return;
    }

    this._isLaunching = true;
    const startRect = launcherOrb.getBoundingClientRect();
    const pads = document.querySelectorAll('.bumper-pad');
    const hitPad = pads[colIndex];

    // Calculate predictable 45-degree reflection target
    let finalCol = colIndex;
    let bouncePoint = null;
    if (hitPad) {
      const angle = Number(hitPad.dataset.angle); // 45 ('/') -> right (+1), -45 ('\') -> left (-1)
      const offset = angle === 45 ? 1 : -1;
      finalCol = Math.max(0, Math.min(3, colIndex + offset));
      const padRect = hitPad.getBoundingClientRect();
      bouncePoint = {
        x: padRect.left + padRect.width / 2,
        y: padRect.top + padRect.height / 2,
      };
    }

    const finalColEl = cols[finalCol] || targetCol;
    const endRect = finalColEl.getBoundingClientRect();
    const sx = startRect.left + startRect.width / 2;
    const sy = startRect.top + startRect.height / 2;
    const ex = endRect.left + endRect.width / 2;
    const ey = endRect.top + endRect.height / 2;

    flyingBead.textContent = launcherOrb.textContent;
    flyingBead.className = `bead-orb flying ${launcherOrb.classList.contains('golden') ? 'golden' : 'cryon'}`;
    flyingBead.classList.remove('hidden');

    const duration = 280;
    const startTime = performance.now();
    let bounced = false;

    const step = (now) => {
      const t = Math.min((now - startTime) / duration, 1);
      if (bouncePoint && t < 0.45) {
        const segT = t / 0.45;
        flyingBead.style.left = `${sx + (bouncePoint.x - sx) * segT}px`;
        flyingBead.style.top = `${sy + (bouncePoint.y - sy) * segT}px`;
      } else if (bouncePoint) {
        if (!bounced && hitPad) {
          bounced = true;
          hitPad.classList.add('hit');
          setTimeout(() => hitPad.classList.remove('hit'), 180);
        }
        const segT = (t - 0.45) / 0.55;
        flyingBead.style.left = `${bouncePoint.x + (ex - bouncePoint.x) * segT}px`;
        flyingBead.style.top = `${bouncePoint.y + (ey - bouncePoint.y) * segT}px`;
      } else {
        flyingBead.style.left = `${sx + (ex - sx) * t}px`;
        flyingBead.style.top = `${sy + (ey - sy) * t}px`;
      }

      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        flyingBead.classList.add('hidden');
        this._isLaunching = false;
        this._onLaunchRod(finalCol);
      }
    };
    requestAnimationFrame(step);
  }

  renderGameState(state) {
    const levelEl = document.getElementById('hud-level');
    const objectiveEl = document.getElementById('hud-objective');
    const timeEl = document.getElementById('hud-time');
    const scoreEl = document.getElementById('hud-score');
    const totalEl = document.getElementById('hud-total-sum');
    const feedbackEl = document.getElementById('game-feedback');
    const currentEl = document.getElementById('launcher-current');
    const nextEl = document.getElementById('launcher-next');
    const pauseOverlay = document.getElementById('pause-overlay');
    const resultOverlay = document.getElementById('result-overlay');
    const resultTitle = document.getElementById('result-title');
    const resultDesc = document.getElementById('result-desc');
    const nextLevelBtn = document.getElementById('btn-next-level');
    const rodsContainer = document.getElementById('abacus-rods');

    if (levelEl) levelEl.textContent = state.realmName;
    if (objectiveEl) objectiveEl.textContent = `${state.puzzlesSolved} / ${state.puzzlesRequired} Puzzles`;
    if (timeEl) timeEl.textContent = `${state.timeLeft}s`;
    if (scoreEl) scoreEl.textContent = state.score;
    if (totalEl) totalEl.textContent = state.totalSum;
    if (feedbackEl) feedbackEl.textContent = state.feedback;

    if (resultOverlay) {
      resultOverlay.classList.toggle('hidden', !state.isGameOver);
      if (state.isGameOver && resultTitle && resultDesc) {
        if (state.outcome === 'success') {
          resultTitle.textContent = `REALM COMPLETE • RANK ${state.rating}`;
          resultDesc.textContent = `Reward: ${state.reward} | Accuracy: ${state.accuracy}% | Time Left: ${state.timeLeft}s | Final Score: ${state.score}`;
          if (nextLevelBtn) nextLevelBtn.style.display = state.realmId < 10 ? 'block' : 'none';
        } else {
          resultTitle.textContent = 'TIME EXPIRED';
          resultDesc.textContent = `Solved ${state.puzzlesSolved}/${state.puzzlesRequired} puzzles | Accuracy: ${state.accuracy}% | Score: ${state.score}`;
          if (nextLevelBtn) nextLevelBtn.style.display = 'none';
        }
      }
    }

    const board = document.querySelector('.abacus-board');
    if (board && state.feedback && state.feedback.includes('Solved!')) {
      board.classList.remove('celebrate');
      void board.offsetWidth;
      board.classList.add('celebrate');
    }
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
        const hazard = state.hazards ? state.hazards[index] : 'none';
        if (hazard === 'warning') colEl.classList.add('hazard-warning');
        else if (hazard === 'active') colEl.classList.add('hazard-active');
        else if (sum === target) colEl.classList.add('matched');
        else if (sum > target) colEl.classList.add('over');

        const targetLabel = document.createElement('div');
        targetLabel.className = 'col-target';
        targetLabel.textContent = `Target: ${target}`;
        colEl.appendChild(targetLabel);

        if (hazard !== 'none') {
          const hazardBanner = document.createElement('div');
          hazardBanner.className = `hazard-banner ${hazard}`;
          hazardBanner.textContent = hazard === 'warning' ? '⚠ FRACTURE SOON' : '❄ FROST FRACTURE';
          colEl.appendChild(hazardBanner);
        }

        const rodArea = document.createElement('div');
        rodArea.className = 'col-rod-area';
        rodArea.addEventListener('mouseenter', () => this.setAimedColumn(index));
        rodArea.addEventListener('click', () => this.fireAtColumn(index));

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

        colEl.appendChild(rodArea);
        colEl.appendChild(footer);
        rodsContainer.appendChild(colEl);
      });
    }
  }
}
