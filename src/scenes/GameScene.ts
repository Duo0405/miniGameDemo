import { Application, Container, Graphics, Text, TextStyle, Sprite, Assets } from 'pixi.js';
import { BaseScene, sceneManager } from '../managers/SceneManager';
import { i18n } from '../managers/I18nManager';
import { gameStore } from '../managers/GameStore';
import { audioManager } from '../managers/AudioManager';
import { DESIGN, ASSETS } from '../constants';
import { BombType, ItemType } from '../types';
import type { RoundEvent } from '../logic/RoundManager';
import { RoundManager } from '../logic/RoundManager';
import { ClickButton } from '../ui/ClickButton';
import { CoinCounter } from '../ui/CoinCounter';
import { ItemBar } from '../ui/ItemBar';
import { DialogBox } from '../ui/DialogBox';
import type { LayoutMode } from '../managers/ResponsiveManager';

export class GameScene extends BaseScene {
  private roundManager!: RoundManager;
  private clickButton!: ClickButton;
  private coinCounter!: CoinCounter;
  private clickCountText!: Text;
  private multiplierText!: Text;
  private savingsText!: Text;
  private itemBar!: ItemBar;
  private dialog!: DialogBox;
  private eventBanner!: Container;
  private eventBannerText!: Text;
  private bgGraphics!: Graphics;
  private shakeContainer!: Container;
  private particles: Array<{
    g: Graphics;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
  }> = [];

  constructor(app: Application) {
    super(app);
  }

  onEnter(): void {
    this.roundManager = new RoundManager();
    // initRound FIRST so state exists when buildUI reads currentState.items
    this.roundManager.initRound();
    // Now register events and build UI
    this.roundManager.onEvent((e) => this.handleRoundEvent(e));
    this.buildUI();
    // Announce active events if any
    const events = this.roundManager.currentState.activeEvents;
    if (events.length > 0) {
      this.showEventBanner(events);
    }
    this.startGameLoop();
  }

  onExit(): void {
    this.particles = [];
  }

  onResize(_w: number, _h: number, _mode: LayoutMode): void {
    this.removeChildren();
    this.particles = [];
    this.buildUI();
  }

