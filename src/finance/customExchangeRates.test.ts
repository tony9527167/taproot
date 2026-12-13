// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readCustomRates, saveCustomRates, validExchangeRate } from './customExchangeRates';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('round trips decimal strings without losing precision', () => {
  const rates = { EUR: '85.12345678901234567890' };

  saveCustomRates(rates);

  expect(readCustomRates()).toEqual(rates);
});

it('removes overrides while preserving other rates', () => {
  saveCustomRates({ EUR: '85', JPY: '15000' });
  saveCustomRates({ JPY: '15000' });

  expect(readCustomRates()).toEqual({ JPY: '15000' });
});

it('rejects invalid rates and fixed base changes before writing', () => {
  saveCustomRates({ EUR: '85' });

  for (const value of ['0', '0.00', '-1', '1e3', '.5', '1,000', 'NaN', '1'.repeat(101)]) {
    expect(validExchangeRate(value)).toBe(false);
    expect(() => saveCustomRates({ EUR: value })).toThrow();
  }
  expect(() => saveCustomRates({ USD: '101' })).toThrow();
  expect(readCustomRates()).toEqual({ EUR: '85' });
});

it('reports storage failure without replacing saved values', () => {
  saveCustomRates({ EUR: '85' });
  const stored = localStorage;
  vi.stubGlobal('localStorage', {
    getItem: stored.getItem.bind(stored),
    setItem: () => {
      throw new Error('Storage full');
    },
  });

  expect(() => saveCustomRates({ EUR: '90' })).toThrow('Storage full');
  expect(readCustomRates()).toEqual({ EUR: '85' });
});

it('safely handles unreadable and malformed persisted rates', () => {
  vi.stubGlobal('localStorage', { getItem: () => '{' });

  expect(readCustomRates()).toEqual({});
});
