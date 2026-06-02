import {
  Container,
  Graphics,
  Text,
  TextStyle,
  Sprite,
  Assets,
  Texture,
} from 'pixi.js';
import { DESIGN, ASSETS } from '../constants';

export class ClickButton extends Container {
  private bg: Graphics | null = null;
  private sprite: Sprite | null = null;
  private glow: Graphics;
  private btnLabel: Text;
  private _enabled = true;
  private pulsePhase = 0;
  private _radius: number;

  constructor(
    radius: number = 80,
    labelText: string = '按！',
  ) {
    super();
    this._radius = radius;
    this.eventMode = 'static';
    this.cursor = 'pointer';

    // 外發光
    this.glow = new Graphics();
    this.addChild(this.glow);

    // 主按鈕 - 嘗試載入圖片
    const texPath = ASSETS.ui.btnClick;
    let tex: Texture | null = null;
    try {
      tex = Assets.get(texPath);
    } catch {
      console.warn(`Asset not found: ${texPath}`);
    }

    if (tex) {
      this.sprite = new Sprite(tex);
      this.sprite.anchor.set(0.5);
      this.sprite.width = radius * 2;
      this.sprite.height = radius * 2;
      this.addChild(this.sprite);
    } else {
      this.bg = new Graphics();
      this.addChild(this.bg);
    }

    // 標籤
    this.btnLabel = new Text({
      text: labelText,
      style: new TextStyle({
        fontFamily: '"Noto Sans TC", "Inter", sans-serif',
        fontSize: Math.floor(radius * 0.4),
        fontWeight: '900',
        fill: 0xffffff,
        dropShadow: {
          color: 0x000000,
          blur: 4,
          distance: 2,
          angle: Math.PI / 4,
        },
      }),
    });
    this.btnLabel.anchor.set(0.5);
    this.addChild(this.btnLabel);

    // 如果是用圖片，就把文字隱藏起來
    if (this.sprite) {
      this.btnLabel.visible = false;
    }

    this.drawButton();

    // 互動
    this.on('pointerdown', this.onPress, this);
    this.on('pointerup', this.onRelease, this);
    this.on('pointerupoutside', this.onRelease, this);
  }

  private drawButton(): void {
    const r = this._radius;

    // Glow
    this.glow.clear();
    this.glow.circle(0, 0, r + 15);
    this.glow.fill({ color: DESIGN.COLORS.primary, alpha: 0.3 });

    // Main button (only if using fallback Graphics)
    if (this.bg) {
      this.bg.clear();

      // Shadow
      this.bg.circle(0, 4, r);
      this.bg.fill({ color: 0x000000, alpha: 0.3 });

      // Button body
      this.bg.circle(0, 0, r);
      this.bg.fill({ color: DESIGN.COLORS.primary });

      // Highlight
      this.bg.circle(0, -r * 0.15, r * 0.85);
      this.bg.fill({ color: 0xff8c5a, alpha: 0.5 });

      // Inner bright spot
      this.bg.circle(0, -r * 0.25, r * 0.5);
      this.bg.fill({ color: 0xffa57a, alpha: 0.3 });

      // Rim
      this.bg.circle(0, 0, r);
      this.bg.stroke({ color: 0xffffff, alpha: 0.2, width: 3 });
    }
  }

  updateLabel(text: string): void {
    this.btnLabel.text = text;
  }

  set enabled(val: boolean) {
    this._enabled = val;
    this.alpha = val ? 1 : 0.5;
    this.cursor = val ? 'pointer' : 'default';
  }

  private onPress(): void {
    if (!this._enabled) return;
    this.scale.set(0.92);
  }

  private onRelease(): void {
    if (!this._enabled) return;
    this.scale.set(1);
  }

  /** 點擊後的彈跳動畫 */
  bounce(): void {
    let frame = 0;
    const animate = () => {
      frame++;
      const progress = frame / 8;
      const bounceScale = 1 + Math.sin(progress * Math.PI) * 0.15;
      this.scale.set(bounceScale);
      if (frame < 8) {
        requestAnimationFrame(animate);
      } else {
        this.scale.set(1);
      }
    };
    requestAnimationFrame(animate);
  }

  updatePulse(_dt: number): void {
    this.pulsePhase += _dt * 2;
    const pulseAlpha = 0.2 + Math.sin(this.pulsePhase) * 0.1;
    this.glow.alpha = pulseAlpha * 3;
  }
}