  private buildUI(): void {
    const w = this.app.renderer.width;
    const h = this.app.renderer.height;
    const isLandscape = w > h;
    let scale = Math.min(w / 390, h / 844, 1.5);
    if (isLandscape) {
      scale *= 1.5;
    }

    // Shake container wraps everything
    this.shakeContainer = new Container();
    this.addChild(this.shakeContainer);

    // Background - use sprite if loaded
    const bgTex = Assets.get(ASSETS.bg.game);
    if (bgTex) {
      const bgSprite = new Sprite(bgTex);
      bgSprite.width = w;
      bgSprite.height = h;
      this.shakeContainer.addChild(bgSprite);
      // Darken for readability
      const overlay = new Graphics();
      overlay.rect(0, 0, w, h);
      overlay.fill({ color: 0x000000, alpha: 0.3 });
      this.shakeContainer.addChild(overlay);
    } else {
      this.bgGraphics = new Graphics();
      this.bgGraphics.rect(0, 0, w, h);
      this.bgGraphics.fill({ color: DESIGN.COLORS.darker });
      this.shakeContainer.addChild(this.bgGraphics);
    }

    // Subtle grid pattern
    const grid = new Graphics();
    for (let x = 0; x < w; x += 40) {
      grid.moveTo(x, 0);
      grid.lineTo(x, h);
    }
    for (let y = 0; y < h; y += 40) {
      grid.moveTo(0, y);
      grid.lineTo(w, y);
    }
    grid.stroke({ color: 0xffffff, alpha: 0.03, width: 1 });
    this.shakeContainer.addChild(grid);

    // Top info bar
    const topBar = new Container();
    topBar.y = 30 * scale;
    this.shakeContainer.addChild(topBar);

    // Multiplier
    this.multiplierText = new Text({
      text: '×1',
      style: new TextStyle({
        fontFamily: '"Inter", sans-serif',
        fontSize: 22 * scale,
        fontWeight: '900',
        fill: DESIGN.COLORS.accent,
      }),
    });
    this.multiplierText.anchor.set(0.5);
    this.multiplierText.x = 50 * scale;
    topBar.addChild(this.multiplierText);

    // Coin counter
    this.coinCounter = new CoinCounter();
    this.coinCounter.x = w / 2;
    this.coinCounter.scale.set(scale);
    topBar.addChild(this.coinCounter);

    // Click count
    this.clickCountText = new Text({
      text: `${i18n.t('ui.clicks')}: 0`,
      style: new TextStyle({
        fontFamily: '"Inter", sans-serif',
        fontSize: 16 * scale,
        fill: DESIGN.COLORS.textDim,
      }),
    });
    this.clickCountText.anchor.set(0.5);
    this.clickCountText.x = w - 70 * scale;
    topBar.addChild(this.clickCountText);

    // Savings
    this.savingsText = new Text({
      text: `${i18n.t('ui.savings')}: ${gameStore.player.totalCoins}`,
      style: new TextStyle({
        fontFamily: '"Inter", sans-serif',
        fontSize: 14 * scale,
        fill: DESIGN.COLORS.textDim,
      }),
    });
    this.savingsText.anchor.set(0.5);
    this.savingsText.x = w / 2;
    this.savingsText.y = 65 * scale;
    this.shakeContainer.addChild(this.savingsText);

    // Event banner
    this.eventBanner = new Container();
    this.eventBanner.x = w / 2;
    this.eventBanner.y = isLandscape ? 60 * scale : 100 * scale;
    this.eventBanner.visible = false;
    this.shakeContainer.addChild(this.eventBanner);

    const bannerBg = new Graphics();
    bannerBg.roundRect(-150 * scale, -18 * scale, 300 * scale, 36 * scale, 18 * scale);
    bannerBg.fill({ color: DESIGN.COLORS.accent, alpha: 0.2 });
    bannerBg.stroke({ color: DESIGN.COLORS.accent, alpha: 0.5, width: 1 });
    this.eventBanner.addChild(bannerBg);

    this.eventBannerText = new Text({
      text: '',
      style: new TextStyle({
        fontFamily: '"Noto Sans TC", "Inter", sans-serif',
        fontSize: 14 * scale,
        fill: DESIGN.COLORS.accent,
        fontWeight: '600',
      }),
    });
    this.eventBannerText.anchor.set(0.5);
    this.eventBanner.addChild(this.eventBannerText);

    // Click button
    this.clickButton = new ClickButton(70 * scale, i18n.t('ui.btn_click'));
    this.clickButton.x = isLandscape ? w * 0.35 : w / 2;
    this.clickButton.y = isLandscape ? h * 0.5 : h * 0.42;
    this.clickButton.on('pointerdown', () => this.onClickAction());
    this.shakeContainer.addChild(this.clickButton);

    // Cash out button
    const cashOutBtn = this.createCashOutButton(scale);
    cashOutBtn.x = isLandscape ? w * 0.65 : w / 2;
    cashOutBtn.y = isLandscape ? h * 0.5 : this.clickButton.y + 145 * scale;
    cashOutBtn.on('pointerdown', () => this.onCashOut());
    this.shakeContainer.addChild(cashOutBtn);

    // Item bar
    this.itemBar = new ItemBar();
    this.itemBar.x = w / 2;
    this.itemBar.y = isLandscape ? h - 40 * scale : h - 60 * scale;
    this.itemBar.scale.set(scale);
    const state = this.roundManager.currentState;
    const items = state?.items;
    if (items && items.length > 0) {
      this.itemBar.setItems(items, (type) => this.useItem(type));
    }
    this.shakeContainer.addChild(this.itemBar);

    // Dialog box (on top)
    this.dialog = new DialogBox();
    this.dialog.x = w / 2;
    this.dialog.y = h / 2;
    this.dialog.scale.set(scale);
    this.addChild(this.dialog);

    // Initial values
    this.coinCounter.setValue(0, false);
  }

