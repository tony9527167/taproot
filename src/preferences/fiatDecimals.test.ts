// @vitest-environment happy-dom
import { afterEach, expect, it } from 'vitest';

import { displayFiatAmount, groupAmountDigits, LIST_RATE_MAX_FRACTION_DIGITS, readFiatDecimals, saveFiatDecimals } from './fiatDecimals';

afterEach(() => {
  localStorage.clear();
});

it('defaults to disabled and persists the preference', () => {
  expect(readFiatDecimals()).toBe(false);

  saveFiatDecimals(true);

  expect(readFiatDecimals()).toBe(true);
});

it('rounds fiat half up without losing large integer precision', () => {
  expect(displayFiatAmount('9007199254740993.50', 'USD', false)).toBe('9,007,199,254,740,994');
  expect(displayFiatAmount('123.49', 'USD', false)).toBe('123');
  expect(displayFiatAmount('123.50', 'USD')).toBe('123.50');
  expect(displayFiatAmount('123', 'JPY', false)).toBe('123');
});

it('preserves currencies outside the fiat catalog', () => {
  expect(displayFiatAmount('0.12345678', 'BTC', false)).toBe('0.12345678');
});

it('groups exact amounts while preserving signs and decimal precision', () => {
  expect(groupAmountDigits('1234567.8900')).toBe('1,234,567.8900');
  expect(groupAmountDigits('-1234567.89')).toBe('-1,234,567.89');
  expect(groupAmountDigits('123')).toBe('123');
  expect(displayFiatAmount('12345.67890123', 'BTC', false)).toBe('12,345.67890123');
  expect(displayFiatAmount('999.50', 'USD', false)).toBe('1,000');
});

it('caps displayed decimals with integer rounding without losing large integer precision', () => {
  expect(displayFiatAmount('1405360.894703141', 'USD', true, LIST_RATE_MAX_FRACTION_DIGITS)).toBe('1,405,360.89');
  expect(displayFiatAmount('11207.456164433', 'USD', true, LIST_RATE_MAX_FRACTION_DIGITS)).toBe('11,207.46');
  expect(displayFiatAmount('4.00', 'USD', true, LIST_RATE_MAX_FRACTION_DIGITS)).toBe('4.00');
  expect(displayFiatAmount('999.999', 'USD', true, LIST_RATE_MAX_FRACTION_DIGITS)).toBe('1,000.00');
  expect(displayFiatAmount('9007199254740993.999', 'USD', true, LIST_RATE_MAX_FRACTION_DIGITS)).toBe('9,007,199,254,740,994.00');
});
