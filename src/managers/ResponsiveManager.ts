import { Application } from 'pixi.js';
import { DESIGN } from '../constants';
import { BaseScene } from './SceneManager';

export type LayoutMode = 'portrait' | 'landscape';

class ResponsiveManager {
  private app!: Application;
  private _mode: LayoutMode = 'portrait';
  private _scale = 1;
  private listeners: Array<(mode: LayoutMode) => void> = [];

  get mode(): LayoutMode {
    return this._mode;
  }
  get scale(): number {
    return this._scale;
  }
  get width(): number {
    return this.app.renderer.width;
  }
  get height(): number {
    return this.app.renderer.height;
  }

  init(app: Application): void {
    this.app = app;
    this.resize();

    const onResize = () => this.resize();
    window.addEventListener('resize', onResize);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onResize);
    }
  }

  onChange(fn: (mode: LayoutMode) => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const prevMode = this._mode;
    this._mode = w > h ? 'landscape' : 'portrait';

    this._scale = Math.min(
      w / DESIGN.BASE_W,
      h / DESIGN.BASE_H,
    );

    this.app.renderer.resize(w, h);
    this.app.stage.scale.set(1); // We'll handle positioning manually

    if (prevMode !== this._mode) {
      this.listeners.forEach((fn) => fn(this._mode));
    }

    // Re-layout current scene
    const scene = this.app.stage.children[0] as BaseScene | undefined;
    if (scene && 'onResize' in scene && typeof (scene as any).onResize === 'function') {
      (scene as any).onResize(w, h, this._mode);
    }
  }
}

export const responsiveManager = new ResponsiveManager();