  private createCashOutButton(scale: number): Container {
    const btn = new Container();
    btn.eventMode = 'static';
    btn.cursor = 'pointer';

    const btnW = 180 * scale;
    const btnH = 48 * scale;

    let tex = null;
    try {
      tex = Assets.get(ASSETS.ui.btnLeave);
    } catch {
      console.warn(`btnLeave asset not loaded`);
    }

    if (tex) {
      const sprite = new Sprite(tex);
      sprite.anchor.set(0.5);
      // btn_leave.png 本身是方形按鈕，使用 RWD 比例，不顯示疊加文字
      sprite.width = 110 * scale;
      sprite.height = 110 * scale;
      btn.addChild(sprite);
    } else {
      const shadow = new Graphics();
      shadow.roundRect(-btnW / 2, -btnH / 2 + 3, btnW, btnH, 14);
      shadow.fill({ color: 0x000000, alpha: 0.3 });
      btn.addChild(shadow);

      const bg = new Graphics();
      bg.roundRect(-btnW / 2, -btnH / 2, btnW, btnH, 14);
      bg.fill({ color: DESIGN.COLORS.success });
      bg.stroke({ color: 0xffffff, alpha: 0.2, width: 1.5 });
      btn.addChild(bg);

      const text = new Text({
        text: `💰 ${i18n.t('ui.btn_leave')}`,
        style: new TextStyle({
          fontFamily: '"Noto Sans TC", "Inter", sans-serif',
          fontSize: 18 * scale,
          fontWeight: '700',
          fill: 0xffffff,
        }),
      });
      text.anchor.set(0.5);
      btn.addChild(text);
    }

    btn.on('pointerover', () => btn.scale.set(1.05));
    btn.on('pointerout', () => btn.scale.set(1));

    return btn;
  }

  private onClickAction(): void {
    if (!this.roundManager.isRoundActive()) return;
    audioManager.playClick();
    this.clickButton.bounce();
    this.roundManager.click();
  }

  private onCashOut(): void {
    if (!this.roundManager.isRoundActive()) return;
    this.roundManager.cashOut();
  }

  private useItem(type: string): void {
    switch (type) {
      case ItemType.Scanner: {
        const hint = this.roundManager.useScanner();
        if (hint) {
          this.itemBar.markUsed(ItemType.Scanner);
          this.dialog.show(
            `📡 ${i18n.t('items.scanner')}`,
            i18n.t('items.scanner_hint', { range: hint }),
            [{ label: 'OK', onClick: () => {} }],
          );
        }
        break;
      }
      case ItemType.Detector: {
        const hint = this.roundManager.useDetector();
        if (hint) {
          this.itemBar.markUsed(ItemType.Detector);
          this.dialog.show(
            `🔍 ${i18n.t('items.detector')}`,
            i18n.t('items.detector_hint', { range: hint }),
            [{ label: 'OK', onClick: () => {} }],
          );
        }
        break;
      }
    }
  }

  private handleRoundEvent(event: RoundEvent): void {
    switch (event.type) {
      case 'click':
        this.coinCounter.setValue(event.totalEarnings);
        this.clickCountText.text = `${i18n.t('ui.clicks')}: ${event.clickCount}`;
        this.multiplierText.text = `×${event.multiplier}`;
        this.savingsText.text = `${i18n.t('ui.savings')}: ${gameStore.player.totalCoins}`;
        audioManager.playCoin();
        this.spawnCoinParticle();
        break;

      case 'chest':
        audioManager.playChestOpen();
        this.showChestDialog(event);
        break;

      case 'bomb':
        if (event.bombType === BombType.Nuke) {
          audioManager.playNuke();
        } else {
          audioManager.playExplosion();
        }
        this.screenShake();
        this.flashScreen(0xff0000);
        setTimeout(() => {
          const bombImagePath = event.bombType === BombType.Nuke
            ? ASSETS.bombs.nuke
            : event.bombType === BombType.Fake
              ? ASSETS.bombs.fake
              : ASSETS.bombs.normal;
          sceneManager.goTo('result', {
            win: false,
            earnings: 0,
            clickCount: this.roundManager.currentState.clickCount,
            nukeDeduction: event.nukeDeduction,
            bombType: event.bombType,
            bombImagePath,
          });
        }, 800);
        break;

      case 'fake_bomb':
        audioManager.playFakeBomb();
        this.screenShake(5, 200);
        this.dialog.show(
          '💣❌',
          i18n.t('bomb.fake_msg'),
          [
            {
              label: i18n.t('ui.btn_continue'),
              color: DESIGN.COLORS.secondary,
              onClick: () => {},
            },
          ],
          ASSETS.bombs.fake,
        );
        break;

      case 'shield_used':
        this.itemBar.markUsed(ItemType.Shield);
        this.dialog.show(
          '🛡️',
          i18n.t('items.shield_used'),
          [
            {
              label: i18n.t('ui.btn_continue'),
              color: DESIGN.COLORS.secondary,
              onClick: () => {},
            },
          ],
        );
        break;

      case 'cashout':
        audioManager.playWin();
        setTimeout(() => {
          sceneManager.goTo('result', {
            win: true,
            earnings: event.earnings,
            clickCount: event.clickCount,
          });
        }, 300);
        break;

      case 'event_announce':
        this.showEventBanner(event.events);
        break;
    }
  }

