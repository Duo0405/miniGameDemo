import type { EventType } from '../types';
import {
  BASE_COIN,
  MULTIPLIER_TIERS,
} from '../constants';

export function getMultiplier(clickCount: number): number {
  for (const tier of MULTIPLIER_TIERS) {
    if (clickCount >= tier.min && clickCount <= tier.max) {
      return tier.multiplier;
    }
  }
  return 1;
}

export function calculateClickGain(
  clickCount: number,
  _activeEvents: EventType[],
): number {
  const multiplier = getMultiplier(clickCount);
  const gain = BASE_COIN * multiplier;
  // 雙倍寶藏不影響基礎點擊收益（依設計決策）
  return gain;
}

export function calculateChestReward(
  chestType: string,
  currentEarnings: number,
  activeEvents: EventType[],
): { reward: number; isMultiply: boolean; displayText: string } {
  const hasDouble = activeEvents.includes('double_treasure' as EventType);
  const doubleMultiplier = hasDouble ? 2 : 1;

  switch (chestType) {
    case 'normal':
      return {
        reward: 500 * doubleMultiplier,
        isMultiply: false,
        displayText: `+${500 * doubleMultiplier}`,
      };
    case 'golden':
      return {
        reward: 2000 * doubleMultiplier,
        isMultiply: false,
        displayText: `+${2000 * doubleMultiplier}`,
      };
    case 'diamond': {
      const mult = 10 * doubleMultiplier;
      return {
        reward: currentEarnings * mult - currentEarnings,
        isMultiply: true,
        displayText: `×${mult}`,
      };
    }
    case 'mystery': {
      const lucky = Math.random() < 0.5;
      if (lucky) {
        const bonus = 5000 * doubleMultiplier;
        return {
          reward: bonus,
          isMultiply: false,
          displayText: `+${bonus}`,
        };
      } else {
        const penalty = -Math.floor(currentEarnings * 0.5);
        return {
          reward: penalty,
          isMultiply: false,
          displayText: `${penalty}`,
        };
      }
    }
    default:
      return { reward: 0, isMultiply: false, displayText: '+0' };
  }
}

export function calculateNukeDeduction(totalCoins: number): number {
  return Math.max(100, Math.floor(totalCoins * 0.2));
}
