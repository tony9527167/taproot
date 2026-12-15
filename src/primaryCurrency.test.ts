// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { isPrimaryCurrency, primaryCurrencyCodes, readPrimaryCurrency, savePrimaryCurrency } from './primaryCurrency';
import { builtinCurrencies } from './models/currency';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

it('defaults to USD and persists the primary currency', () => {
  localStorage.clear();
  expect(readPrimaryCurrency()).toBe('USD');
  savePrimaryCurrency('JPY');
  expect(readPrimaryCurrency()).toBe('JPY');
  expect(primaryCurrencyCodes).toEqual(builtinCurrencies);
});

it('rejects unknown currencies and handles unavailable storage', () => {
  localStorage.setItem('taproot.primaryCurrency', 'custom:missing');
  expect(readPrimaryCurrency()).toBe('USD');
  expect(isPrimaryCurrency('custom:missing')).toBe(false);
  expect(isPrimaryCurrency('CNY')).toBe(true);

  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('Unavailable');
  });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('Unavailable');
  });
  expect(readPrimaryCurrency()).toBe('USD');
  expect(() => savePrimaryCurrency('EUR')).not.toThrow();
});
