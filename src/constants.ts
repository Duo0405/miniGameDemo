import { BombType, ChestType } from './types';

// ===== 遊戲數值常數 =====

export const BASE_COIN = 10;

/** 倍率區間 */
export const MULTIPLIER_TIERS = [
  { min: 1, max: 30, multiplier: 1 },
  { min: 31, max: 60, multiplier: 2 },
  { min: 61, max: 90, multiplier: 3 },
  { min: 91, max: Infinity, multiplier: 5 },
] as const;

/** 炸彈位置範圍 */
export const BOMB_POSITION_MIN = 5;
export const BOMB_POSITION_MAX = 150;

/** 寶箱最早出現位置 */
export const CHEST_POSITION_MIN = 3;

/** 核彈扣除存款比例 */
export const NUKE_DEDUCTION_RATE = 0.2;
export const NUKE_DEDUCTION_MIN = 100;

/** 鑽石寶箱倍率 */
export const DIAMOND_CHEST_MULTIPLIER = 10;

/** 神秘寶箱 */
export const MYSTERY_CHEST_BONUS = 5000;
export const MYSTERY_CHEST_PENALTY_RATE = 0.5;

// ===== 機率表 =====

export const BOMB_TYPE_WEIGHTS: { type: BombType; weight: number }[] = [
  { type: BombType.Normal, weight: 70 },
  { type: BombType.Nuke, weight: 15 },
  { type: BombType.Fake, weight: 15 },
];

export const CHEST_TYPE_WEIGHTS: { type: ChestType; weight: number }[] = [
  { type: ChestType.Normal, weight: 50 },
  { type: ChestType.Golden, weight: 30 },
  { type: ChestType.Diamond, weight: 10 },
  { type: ChestType.Mystery, weight: 10 },
];

export const CHEST_REWARDS: Record<string, number> = {
  [ChestType.Normal]: 500,
  [ChestType.Golden]: 2000,
};

/** 特殊事件觸發機率 */
export const EVENT_TRIGGER_CHANCE = 0.1;

/** 詛咒模式炸彈提前幅度（乘以原本位置） */
export const CURSE_BOMB_FACTOR = 0.5;

/** 掃描器模糊值 */
export const SCANNER_FUZZ = 2;

/** 時光倒流回退步數 */
export const TIME_REWIND_STEPS = 5;

// ===== 道具每局預設 =====
export const DEFAULT_ITEMS_PER_ROUND = [
  // v1.0: 每局預設各一個
  // ItemType.Scanner,
  // ItemType.Detector,
  // ItemType.Shield,
  // ItemType.TimeRewind,
];

// ===== 資源路徑 =====

export const ASSETS = {
  ui: {
    btnClick: 'assets/ui/btn_click.png',
    btnLeave: 'assets/ui/btn_leave.png',
    coinIcon: 'assets/ui/coin_icon.png',
    panelBg: 'assets/ui/panel_bg.png',
    winIcon: 'assets/ui/win_icon.png',
  },
  chests: {
    normal: 'assets/chests/chest_normal.png',
    golden: 'assets/chests/chest_golden.png',
    diamond: 'assets/chests/chest_diamond.png',
    mystery: 'assets/chests/chest_mystery.png',
  },
  bombs: {
    normal: 'assets/bombs/bomb_normal.png',
    nuke: 'assets/bombs/bomb_nuke.png',
    fake: 'assets/bombs/bomb_fake.png',
  },
  items: {
    scanner: 'assets/items/item_scanner.png',
    detector: 'assets/items/item_detector.png',
    shield: 'assets/items/item_shield.png',
    timerewind: 'assets/items/item_timerewind.png',
  },
  bg: {
    main: 'assets/bg/bg_main.png',
    game: 'assets/bg/bg_game.png',
  },
} as const;

// ===== 設計常數 =====

export const DESIGN = {
  BASE_W: 390,
  BASE_H: 844,
  COLORS: {
    primary: 0xff6b35,
    secondary: 0x00d4aa,
    accent: 0xffd700,
    danger: 0xff4757,
    dark: 0x1a1a2e,
    darker: 0x16213e,
    panel: 0x0f3460,
    text: 0xffffff,
    textDim: 0xaaaacc,
    success: 0x2ed573,
  },
} as const;
