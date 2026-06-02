import {
  BombType,
  EventType,
  ItemType,
} from '../types';
import type {
  RoundState,
  ChestInfo,
} from '../types';
import {
  BOMB_POSITION_MIN,
  BOMB_POSITION_MAX,
  CHEST_POSITION_MIN,
  CURSE_BOMB_FACTOR,
  DEFAULT_ITEMS_PER_ROUND,
} from '../constants';
import { rollBombType, rollChestType, rollSpecialEvents, randInt } from './EventResolver';
import { calculateClickGain, calculateChestReward, calculateNukeDeduction } from './CoinCalculator';
import { getMultiplier } from './CoinCalculator';
import { gameStore } from '../managers/GameStore';

export type RoundEvent =
  | { type: 'click'; earnings: number; totalEarnings: number; multiplier: number; clickCount: number }
  | { type: 'chest'; chestType: string; reward: number; displayText: string; totalEarnings: number; isMultiply: boolean }
  | { type: 'bomb'; bombType: string; nukeDeduction?: number }
  | { type: 'fake_bomb' }
  | { type: 'shield_used' }
  | { type: 'cashout'; earnings: number; clickCount: number }
  | { type: 'event_announce'; events: string[] };

export class RoundManager {
  private state!: RoundState;
  private eventCallback: ((event: RoundEvent) => void) | null = null;

  onEvent(cb: (event: RoundEvent) => void): void {
    this.eventCallback = cb;
  }

  private emit(event: RoundEvent): void {
    this.eventCallback?.(event);
  }

  get currentState(): RoundState {
    return { ...this.state };
  }

  initRound(): void {
    // 決定特殊事件
    const events = rollSpecialEvents();

    // 決定炸彈
    let bombPos = randInt(BOMB_POSITION_MIN, BOMB_POSITION_MAX);
    const bombType = rollBombType();

    // 幸運女神：無炸彈
    if (events.includes(EventType.LuckyGoddess)) {
      bombPos = BOMB_POSITION_MAX + 9999;
    }
    // 詛咒模式：炸彈提前
    if (events.includes(EventType.CurseMode)) {
      bombPos = Math.max(BOMB_POSITION_MIN, Math.floor(bombPos * CURSE_BOMB_FACTOR));
    }

    // 決定寶箱
    const chestCount = Math.random() < 0.5 ? 1 : 2;
    const chests: ChestInfo[] = [];
    const usedPositions = new Set([bombPos]);

    for (let i = 0; i < chestCount; i++) {
      const maxChestPos = Math.min(bombPos - 1, BOMB_POSITION_MAX);
      if (maxChestPos < CHEST_POSITION_MIN) break;

      let pos: number;
      let attempts = 0;
      do {
        pos = randInt(CHEST_POSITION_MIN, maxChestPos);
        attempts++;
      } while (usedPositions.has(pos) && attempts < 50);

      if (!usedPositions.has(pos)) {
        usedPositions.add(pos);
        chests.push({
          position: pos,
          type: rollChestType(),
          triggered: false,
        });
      }
    }

    this.state = {
      clickCount: 0,
      earnings: 0,
      bombPosition: bombPos,
      bombType,
      chestPositions: chests,
      activeEvents: events,
      items: [...DEFAULT_ITEMS_PER_ROUND],
      isActive: true,
      shieldUsed: false,
      fakeBombTriggered: false,
    };

    // 宣布特殊事件
    if (events.length > 0) {
      this.emit({ type: 'event_announce', events });
    }
  }

  click(): void {
    if (!this.state.isActive) return;

    this.state.clickCount++;
    const cc = this.state.clickCount;

    const gain = calculateClickGain(cc, this.state.activeEvents);
    this.state.earnings += gain;
    const multiplier = getMultiplier(cc);

    this.emit({
      type: 'click',
      earnings: gain,
      totalEarnings: this.state.earnings,
      multiplier,
      clickCount: cc,
    });

    // 檢查寶箱
    for (const chest of this.state.chestPositions) {
      if (chest.position === cc && !chest.triggered) {
        chest.triggered = true;
        const result = calculateChestReward(
          chest.type,
          this.state.earnings,
          this.state.activeEvents,
        );
        this.state.earnings = Math.max(0, this.state.earnings + result.reward);

        this.emit({
          type: 'chest',
          chestType: chest.type,
          reward: result.reward,
          displayText: result.displayText,
          totalEarnings: this.state.earnings,
          isMultiply: result.isMultiply,
        });
        return;
      }
    }

    // 檢查炸彈
    if (cc === this.state.bombPosition) {
      this.handleBomb();
    }
  }

  private handleBomb(): void {
    const bombType = this.state.bombType;

    // 假炸彈
    if (bombType === BombType.Fake) {
      this.state.fakeBombTriggered = true;
      this.emit({ type: 'fake_bomb' });
      this.state.bombPosition = randInt(
        this.state.clickCount + 3,
        this.state.clickCount + 50,
      );
      this.state.bombType = Math.random() < 0.5 ? BombType.Normal : BombType.Nuke;
      return;
    }

    // 保命卡
    if (this.state.items.includes(ItemType.Shield) && !this.state.shieldUsed) {
      this.state.shieldUsed = true;
      this.state.items = this.state.items.filter((i) => i !== ItemType.Shield);
      this.emit({ type: 'shield_used' });

      if (bombType === BombType.Nuke) {
        const deduction = calculateNukeDeduction(gameStore.player.totalCoins);
        gameStore.deductCoins(deduction);
      }
      return;
    }

    // 炸彈爆炸
    this.state.isActive = false;
    let nukeDeduction: number | undefined;

    if (bombType === BombType.Nuke) {
      nukeDeduction = calculateNukeDeduction(gameStore.player.totalCoins);
      gameStore.deductCoins(nukeDeduction);
    }

    this.state.earnings = 0;
    gameStore.recordGame(false);
    this.emit({ type: 'bomb', bombType, nukeDeduction });
  }

  cashOut(): void {
    if (!this.state.isActive) return;
    this.state.isActive = false;

    gameStore.addCoins(this.state.earnings);
    gameStore.recordGame(true);

    this.emit({
      type: 'cashout',
      earnings: this.state.earnings,
      clickCount: this.state.clickCount,
    });
  }

  useScanner(): string | null {
    if (!this.state.items.includes(ItemType.Scanner)) return null;
    this.state.items = this.state.items.filter((i) => i !== ItemType.Scanner);

    const distance = this.state.bombPosition - this.state.clickCount;
    const fuzz = 2;
    const min = Math.max(1, distance - fuzz);
    const max = distance + fuzz;
    return `${min}~${max}`;
  }

  useDetector(): string | null {
    if (!this.state.items.includes(ItemType.Detector)) return null;
    this.state.items = this.state.items.filter((i) => i !== ItemType.Detector);

    const untriggered = this.state.chestPositions.find((c) => !c.triggered);
    if (!untriggered) return null;

    const distance = untriggered.position - this.state.clickCount;
    if (distance <= 0) return null;

    const fuzz = 2;
    const min = Math.max(1, distance - fuzz);
    const max = distance + fuzz;
    return `${min}~${max}`;
  }

  isRoundActive(): boolean {
    return this.state?.isActive ?? false;
  }
}
