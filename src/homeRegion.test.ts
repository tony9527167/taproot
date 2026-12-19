// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { currencyFlagCode, currencyForRegion, currencyRegionCodes, readHomeRegion, regionCurrencies, saveHomeRegion } from './homeRegion';
import { builtinCurrencies } from './models/currency';
import regions from '../scripts/data/regions.json';
import { resolveRegionCurrency } from './homeRegion';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

it('supports multiple currencies in Hong Kong while retaining its default', () => {
  const hongKong = regions.find((region) => region.code === 'HK');

  expect(hongKong?.currencies).toEqual(['HKD', 'CNH']);
  expect(currencyForRegion('HK')).toBe('HKD');
  expect(currencyFlagCode('HKD')).toBe('HK');
  expect(currencyFlagCode('CNH')).toBe('HK');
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

it('maps every built-in currency to a regional flag code', () => {
  expect(builtinCurrencies.every((code) => currencyRegionCodes[code])).toBe(true);
  expect(currencyFlagCode('USD')).toBe('US');
  expect(currencyFlagCode('EUR')).toBe('EU');
  expect(currencyFlagCode('CNH')).toBe('HK');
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

it('uses the default alone or validates it against an explicit currency list', () => {
  expect(resolveRegionCurrency({ code: 'US', defaultCurrency: 'USD' })).toBe('USD');
  expect(resolveRegionCurrency({ code: 'HK', currencies: ['HKD', 'CNH'], defaultCurrency: 'HKD' })).toBe('HKD');

  for (const region of [
    { code: 'HK', defaultCurrency: '', currencies: ['HKD', 'CNH'] },
    { code: 'HK', currencies: ['HKD', 'CNH'], defaultCurrency: 'USD' },
    { code: 'US', defaultCurrency: 'USD', currencies: [] },
    { code: 'US', currencies: ['USD'], defaultCurrency: 'EUR' },
  ]) {
    expect(() => resolveRegionCurrency(region)).toThrow('Invalid region currencies');
  }
});
