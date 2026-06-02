import { Application, Container, Graphics, Text, TextStyle, Sprite, Assets } from 'pixi.js';
import { BaseScene, sceneManager } from '../managers/SceneManager';
import { i18n } from '../managers/I18nManager';
import { gameStore } from '../managers/GameStore';
import { audioManager } from '../managers/AudioManager';
import { DESIGN, ASSETS } from '../constants';
import { BombType } from '../types';
import type { ResultData } from '../types';
import type { LayoutMode } from '../managers/ResponsiveManager';

interface ExtendedResultData extends ResultData {
  nukeDeduction?: number;
  bombType?: string;
  bombImagePath?: string;
}

export class ResultScene extends BaseScene {
  private particles: Array<{
    g: Graphics;
    vx: number;
    vy: number;
    life: number;
  }> = [];
  private data!: ExtendedResultData;
  private animId: number | null = null;

  constructor(app: Application) {
    super(app);
  }

  onEnter(data?: unknown): void {
    this.data = data as ExtendedResultData;
    this.buildUI();
    if (this.data.win) {
      this.spawnConfetti();
    }
  }

  onExit(): void {
    this.particles = [];
    if (this.animId !== null) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  }

  onResize(_w: number, _h: number, _mode: LayoutMode): void {
    this.removeChildren();
    this.particles = [];
    this.buildUI();
    if (this.data?.win) {
      this.spawnConfetti();
    }
  }

