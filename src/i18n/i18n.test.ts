// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';

import { messages, readLanguagePreference, resolveLanguage, saveLanguagePreference } from './i18n';

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

it('persists an explicit Traditional Chinese preference', () => {
  saveLanguagePreference('zh-TW');

  expect(readLanguagePreference()).toBe('zh-TW');
  expect(resolveLanguage('zh-TW')).toBe('zh-TW');
});

it.each(['zh-TW', 'zh-HK', 'zh-MO', 'zh-Hant', 'zh-Hant-CN'])('recognizes Traditional Chinese system locale %s', (tag) => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue([tag, 'en']);

  expect(resolveLanguage('system')).toBe('zh-TW');
});

it.each(['zh', 'zh-CN', 'zh-SG', 'zh-Hans', 'zh-Hans-TW'])('preserves Simplified Chinese system locale %s', (tag) => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue([tag, 'en']);

  expect(resolveLanguage('system')).toBe('zh-CN');
});

it('respects browser language order and skips unsupported languages', () => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['fr', 'zh-TW', 'en']);

  expect(resolveLanguage('system')).toBe('zh-TW');

  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en', 'zh-TW']);

  expect(resolveLanguage('system')).toBe('en');
});

it('falls back to English for unsupported system languages', () => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['fr']);

  expect(resolveLanguage('system')).toBe('en');
});

it('provides every translation and preserves interpolation placeholders', () => {
  for (const language of ['zh-CN', 'zh-TW'] as const) {
    expect(Object.keys(messages[language]).sort()).toEqual(Object.keys(messages.en).sort());

    for (const key of Object.keys(messages.en) as (keyof typeof messages.en)[]) {
      expect(messages[language][key].trim(), `${language}.${key}`).not.toBe('');
      expect(messages[language][key].match(/\{\w+\}/g) ?? [], `${language}.${key}`).toEqual(messages.en[key].match(/\{\w+\}/g) ?? []);
    }
  }

  expect(messages['zh-TW'].settings).toBe('設定');
  expect(messages['zh-TW'].onlineMetadata).toBe('線上中繼資料');
});
