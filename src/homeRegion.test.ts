// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { currencyFlag, currencyForRegion, currencyRegionCodes, readHomeRegion, regionCurrencies, saveHomeRegion } from './homeRegion';
import { builtinCurrencies } from './models/currency';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

it('defaults to US and persists residential region independently of app language', () => {
  localStorage.clear();
  expect(readHomeRegion()).toBe('US');
  saveHomeRegion('HK');
  expect(readHomeRegion()).toBe('HK');
  expect(currencyForRegion(readHomeRegion())).toBe('HKD');
  saveHomeRegion('CN');
  expect(currencyForRegion(readHomeRegion())).toBe('CNY');
  expect(currencyForRegion('EU')).toBe('EUR');
  expect(Object.values(regionCurrencies).every((code) => builtinCurrencies.includes(code))).toBe(true);
});

it('maps every built-in currency to a regional flag', () => {
  expect(builtinCurrencies.every((code) => currencyRegionCodes[code])).toBe(true);
  expect(currencyFlag('USD')).toBe('🇺🇸');
  expect(currencyFlag('EUR')).toBe('🇪🇺');
  expect(currencyFlag('CNH')).toBe('🇭🇰');
});

it('handles invalid preferences and unavailable storage', () => {
  localStorage.setItem('taproot.homeRegion', 'invalid');
  expect(readHomeRegion()).toBe('US');
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('Unavailable');
  });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('Unavailable');
  });
  expect(readHomeRegion()).toBe('US');
  expect(() => saveHomeRegion('JP')).not.toThrow();
});
