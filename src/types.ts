// ===== 常數型別（避免 enum 以相容 erasableSyntaxOnly） =====

export const BombType = {
  Normal: 'normal',
  Nuke: 'nuke',
  Fake: 'fake',
} as const;
export type BombType = (typeof BombType)[keyof typeof BombType];

export const ChestType = {
  Normal: 'normal',
  Golden: 'golden',
  Diamond: 'diamond',
  Mystery: 'mystery',
} as const;
export type ChestType = (typeof ChestType)[keyof typeof ChestType];

export const ItemType = {
  Scanner: 'scanner',
  Detector: 'detector',
  Shield: 'shield',
  TimeRewind: 'timerewind',
} as const;
export type ItemType = (typeof ItemType)[keyof typeof ItemType];

export const EventType = {
  LuckyGoddess: 'lucky_goddess',
  CurseMode: 'curse_mode',
  DoubleTreasure: 'double_treasure',
} as const;
export type EventType = (typeof EventType)[keyof typeof EventType];

export type Locale = 'zh-TW' | 'en';

// ===== 狀態型別 =====

export interface RoundState {
  clickCount: number;
  earnings: number;
  bombPosition: number;
  bombType: BombType;
  chestPositions: ChestInfo[];
  activeEvents: EventType[];
  items: ItemType[];
  isActive: boolean;
  shieldUsed: boolean;
  fakeBombTriggered: boolean;
}

export interface ChestInfo {
  position: number;
  type: ChestType;
  triggered: boolean;
}

export interface PlayerState {
  totalCoins: number;
  gamesPlayed: number;
  gamesWon: number;
}

// ===== 場景型別 =====

export type SceneType = 'menu' | 'game' | 'result';

export interface ResultData {
  win: boolean;
  earnings: number;
  clickCount: number;
}
