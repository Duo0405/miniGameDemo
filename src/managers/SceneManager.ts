import { Application, Container, Assets, Texture } from 'pixi.js';
import { ASSETS } from '../constants';
import { makeTextureTransparent } from '../utils/textureUtils';

export type SceneConstructor = new (app: Application) => BaseScene;

export abstract class BaseScene extends Container {
  protected app: Application;

  constructor(app: Application) {
    super();
    this.app = app;
  }

  abstract onEnter(data?: unknown): void;
  abstract onExit(): void;
}

class SceneManager {
  private app!: Application;
  private currentScene: BaseScene | null = null;
  private scenes = new Map<string, SceneConstructor>();

  init(app: Application): void {
    this.app = app;
  }

  register(name: string, ctor: SceneConstructor): void {
    this.scenes.set(name, ctor);
  }

  async goTo(name: string, data?: unknown): Promise<void> {
    if (this.currentScene) {
      this.currentScene.onExit();
      this.app.stage.removeChild(this.currentScene);
      this.currentScene.destroy({ children: true });
    }

    const Ctor = this.scenes.get(name);
    if (!Ctor) throw new Error(`Scene "${name}" not registered`);

    this.currentScene = new Ctor(this.app);
    this.app.stage.addChild(this.currentScene);
    this.currentScene.onEnter(data);
  }

  getCurrentScene(): BaseScene | null {
    return this.currentScene;
  }
}

export const sceneManager = new SceneManager();

// ===== Asset Loading =====

export async function loadAssets(onProgress?: (percent: number) => void): Promise<void> {
  const allPaths: string[] = [];

  const collect = (obj: Record<string, unknown>) => {
    for (const val of Object.values(obj)) {
      if (typeof val === 'string') allPaths.push(val);
      else if (typeof val === 'object' && val)
        collect(val as Record<string, unknown>);
    }
  };
  collect(ASSETS as unknown as Record<string, unknown>);

  const total = allPaths.length;
  let loaded = 0;

  if (onProgress) onProgress(0);

  // Try to load each asset individually, skip missing ones
  for (const path of allPaths) {
    try {
      const tex = await Assets.load(path);
      if (
        !path.includes('bg/') &&
        !path.includes('bg_') &&
        tex instanceof Texture
      ) {
        const transparentTex = makeTextureTransparent(tex);
        if (transparentTex !== tex) {
          Assets.cache.set(path, transparentTex);
        }
      }
    } catch {
      console.warn(`Asset not found, skipping: ${path}`);
    } finally {
      loaded++;
      if (onProgress) {
        onProgress(Math.round((loaded / total) * 100));
      }
    }
  }
}
