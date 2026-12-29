import { GameEngine } from './engine/GameEngine.js';
import { UIManager } from './interface/UIManager.js';
import { AssetLoader } from './assets/AssetLoader.js';

/**
 * Application Bootstrap
 * Connects the AssetLoader, GameEngine, and UIManager.
 */
async function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const ui = new UIManager();
  const assets = new AssetLoader();

  // Preload future assets here
  await assets.loadManifest({ images: [], audio: [] });

  const engine = new GameEngine(canvas, (stats) => {
    ui.updateStats(stats);
  });

  ui.bindNavigation({
    onStartGame: (realmId = 1) => {
      engine.setRealm(realmId);
      engine.setState('ACTIVE');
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
