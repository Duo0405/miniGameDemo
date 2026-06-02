import { Container, Graphics, Text, TextStyle, Sprite, Assets } from 'pixi.js';
import { DESIGN, ASSETS } from '../constants';
import { ItemType } from '../types';
import { i18n } from '../managers/I18nManager';

interface ItemSlot {
  type: ItemType;
  container: Container;
  bg: Graphics;
  used: boolean;
}

export class ItemBar extends Container {
  private slots: ItemSlot[] = [];
  private onUse: ((type: ItemType) => void) | null = null;

  constructor() {
    super();
  }

  setItems(items: ItemType[], onUse: (type: ItemType) => void): void {
    this.onUse = onUse;
    this.removeChildren();
    this.slots = [];

    const slotSize = 56;
    const gap = 12;
    const totalWidth = items.length * slotSize + (items.length - 1) * gap;
    const startX = -totalWidth / 2 + slotSize / 2;

    items.forEach((type, i) => {
      const slot = new Container();
      slot.x = startX + i * (slotSize + gap);
      slot.eventMode = 'static';
      slot.cursor = 'pointer';

      const bg = new Graphics();
      bg.roundRect(-slotSize / 2, -slotSize / 2, slotSize, slotSize, 10);
      bg.fill({ color: DESIGN.COLORS.panel, alpha: 0.8 });
      bg.stroke({ color: DESIGN.COLORS.secondary, alpha: 0.5, width: 1.5 });
      slot.addChild(bg);

      // Try to use sprite, fallback to emoji
      const texPath = this.getItemAssetPath(type);
      const tex = texPath ? Assets.get(texPath) : null;

      if (tex) {
        const sprite = new Sprite(tex);
        sprite.anchor.set(0.5);
        sprite.width = 36;
        sprite.height = 36;
        slot.addChild(sprite);
      } else {
        const emoji = this.getItemEmoji(type);
        const icon = new Text({
          text: emoji,
          style: new TextStyle({ fontSize: 24 }),
        });
        icon.anchor.set(0.5);
        slot.addChild(icon);
      }

      const label = new Text({
        text: this.getItemShortName(type),
        style: new TextStyle({
          fontFamily: '"Noto Sans TC", "Inter", sans-serif',
          fontSize: 9,
          fill: DESIGN.COLORS.textDim,
        }),
      });
      label.anchor.set(0.5);
      label.y = slotSize / 2 + 8;
      slot.addChild(label);

      slot.on('pointerdown', () => {
        if (!this.slots[i].used) {
          this.onUse?.(type);
        }
      });

      this.addChild(slot);
      this.slots.push({ type, container: slot, bg, used: false });
    });
  }

  markUsed(type: ItemType): void {
    const slot = this.slots.find((s) => s.type === type && !s.used);
    if (slot) {
      slot.used = true;
      slot.container.alpha = 0.3;
    }
  }

  private getItemAssetPath(type: ItemType): string | null {
    switch (type) {
      case ItemType.Scanner: return ASSETS.items.scanner;
      case ItemType.Detector: return ASSETS.items.detector;
      case ItemType.Shield: return ASSETS.items.shield;
      case ItemType.TimeRewind: return ASSETS.items.timerewind;
      default: return null;
    }
  }

  private getItemEmoji(type: ItemType): string {
    switch (type) {
      case ItemType.Scanner: return '📡';
      case ItemType.Detector: return '🔍';
      case ItemType.Shield: return '🛡️';
      case ItemType.TimeRewind: return '⏪';
      default: return '❓';
    }
  }

  private getItemShortName(type: ItemType): string {
    const key = `items.${type}`;
    return i18n.t(key);
  }
}
