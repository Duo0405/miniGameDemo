import type { PlayerState } from '../types';

const STORAGE_KEY = 'guess_clicks_save';

class GameStore {
  private _player: PlayerState;

  constructor() {
    this._player = this.load();
  }

  get player(): PlayerState {
    return this._player;
  }

  addCoins(amount: number): void {
    this._player.totalCoins = Math.max(0, this._player.totalCoins + amount);
    this.save();
  }

  deductCoins(amount: number): void {
    this._player.totalCoins = Math.max(0, this._player.totalCoins - amount);
    this.save();
  }

  recordGame(won: boolean): void {
    this._player.gamesPlayed++;
    if (won) this._player.gamesWon++;
    this.save();
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this._player));
    } catch {
      // localStorage not available
    }
  }

  private load(): PlayerState {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) return JSON.parse(data) as PlayerState;
    } catch {
      // ignore
    }
    return { totalCoins: 1000, gamesPlayed: 0, gamesWon: 0 };
  }
}

export const gameStore = new GameStore();