  private buildUI(): void {
    const w = this.app.renderer.width;
    const h = this.app.renderer.height;
    const isLandscape = w > h;
    let scale = Math.min(w / 390, h / 844, 1.5);
    if (isLandscape) {
      scale *= 1.5;
    }
    const data = this.data;

    // Background - use rich image background if loaded, with dark overlay for readability
    const bgTex = Assets.get(data.win ? ASSETS.bg.main : ASSETS.bg.game);
    if (bgTex) {
      const bgSprite = new Sprite(bgTex);
      bgSprite.width = w;
      bgSprite.height = h;
      this.addChild(bgSprite);

      const overlay = new Graphics();
      overlay.rect(0, 0, w, h);
      overlay.fill({ color: 0x000000, alpha: 0.5 });
      this.addChild(overlay);
    } else {
      const bg = new Graphics();
      bg.rect(0, 0, w, h);
      bg.fill({ color: DESIGN.COLORS.dark });
      this.addChild(bg);
    }

    // Result color accent
    const accentColor = data.win ? DESIGN.COLORS.success : DESIGN.COLORS.danger;

    const infoX = isLandscape ? w * 0.32 : w / 2;
    const infoOffsetY = isLandscape ? 25 * scale : 0;

    // Large glow circle
    const glow = new Graphics();
    glow.circle(infoX, h * 0.3 + infoOffsetY, 120 * scale);
    glow.fill({ color: accentColor, alpha: 0.1 });
    this.addChild(glow);
    const glow2 = new Graphics();
    glow2.circle(infoX, h * 0.3 + infoOffsetY, 80 * scale);
    glow2.fill({ color: accentColor, alpha: 0.15 });
    this.addChild(glow2);

    // Result icon - use bomb sprite on loss, winIcon on win, emoji fallback
    if (!data.win && data.bombImagePath) {
      const bombTex = Assets.get(data.bombImagePath);
      if (bombTex) {
        const bombSprite = new Sprite(bombTex);
        bombSprite.anchor.set(0.5);
        bombSprite.width = 96 * scale;
        bombSprite.height = 96 * scale;
        bombSprite.x = infoX;
        bombSprite.y = h * 0.22 + infoOffsetY;
        this.addChild(bombSprite);
      } else {
        const emoji = new Text({
          text: '💥',
          style: new TextStyle({ fontSize: 72 * scale }),
        });
        emoji.anchor.set(0.5);
        emoji.x = infoX;
        emoji.y = h * 0.22 + infoOffsetY;
        this.addChild(emoji);
      }
    } else if (data.win) {
      let winTex = null;
      try {
        winTex = Assets.get(ASSETS.ui.winIcon);
      } catch (e) {
        console.warn('winIcon not found in Assets', e);
      }

      if (winTex) {
        const winSprite = new Sprite(winTex);
        winSprite.anchor.set(0.5);
        winSprite.width = 110 * scale;
        winSprite.height = 110 * scale;
        winSprite.x = infoX;
        winSprite.y = h * 0.22 + infoOffsetY;
        this.addChild(winSprite);
      } else {
        const emoji = new Text({
          text: '🎉',
          style: new TextStyle({ fontSize: 72 * scale }),
        });
        emoji.anchor.set(0.5);
        emoji.x = infoX;
        emoji.y = h * 0.22 + infoOffsetY;
        this.addChild(emoji);
      }
    } else {
      const emoji = new Text({
        text: '💥',
        style: new TextStyle({ fontSize: 72 * scale }),
      });
      emoji.anchor.set(0.5);
      emoji.x = infoX;
      emoji.y = h * 0.22 + infoOffsetY;
      this.addChild(emoji);
    }

    // Title
    const title = new Text({
      text: data.win ? i18n.t('result.win') : i18n.t('result.lose'),
      style: new TextStyle({
        fontFamily: '"Noto Sans TC", "Inter", sans-serif',
        fontSize: 36 * scale,
        fontWeight: '900',
        fill: accentColor,
        dropShadow: {
          color: accentColor,
          blur: 15,
          distance: 0,
        },
      }),
    });
    title.anchor.set(0.5);
    title.x = infoX;
    title.y = h * 0.35 + infoOffsetY;
    this.addChild(title);

    // Earnings
    const earningsText = new Text({
      text: i18n.t('result.total', { amount: data.earnings }),
      style: new TextStyle({
        fontFamily: '"Noto Sans TC", "Inter", sans-serif',
        fontSize: 24 * scale,
        fontWeight: '700',
        fill: data.earnings > 0 ? DESIGN.COLORS.accent : DESIGN.COLORS.textDim,
      }),
    });
    earningsText.anchor.set(0.5);
    earningsText.x = infoX;
    earningsText.y = isLandscape ? title.y + 48 * scale : h * 0.43 + infoOffsetY;
    this.addChild(earningsText);

    // Click count
    const clicksText = new Text({
      text: i18n.t('result.clicks_made', { count: data.clickCount }),
      style: new TextStyle({
        fontFamily: '"Inter", sans-serif',
        fontSize: 16 * scale,
        fill: DESIGN.COLORS.textDim,
      }),
    });
    clicksText.anchor.set(0.5);
    clicksText.x = infoX;
    clicksText.y = isLandscape ? earningsText.y + 38 * scale : h * 0.48 + infoOffsetY;
    this.addChild(clicksText);

    // Nuke deduction info
    let lastTextY = clicksText.y;
    if (data.bombType === BombType.Nuke && data.nukeDeduction) {
      const nukeText = new Text({
        text: i18n.t('bomb.nuke_explode', { amount: data.nukeDeduction }),
        style: new TextStyle({
          fontFamily: '"Noto Sans TC", "Inter", sans-serif',
          fontSize: 14 * scale,
          fill: DESIGN.COLORS.danger,
          wordWrap: true,
          wordWrapWidth: 300 * scale,
          align: 'center',
        }),
      });
      nukeText.anchor.set(0.5);
      nukeText.x = infoX;
      nukeText.y = isLandscape ? clicksText.y + 38 * scale : h * 0.53 + infoOffsetY;
      this.addChild(nukeText);
      lastTextY = nukeText.y;
    }

    // Current savings
    const savingsText = new Text({
      text: `${i18n.t('ui.savings')}: 🪙 ${gameStore.player.totalCoins}`,
      style: new TextStyle({
        fontFamily: '"Inter", sans-serif',
        fontSize: 18 * scale,
        fontWeight: '600',
        fill: DESIGN.COLORS.accent,
      }),
    });
    savingsText.anchor.set(0.5);
    savingsText.x = infoX;
    savingsText.y = isLandscape ? lastTextY + 38 * scale : h * 0.58 + infoOffsetY;
    this.addChild(savingsText);

    // Buttons
    const btnX = isLandscape ? w * 0.68 : w / 2;

    const playAgainBtn = this.createButton(
      i18n.t('result.play_again'),
      DESIGN.COLORS.primary,
      200 * scale,
      50 * scale,
    );
    playAgainBtn.x = btnX;
    playAgainBtn.y = isLandscape ? h * 0.44 : h * 0.7;
    playAgainBtn.on('pointerdown', () => {
      audioManager.playClick();
      sceneManager.goTo('game');
    });
    this.addChild(playAgainBtn);

    const menuBtn = this.createButton(
      i18n.t('result.back_to_menu'),
      DESIGN.COLORS.panel,
      200 * scale,
      50 * scale,
    );
    menuBtn.x = btnX;
    menuBtn.y = isLandscape ? h * 0.62 : h * 0.78;
    menuBtn.on('pointerdown', () => {
      audioManager.playClick();
      sceneManager.goTo('menu');
    });
    this.addChild(menuBtn);
  }

