import { Container, Graphics, Text, TextStyle, Sprite, Assets } from 'pixi.js';
import { DESIGN } from '../constants';

export class DialogBox extends Container {
  private bg: Graphics;
  private titleText: Text;
  private bodyText: Text;
  private buttons: Container[] = [];
  private overlay: Graphics;
  private imageContainer: Container;

  constructor() {
    super();
    this.visible = false;

    // Full screen overlay
    this.overlay = new Graphics();
    this.overlay.rect(0, 0, 2000, 2000);
    this.overlay.fill({ color: 0x000000, alpha: 0.6 });
    this.overlay.x = -1000;
    this.overlay.y = -1000;
    this.overlay.eventMode = 'static'; // Block clicks through
    this.addChild(this.overlay);

    // Dialog panel
    const panelW = 320;
    const panelH = 280;

    this.bg = new Graphics();
    this.bg.roundRect(-panelW / 2, -panelH / 2, panelW, panelH, 20);
    this.bg.fill({ color: DESIGN.COLORS.darker, alpha: 0.95 });
    this.bg.stroke({ color: DESIGN.COLORS.secondary, alpha: 0.6, width: 2 });
    this.addChild(this.bg);

    // Image container (for chest/bomb sprites)
    this.imageContainer = new Container();
    this.imageContainer.y = -85;
    this.addChild(this.imageContainer);

    this.titleText = new Text({
      text: '',
      style: new TextStyle({
        fontFamily: '"Noto Sans TC", "Inter", sans-serif',
        fontSize: 22,
        fontWeight: '700',
        fill: DESIGN.COLORS.text,
        align: 'center',
      }),
    });
    this.titleText.anchor.set(0.5);
    this.titleText.y = -30;
    this.addChild(this.titleText);

    this.bodyText = new Text({
      text: '',
      style: new TextStyle({
        fontFamily: '"Noto Sans TC", "Inter", sans-serif',
        fontSize: 16,
        fill: DESIGN.COLORS.textDim,
        align: 'center',
        wordWrap: true,
        wordWrapWidth: 280,
      }),
    });
    this.bodyText.anchor.set(0.5);
    this.bodyText.y = 15;
    this.addChild(this.bodyText);
  }

  show(
    title: string,
    body: string,
    actions: Array<{ label: string; color?: number; onClick: () => void }>,
    imagePath?: string,
  ): void {
    this.titleText.text = title;
    this.bodyText.text = body;

    // Clear old image
    this.imageContainer.removeChildren();

    // Show image if provided
    if (imagePath) {
      const tex = Assets.get(imagePath);
      if (tex) {
        const sprite = new Sprite(tex);
        sprite.anchor.set(0.5);
        sprite.width = 72;
        sprite.height = 72;
        this.imageContainer.addChild(sprite);

        // Adjust layout for image
        this.titleText.y = -20;
        this.bodyText.y = 20;
      } else {
        this.titleText.y = -30;
        this.bodyText.y = 15;
      }
    } else {
      this.titleText.y = -50;
      this.bodyText.y = -5;
    }

    // Remove old buttons
    this.buttons.forEach((b) => b.destroy({ children: true }));
    this.buttons = [];

    const btnW = 120;
    const btnH = 40;
    const gap = 16;
    const totalW = actions.length * btnW + (actions.length - 1) * gap;
    const startX = -totalW / 2 + btnW / 2;

    actions.forEach((action, i) => {
      const btn = new Container();
      btn.x = startX + i * (btnW + gap);
      btn.y = 80;
      btn.eventMode = 'static';
      btn.cursor = 'pointer';

      const bg = new Graphics();
      bg.roundRect(-btnW / 2, -btnH / 2, btnW, btnH, 10);
      bg.fill({ color: action.color || DESIGN.COLORS.primary });
      btn.addChild(bg);

      const label = new Text({
        text: action.label,
        style: new TextStyle({
          fontFamily: '"Noto Sans TC", "Inter", sans-serif',
          fontSize: 16,
          fontWeight: '600',
          fill: 0xffffff,
        }),
      });
      label.anchor.set(0.5);
      btn.addChild(label);

      btn.on('pointerdown', () => {
        this.hide();
        action.onClick();
      });

      // Hover effect
      btn.on('pointerover', () => {
        btn.scale.set(1.05);
      });
      btn.on('pointerout', () => {
        btn.scale.set(1);
      });

      this.addChild(btn);
      this.buttons.push(btn);
    });

    this.visible = true;
    this.alpha = 0;
    this.fadeIn();
  }

  hide(): void {
    this.visible = false;
  }

  private fadeIn(): void {
    let frame = 0;
    const animate = () => {
      frame++;
      this.alpha = Math.min(1, frame / 8);
      this.scale.set(0.9 + 0.1 * Math.min(1, frame / 8));
      if (frame < 8) {
        requestAnimationFrame(animate);
      }
    };
    requestAnimationFrame(animate);
  }
}
