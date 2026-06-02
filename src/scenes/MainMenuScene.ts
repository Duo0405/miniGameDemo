import { Application, Container, Graphics, Text, TextStyle, Sprite, Assets } from 'pixi.js';
import { BaseScene } from '../managers/SceneManager';
import { sceneManager } from '../managers/SceneManager';
import { i18n } from '../managers/I18nManager';
import { gameStore } from '../managers/GameStore';
import { audioManager } from '../managers/AudioManager';
import { DESIGN, ASSETS } from '../constants';
import type { LayoutMode } from '../managers/ResponsiveManager';
import { DialogBox } from '../ui/DialogBox';

export class MainMenuScene extends BaseScene {
  private particles: Array<{ g: Graphics; vx: number; vy: number; alpha: number }> = [];
  private animFrame = 0;
  private animId: number | null = null;
  private dialog!: DialogBox;

  constructor(app: Application) {
    super(app);
  }

  onEnter(): void {
    this.buildUI();
    this.startParticles();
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
    this.startParticles();
  }

  private buildUI(): void {
    const w = this.app.renderer.width;
    const h = this.app.renderer.height;

    // Background - use sprite if loaded, fallback to solid color
    const bgTex = Assets.get(ASSETS.bg.main);
    if (bgTex) {
      const bgSprite = new Sprite(bgTex);
      bgSprite.width = w;
      bgSprite.height = h;
      this.addChild(bgSprite);
      // Dark overlay for text readability
      const overlay = new Graphics();
      overlay.rect(0, 0, w, h);
      overlay.fill({ color: 0x000000, alpha: 0.35 });
      this.addChild(overlay);
    } else {
      const bg = new Graphics();
      bg.rect(0, 0, w, h);
      bg.fill({ color: DESIGN.COLORS.dark });
      this.addChild(bg);
      const gradient = new Graphics();
      gradient.rect(0, 0, w, h);
      gradient.fill({ color: DESIGN.COLORS.darker, alpha: 0.5 });
      this.addChild(gradient);
    }

    // Decorative circles
    for (let i = 0; i < 5; i++) {
      const circle = new Graphics();
      const cx = Math.random() * w;
      const cy = Math.random() * h;
      const r = 50 + Math.random() * 150;
      circle.circle(cx, cy, r);
      circle.fill({ color: DESIGN.COLORS.primary, alpha: 0.05 });
      this.addChild(circle);
    }

    const centerX = w / 2;
    const isLandscape = w > h;
    let scale = Math.min(w / 390, h / 844, 1.5);
    if (isLandscape) {
      scale *= 1.5;
    }

    // Title
    const title = new Text({
      text: i18n.t('menu.title'),
      style: new TextStyle({
        fontFamily: '"Noto Sans TC", "Inter", sans-serif',
        fontSize: 52 * scale,
        fontWeight: '900',
        fill: DESIGN.COLORS.text,
        dropShadow: {
          color: DESIGN.COLORS.primary,
          blur: 20,
          distance: 0,
        },
      }),
    });
    title.anchor.set(0.5);
    title.x = centerX;
    title.y = isLandscape ? h * 0.15 : h * 0.2;
    this.addChild(title);

    // Subtitle
    const subtitle = new Text({
      text: i18n.t('menu.subtitle'),
      style: new TextStyle({
        fontFamily: '"Noto Sans TC", "Inter", sans-serif',
        fontSize: 20 * scale,
        fill: DESIGN.COLORS.textDim,
        fontStyle: 'italic',
      }),
    });
    subtitle.anchor.set(0.5);
    subtitle.x = centerX;
    subtitle.y = title.y + 50 * scale;
    this.addChild(subtitle);

    // Total coins
    const coinsText = new Text({
      text: i18n.t('menu.total_coins', { amount: gameStore.player.totalCoins }),
      style: new TextStyle({
        fontFamily: '"Noto Sans TC", "Inter", sans-serif',
        fontSize: 18 * scale,
        fill: DESIGN.COLORS.accent,
      }),
    });
    coinsText.anchor.set(0.5);
    coinsText.x = centerX;
    coinsText.y = subtitle.y + 40 * scale;
    this.addChild(coinsText);

    // Start button
    const startBtn = this.createButton(
      i18n.t('menu.start'),
      DESIGN.COLORS.primary,
      220 * scale,
      56 * scale,
    );
    startBtn.x = isLandscape ? w * 0.32 : centerX;
    startBtn.y = isLandscape ? h * 0.48 : h * 0.48;
    startBtn.on('pointerdown', () => {
      audioManager.playClick();
      sceneManager.goTo('game');
    });
    this.addChild(startBtn);

    // How to Play button
    const howToPlayBtn = this.createButton(
      i18n.t('menu.how_to_play'),
      DESIGN.COLORS.panel,
      isLandscape ? 220 * scale : 160 * scale,
      isLandscape ? 56 * scale : 44 * scale,
      isLandscape ? 20 : 16,
    );
    howToPlayBtn.x = isLandscape ? w * 0.32 : centerX;
    howToPlayBtn.y = isLandscape ? h * 0.66 : startBtn.y + 65 * scale;
    howToPlayBtn.on('pointerdown', () => {
      audioManager.playClick();
      this.dialog.show(
        i18n.t('menu.how_to_play_title'),
        i18n.t('menu.how_to_play_body'),
        [],
        undefined,
        true
      );
    });
    this.addChild(howToPlayBtn);

    // Language toggle
    const langBtn = this.createButton(
      i18n.getLocale() === 'zh-TW' ? '🌐 English' : '🌐 中文',
      DESIGN.COLORS.panel,
      160 * scale,
      44 * scale,
      16 * scale,
    );
    langBtn.x = isLandscape ? w * 0.68 : centerX;
    langBtn.y = isLandscape ? h * 0.46 : howToPlayBtn.y + 60 * scale;
    langBtn.on('pointerdown', () => {
      audioManager.playClick();
      i18n.setLocale(i18n.getLocale() === 'zh-TW' ? 'en' : 'zh-TW');
      this.removeChildren();
      this.particles = [];
      this.buildUI();
      this.startParticles();
    });
    this.addChild(langBtn);

    // Sound toggles
    const soundRow = new Container();
    soundRow.x = isLandscape ? w * 0.68 : centerX;
    soundRow.y = isLandscape ? h * 0.64 : langBtn.y + 55 * scale;

    const sfxBtn = this.createButton(
      `🔊 ${i18n.t('menu.sound')}: ${audioManager.isSfxEnabled ? i18n.t('menu.on') : i18n.t('menu.off')}`,
      DESIGN.COLORS.panel,
      140 * scale,
      38 * scale,
      13 * scale,
    );
    sfxBtn.x = -80 * scale;
    sfxBtn.on('pointerdown', () => {
      const enabled = audioManager.toggleSfx();
      const textNode = (sfxBtn as any)._textNode as Text;
      if (textNode) {
        textNode.text = `🔊 ${i18n.t('menu.sound')}: ${enabled ? i18n.t('menu.on') : i18n.t('menu.off')}`;
      }
    });
    soundRow.addChild(sfxBtn);

    const bgmBtn = this.createButton(
      `🎵 ${i18n.t('menu.music')}: ${audioManager.isBgmEnabled ? i18n.t('menu.on') : i18n.t('menu.off')}`,
      DESIGN.COLORS.panel,
      140 * scale,
      38 * scale,
      13 * scale,
    );
    bgmBtn.x = 80 * scale;
    bgmBtn.on('pointerdown', () => {
      const enabled = audioManager.toggleBgm();
      const textNode = (bgmBtn as any)._textNode as Text;
      if (textNode) {
        textNode.text = `🎵 ${i18n.t('menu.music')}: ${enabled ? i18n.t('menu.on') : i18n.t('menu.off')}`;
      }
    });
    soundRow.addChild(bgmBtn);

    this.addChild(soundRow);

    // Dialog box (on top)
    this.dialog = new DialogBox();
    this.dialog.x = w / 2;
    this.dialog.y = h / 2;
    this.dialog.scale.set(scale);
    this.addChild(this.dialog);

    // Stats
    const stats = new Text({
      text: `🎮 ${gameStore.player.gamesPlayed} games | 🏆 ${gameStore.player.gamesWon} wins`,
      style: new TextStyle({
        fontFamily: '"Inter", sans-serif',
        fontSize: 14 * scale,
        fill: DESIGN.COLORS.textDim,
      }),
    });
    stats.anchor.set(0.5);
    stats.x = centerX;
    stats.y = h - 40 * scale;
    this.addChild(stats);
  }

