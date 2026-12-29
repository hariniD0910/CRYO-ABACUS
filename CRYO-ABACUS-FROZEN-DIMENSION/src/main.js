import { GameEngine } from './engine/GameEngine.js';
import { AbacusGame } from './engine/AbacusGame.js';
import { UIManager } from './interface/UIManager.js';
import { AssetLoader } from './assets/AssetLoader.js';
import { AudioManager } from './assets/AudioManager.js';

/**
 * Application Bootstrap
 * Connects the AssetLoader, GameEngine, AbacusGame, and UIManager.
 */
async function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const ui = new UIManager();
  const assets = new AssetLoader();
  const audio = new AudioManager();

  await assets.loadManifest({ images: [], audio: [] });

  let prevScore = 0;
  const game = new AbacusGame((gameState) => {
    if (gameState.score > prevScore) {
      audio.playScore();
    }
    prevScore = gameState.score;

    if (gameState.feedback && gameState.feedback.includes('shattered')) {
      audio.playFractureHit();
    }
    if (gameState.isGameOver && gameState.outcome === 'success') {
      ui.markLevelCompleted(gameState.realmId);
      ui.checkAchievements(gameState);
    }
    ui.renderGameState(gameState);
  });

  const engine = new GameEngine(canvas, (stats) => {
    ui.updateStats(stats);
  });
  engine.onUpdate = (dt) => game.update(dt);

  document.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.startMusic();
      audio.playButton();
    });
  });

  const musicToggle = document.getElementById('set-music-toggle');
  const musicVol = document.getElementById('set-music-vol');
  const sfxToggle = document.getElementById('set-sfx-toggle');
  const sfxVol = document.getElementById('set-sfx-vol');
  const particlesToggle = document.getElementById('set-particles-toggle');
  const fullscreenBtn = document.getElementById('btn-fullscreen');

  if (musicToggle) musicToggle.addEventListener('change', (e) => audio.setMusicEnabled(e.target.checked));
  if (musicVol) musicVol.addEventListener('input', (e) => audio.setMusicVolume(e.target.value));
  if (sfxToggle) sfxToggle.addEventListener('change', (e) => audio.setSfxEnabled(e.target.checked));
  if (sfxVol) sfxVol.addEventListener('input', (e) => audio.setSfxVolume(e.target.value));
  if (particlesToggle) {
    particlesToggle.addEventListener('change', (e) => {
      engine.environment.particlesEnabled = e.target.checked;
    });
  }
  if (fullscreenBtn) {
    fullscreenBtn.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });
  }

  ui.bindGameplayControls({
    onLaunchRod: (colIndex) => {
      audio.playLaunch();
      game.launchToColumn(colIndex);
    },
    onClearColumn: (colIndex) => game.clearColumn(colIndex),
    onSelectBead: (val) => game.selectBead(val),
    onPause: () => game.togglePause(),
    onResume: () => game.togglePause(),
    onRestart: () => game.start(game.realmId),
    onNextLevel: () => {
      const nextId = Math.min(10, game.realmId + 1);
      engine.setRealm(((nextId - 1) % 5) + 1);
      game.start(nextId);
    },
  });

  ui.bindNavigation({
    onStartGame: (realmId = 1) => {
      engine.setRealm(realmId);
      engine.setState('ACTIVE');
      game.start(realmId);
    },
    onReturnMenu: () => {
      engine.setRealm(1);
      engine.setState('MENU');
    },
  });

  engine.init();
}

bootstrap().catch((err) => {
  console.error('Failed to initialize CRYO ABACUS - FROZEN DIMENSION:', err);
});
