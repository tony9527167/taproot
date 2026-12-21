// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { consumeSettingsResetNotice, markSettingsReset, resetAllSettings } from './resetSettings';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('resetAllSettings', () => {
  it('clears everything in local storage', () => {
    localStorage.setItem('taproot.primaryCurrency', 'EUR');
    localStorage.setItem('taproot.onlineMetadata.v1', '{}');
    localStorage.setItem('other', 'value');

    resetAllSettings();

    expect(localStorage.length).toBe(0);
    expect(localStorage.getItem('taproot.primaryCurrency')).toBeNull();
    expect(localStorage.getItem('other')).toBeNull();
  });

  it('leaves session storage untouched', () => {
    sessionStorage.setItem('taproot.keep', '1');

    resetAllSettings();

    expect(sessionStorage.getItem('taproot.keep')).toBe('1');
  });

  it('surfaces the failure reason when storage cannot be cleared', () => {
    const blockedStorage = {
      clear: () => {
        throw new Error('Storage blocked');
      },
    } as unknown as Storage;

    expect(() => resetAllSettings(blockedStorage)).toThrow('Storage blocked');
  });
});

describe('settings reset notice', () => {
  it('is consumed once', () => {
    expect(consumeSettingsResetNotice()).toBe(false);

    markSettingsReset();

    expect(consumeSettingsResetNotice()).toBe(true);
    expect(consumeSettingsResetNotice()).toBe(false);
  });
});
