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

  const settingInputs = document.querySelectorAll('#screen-settings input[type="checkbox"]');
  if (settingInputs[0]) {
    settingInputs[0].addEventListener('change', (e) => audio.setMusicEnabled(e.target.checked));
  }
  if (settingInputs[1]) {
    settingInputs[1].addEventListener('change', (e) => audio.setSfxEnabled(e.target.checked));
  }
  if (settingInputs[2]) {
    settingInputs[2].addEventListener('change', (e) => {
      engine.environment.particlesEnabled = e.target.checked;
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
      const nextId = Math.min(5, game.realmId + 1);
      engine.setRealm(nextId);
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
