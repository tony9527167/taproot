// @vitest-environment happy-dom
import { afterEach, expect, it } from 'vitest';
import { displayFiatAmount, readFiatDecimals, saveFiatDecimals } from './fiatDecimals';

afterEach(() => {
  localStorage.clear();
});

it('defaults to enabled and persists the preference', () => {
  expect(readFiatDecimals()).toBe(true);

  saveFiatDecimals(false);

  expect(readFiatDecimals()).toBe(false);
});

it('rounds fiat half up without losing large integer precision', () => {
  expect(displayFiatAmount('9007199254740993.50', 'USD', false)).toBe('9007199254740994');
  expect(displayFiatAmount('123.49', 'USD', false)).toBe('123');
  expect(displayFiatAmount('123.50', 'USD')).toBe('123.50');
  expect(displayFiatAmount('123', 'JPY', false)).toBe('123');
});

it('preserves currencies outside the fiat catalog', () => {
  expect(displayFiatAmount('0.12345678', 'BTC', false)).toBe('0.12345678');
});
