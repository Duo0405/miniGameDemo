import type { Locale } from '../types';
import zhTW from '../locales/zh-TW';
import en from '../locales/en';

// Use a looser type for locale data to avoid literal string incompatibility
type LocaleData = Record<string, Record<string, string>>;

const locales: Record<Locale, LocaleData> = {
  'zh-TW': zhTW as unknown as LocaleData,
  en: en as unknown as LocaleData,
};

class I18nManager {
  private locale: Locale = 'zh-TW';
  private listeners: Array<() => void> = [];

  setLocale(locale: Locale): void {
    this.locale = locale;
    this.listeners.forEach((fn) => fn());
  }

  getLocale(): Locale {
    return this.locale;
  }

  t(key: string, params?: Record<string, string | number>): string {
    const keys = key.split('.');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let value: any = locales[this.locale];
    for (const k of keys) {
      value = value?.[k];
    }
    if (typeof value !== 'string') return key;

    if (params) {
      return value.replace(/\{(\w+)\}/g, (_: string, k: string) =>
        params[k] !== undefined ? String(params[k]) : `{${k}}`,
      );
    }
    return value;
  }

  onChange(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }
}

export const i18n = new I18nManager();