  private createButton(
    btnLabel: string,
    color: number,
    width: number,
    height: number,
    fontSize: number = 20,
  ): Container {
    const btn = new Container();
    btn.eventMode = 'static';
    btn.cursor = 'pointer';

    // Shadow
    const shadow = new Graphics();
    shadow.roundRect(-width / 2, -height / 2 + 3, width, height, height / 3);
    shadow.fill({ color: 0x000000, alpha: 0.3 });
    btn.addChild(shadow);

    const bg = new Graphics();
    bg.roundRect(-width / 2, -height / 2, width, height, height / 3);
    bg.fill({ color });
    bg.stroke({ color: 0xffffff, alpha: 0.15, width: 1.5 });
    btn.addChild(bg);

    // Highlight
    const highlight = new Graphics();
    highlight.roundRect(
      -width / 2 + 4,
      -height / 2 + 2,
      width - 8,
      height / 2 - 2,
      height / 4,
    );
    highlight.fill({ color: 0xffffff, alpha: 0.1 });
    btn.addChild(highlight);

    const text = new Text({
      text: btnLabel,
      style: new TextStyle({
        fontFamily: '"Noto Sans TC", "Inter", sans-serif',
        fontSize,
        fontWeight: '700',
        fill: 0xffffff,
      }),
    });
    text.anchor.set(0.5);
    btn.addChild(text);
    (btn as any)._textNode = text;

    // Hover
    btn.on('pointerover', () => btn.scale.set(1.05));
    btn.on('pointerout', () => btn.scale.set(1));
    btn.on('pointerdown', () => btn.scale.set(0.95));
    btn.on('pointerup', () => btn.scale.set(1.05));

    return btn;
  }

