import { Application } from 'pixi.js';
import { sceneManager, loadAssets } from './managers/SceneManager';
import { responsiveManager } from './managers/ResponsiveManager';
import { MainMenuScene } from './scenes/MainMenuScene';
import { GameScene } from './scenes/GameScene';
import { ResultScene } from './scenes/ResultScene';

async function main() {
  // 建立 PixiJS Application
  const app = new Application();
  await app.init({
    background: 0x1a1a2e,
    resizeTo: window,
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });

  // 掛載到 DOM
  const container = document.getElementById('app');
  if (container) {
    container.appendChild(app.canvas);
  }

  // 載入資源並更新進度條
  const progressBar = document.getElementById('progress-bar');
  const loadingText = document.getElementById('loading-text');
  const loader = document.getElementById('loader');

  await loadAssets((percent) => {
    if (progressBar) progressBar.style.width = `${percent}%`;
    if (loadingText) loadingText.innerText = `Loading... ${percent}%`;
  });

  // 漸淡隱藏 loader
  if (loader) {
    loader.style.opacity = '0';
    await new Promise((resolve) => setTimeout(resolve, 500));
    loader.style.display = 'none';
  }

  // 初始化管理器
  sceneManager.init(app);
  responsiveManager.init(app);

  // 註冊場景
  sceneManager.register('menu', MainMenuScene);
  sceneManager.register('game', GameScene);
  sceneManager.register('result', ResultScene);

  // 進入主選單
  await sceneManager.goTo('menu');
}

main().catch(console.error);
