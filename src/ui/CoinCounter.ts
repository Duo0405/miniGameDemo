import { Container, Text, TextStyle, Graphics, Sprite, Assets } from 'pixi.js';
import { DESIGN, ASSETS } from '../constants';

export class CoinCounter extends Container {
  private content: Container;
  private coinText: Text;
  private targetValue = 0;
  private displayValue = 0;
  private animating = false;

  constructor() {
    super();

    // Create an inner content container for scaling animation
    // to prevent overriding the layout scale of the parent
    this.content = new Container();
    this.addChild(this.content);

    // Background panel
    const bg = new Graphics();
    bg.roundRect(-100, -20, 200, 40, 12);
    bg.fill({ color: DESIGN.COLORS.dark, alpha: 0.7 });
    bg.stroke({ color: DESIGN.COLORS.accent, alpha: 0.4, width: 1.5 });
    this.content.addChild(bg);

    // Coin icon sprite (fallback to emoji if not loaded)
    const coinTex = Assets.get(ASSETS.ui.coinIcon);
    if (coinTex) {
      const coinSprite = new Sprite(coinTex);
      coinSprite.anchor.set(0.5);
      coinSprite.width = 28;
      coinSprite.height = 28;
      coinSprite.x = -65;
      this.content.addChild(coinSprite);
    }

    // Number text
    this.coinText = new Text({
      text: coinTex ? '0' : '🪙 0',
      style: new TextStyle({
        fontFamily: '"Noto Sans TC", "Inter", sans-serif',
        fontSize: 22,
        fontWeight: '700',
        fill: DESIGN.COLORS.accent,
      }),
    });
    this.coinText.anchor.set(0.5);
    this.coinText.x = coinTex ? 10 : 0;
    this.content.addChild(this.coinText);

    // Store whether we use sprite for formatting
    (this as any)._useCoinSprite = !!coinTex;
  }

  setValue(value: number, animate = true): void {
    this.targetValue = value;
    if (!animate) {
      this.displayValue = value;
      this.updateText(value);
      return;
    }
    if (!this.animating) {
      this.animating = true;
      this.animateValue();
    }
  }

  private updateText(value: number): void {
    const num = Math.floor(value);
    this.coinText.text = (this as any)._useCoinSprite ? `${num}` : `🪙 ${num}`;
  }

  private animateValue(): void {
    const step = () => {
      const diff = this.targetValue - this.displayValue;
      if (Math.abs(diff) < 1) {
        this.displayValue = this.targetValue;
        this.updateText(this.displayValue);
        this.animating = false;
        this.content.scale.set(1);
        return;
      }
      this.displayValue += diff * 0.15;
      this.updateText(this.displayValue);

      // Scale pop effect on the inner content container
      const intensity = Math.min(Math.abs(diff) / 100, 0.2);
      this.content.scale.set(1 + intensity);

      requestAnimationFrame(() => {
        this.content.scale.set(1);
        requestAnimationFrame(step);
      });
    };
    requestAnimationFrame(step);
  }
}
