import { GameEngine } from './engine/GameEngine.js';
import { AbacusGame } from './engine/AbacusGame.js';
import { UIManager } from './interface/UIManager.js';
import { AssetLoader } from './assets/AssetLoader.js';

/**
 * Application Bootstrap
 * Connects the AssetLoader, GameEngine, AbacusGame, and UIManager.
 */
async function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const ui = new UIManager();
  const assets = new AssetLoader();

  await assets.loadManifest({ images: [], audio: [] });

  const game = new AbacusGame((gameState) => {
    if (gameState.isGameOver && gameState.outcome === 'success') {
      ui.markLevelCompleted(gameState.realmId);
    }
    ui.renderGameState(gameState);
  });

  const engine = new GameEngine(canvas, (stats) => {
    ui.updateStats(stats);
  });
  engine.onUpdate = (dt) => game.update(dt);

  ui.bindGameplayControls({
    onLaunchRod: (colIndex) => game.launchToColumn(colIndex),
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