  private startParticles(): void {
    if (this.animId !== null) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }

    const w = this.app.renderer.width;
    const h = this.app.renderer.height;

    // Floating particles
    for (let i = 0; i < 20; i++) {
      const g = new Graphics();
      const size = 2 + Math.random() * 4;
      g.circle(0, 0, size);
      g.fill({ color: DESIGN.COLORS.accent, alpha: 0.3 + Math.random() * 0.4 });
      g.x = Math.random() * w;
      g.y = Math.random() * h;
      this.addChild(g);
      this.particles.push({
        g,
        vx: (Math.random() - 0.5) * 0.5,
        vy: -0.3 - Math.random() * 0.5,
        alpha: 0.3 + Math.random() * 0.4,
      });
    }

    const animate = () => {
      if (!this.parent) return; // Scene destroyed
      this.animFrame++;
      for (const p of this.particles) {
        p.g.x += p.vx;
        p.g.y += p.vy;
        p.g.alpha = p.alpha + Math.sin(this.animFrame * 0.02 + p.g.x) * 0.2;
        if (p.g.y < -10) {
          p.g.y = h + 10;
          p.g.x = Math.random() * w;
        }
      }
      this.animId = requestAnimationFrame(animate);
    };
    this.animId = requestAnimationFrame(animate);
  }
}