  private showChestDialog(event: Extract<RoundEvent, { type: 'chest' }>): void {
    const chestName = i18n.t(`chest.${event.chestType}`);
    const title = i18n.t('chest.found', { name: chestName });
    let body: string;

    if (event.isMultiply) {
      body = i18n.t('chest.multiply', { rate: event.displayText.replace('×', '') });
    } else if (event.reward < 0) {
      body = i18n.t('chest.mystery_fail');
    } else {
      body = i18n.t('chest.reward', { amount: event.reward });
    }

    this.coinCounter.setValue(event.totalEarnings);

    // Determine chest image path
    const chestImageMap: Record<string, string> = {
      normal: ASSETS.chests.normal,
      golden: ASSETS.chests.golden,
      diamond: ASSETS.chests.diamond,
      mystery: ASSETS.chests.mystery,
    };
    const chestImagePath = chestImageMap[event.chestType];

    this.dialog.show(title, body, [
      {
        label: i18n.t('ui.btn_continue'),
        color: DESIGN.COLORS.secondary,
        onClick: () => {},
      },
      {
        label: i18n.t('ui.btn_leave'),
        color: DESIGN.COLORS.success,
        onClick: () => this.onCashOut(),
      },
    ], chestImagePath);
  }

  private showEventBanner(events: string[]): void {
    this.eventBanner.visible = true;
    const texts = events.map((e) => i18n.t(`events.${e}`));
    this.eventBannerText.text = texts.join(' ');

    // Fade out after 3 seconds
    setTimeout(() => {
      if (this.eventBanner) {
        let frame = 0;
        const fadeOut = () => {
          frame++;
          this.eventBanner.alpha = 1 - frame / 30;
          if (frame < 30) requestAnimationFrame(fadeOut);
        };
        requestAnimationFrame(fadeOut);
      }
    }, 3000);
  }

  private screenShake(intensity = 10, duration = 400): void {
    const start = performance.now();
    const shake = () => {
      const elapsed = performance.now() - start;
      if (elapsed >= duration) {
        this.shakeContainer.x = 0;
        this.shakeContainer.y = 0;
        return;
      }
      const decay = 1 - elapsed / duration;
      this.shakeContainer.x = (Math.random() - 0.5) * intensity * decay;
      this.shakeContainer.y = (Math.random() - 0.5) * intensity * decay;
      requestAnimationFrame(shake);
    };
    requestAnimationFrame(shake);
  }

  private flashScreen(color: number): void {
    const w = this.app.renderer.width;
    const h = this.app.renderer.height;
    const flash = new Graphics();
    flash.rect(0, 0, w, h);
    flash.fill({ color, alpha: 0.4 });
    this.shakeContainer.addChild(flash);

    let frame = 0;
    const fadeOut = () => {
      frame++;
      flash.alpha = 0.4 * (1 - frame / 15);
      if (frame < 15) {
        requestAnimationFrame(fadeOut);
      } else {
        this.shakeContainer.removeChild(flash);
        flash.destroy();
      }
    };
    requestAnimationFrame(fadeOut);
  }

  private spawnCoinParticle(): void {
    const g = new Graphics();
    g.circle(0, 0, 3);
    g.fill({ color: DESIGN.COLORS.accent, alpha: 0.8 });
    g.x = this.clickButton.x + (Math.random() - 0.5) * 40;
    g.y = this.clickButton.y - 20;
    this.shakeContainer.addChild(g);

    this.particles.push({
      g,
      vx: (Math.random() - 0.5) * 3,
      vy: -2 - Math.random() * 3,
      life: 0,
      maxLife: 30,
    });
  }

  private startGameLoop(): void {
    const loop = () => {
      if (!this.parent) return;

      // Update click button pulse
      this.clickButton.updatePulse(0.016);

      // Update particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life++;
        p.g.x += p.vx;
        p.g.y += p.vy;
        p.vy += 0.1; // gravity
        p.g.alpha = 0.8 * (1 - p.life / p.maxLife);

        if (p.life >= p.maxLife) {
          this.shakeContainer.removeChild(p.g);
          p.g.destroy();
          this.particles.splice(i, 1);
        }
      }

      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
