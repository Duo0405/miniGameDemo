import { EventType, BombType, ChestType } from '../types';
import {
  BOMB_TYPE_WEIGHTS,
  CHEST_TYPE_WEIGHTS,
  EVENT_TRIGGER_CHANCE,
} from '../constants';

function weightedRandom<T>(items: { type: T; weight: number }[]): T {
  const total = items.reduce((sum, i) => sum + i.weight, 0);
  let roll = Math.random() * total;
  for (const item of items) {
    roll -= item.weight;
    if (roll <= 0) return item.type;
  }
  return items[items.length - 1].type;
}

export function rollBombType(): BombType {
  return weightedRandom(BOMB_TYPE_WEIGHTS);
}

export function rollChestType(): ChestType {
  return weightedRandom(CHEST_TYPE_WEIGHTS);
}

export function rollSpecialEvents(): EventType[] {
  if (Math.random() > EVENT_TRIGGER_CHANCE) return [];
  // 三者互斥等權重
  const events = [
    EventType.LuckyGoddess,
    EventType.CurseMode,
    EventType.DoubleTreasure,
  ];
  return [events[Math.floor(Math.random() * events.length)]];
}

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
