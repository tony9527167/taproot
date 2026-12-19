import { en } from './i18n/en';
import { zhCN } from './i18n/zh-CN';
import { zhTW } from './i18n/zh-TW';
import type { Messages } from './i18n/en';

export type { Messages } from './i18n/en';

const KEY_LANGUAGE_PREFERENCE = 'taproot.language';

export type Language = 'en' | 'zh-CN' | 'zh-TW';
export type LanguagePreference = 'system' | Language;

export function readLanguagePreference(): LanguagePreference {
  try {
    const saved = localStorage.getItem(KEY_LANGUAGE_PREFERENCE);
    return saved === 'en' || saved === 'zh-CN' || saved === 'zh-TW' ? saved : 'system';
  } catch {
    return 'system';
  }
}

export function saveLanguagePreference(language: LanguagePreference) {
  try {
    localStorage.setItem(KEY_LANGUAGE_PREFERENCE, language);
  } catch {
    // Keep the in-memory preference when storage is unavailable.
  }
}

export function resolveLanguage(preference: LanguagePreference): Language {
  if (preference !== 'system') {
    return preference;
  }

  for (const tag of navigator.languages) {
    const locale = new Intl.Locale(tag);

    if (locale.language === 'en') {
      return 'en';
    }

    if (locale.language === 'zh') {
      return locale.maximize().script === 'Hant' ? 'zh-TW' : 'zh-CN';
    }
  }

  return 'en'; // Default fallback
}

export const messages: Record<Language, Messages> = {
  en,
  'zh-CN': zhCN,
  'zh-TW': zhTW,
};