  private createButton(
    btnLabel: string,
    color: number,
    width: number,
    height: number,
  ): Container {
    const btn = new Container();
    btn.eventMode = 'static';
    btn.cursor = 'pointer';

    const shadow = new Graphics();
    shadow.roundRect(-width / 2, -height / 2 + 3, width, height, 14);
    shadow.fill({ color: 0x000000, alpha: 0.3 });
    btn.addChild(shadow);

    const bg = new Graphics();
    bg.roundRect(-width / 2, -height / 2, width, height, 14);
    bg.fill({ color });
    bg.stroke({ color: 0xffffff, alpha: 0.15, width: 1.5 });
    btn.addChild(bg);

    const text = new Text({
      text: btnLabel,
      style: new TextStyle({
        fontFamily: '"Noto Sans TC", "Inter", sans-serif',
        fontSize: 18,
        fontWeight: '700',
        fill: 0xffffff,
      }),
    });
    text.anchor.set(0.5);
    btn.addChild(text);

    btn.on('pointerover', () => btn.scale.set(1.05));
    btn.on('pointerout', () => btn.scale.set(1));

    return btn;
  }

  private spawnConfetti(): void {
    if (this.animId !== null) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }

    const w = this.app.renderer.width;
    const h = this.app.renderer.height;
    const colors = [0xff6b35, 0xffd700, 0x00d4aa, 0xff4757, 0x2ed573, 0x7c4dff];

    for (let i = 0; i < 40; i++) {
      const g = new Graphics();
      const color = colors[Math.floor(Math.random() * colors.length)];
      const size = 3 + Math.random() * 5;
      if (Math.random() < 0.5) {
        g.rect(-size / 2, -size, size, size * 2);
      } else {
        g.circle(0, 0, size);
      }
      g.fill({ color });
      g.x = Math.random() * w;
      g.y = -10 - Math.random() * 100;
      g.rotation = Math.random() * Math.PI * 2;
      this.addChild(g);

      this.particles.push({
        g,
        vx: (Math.random() - 0.5) * 4,
        vy: 1 + Math.random() * 3,
        life: 0,
      });
    }

    const animate = () => {
      if (!this.parent) return;
      let alive = false;
      for (const p of this.particles) {
        p.life++;
        p.g.x += p.vx;
        p.g.y += p.vy;
        p.g.rotation += 0.05;
        p.vy += 0.05;
        if (p.g.y < h + 20) alive = true;
        else p.g.visible = false;
      }
      if (alive) {
        this.animId = requestAnimationFrame(animate);
      } else {
        this.animId = null;
      }
    };
    this.animId = requestAnimationFrame(animate);
  }
}
