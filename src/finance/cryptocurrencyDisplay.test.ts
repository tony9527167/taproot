import { expect, it } from 'vitest';
import { formatBuiltinRate } from './cryptocurrencyDisplay';

it.each([
  ['0.0013178351', 8, '0.00131783'],
  ['0.001317835', 8, '0.00131783'],
  ['9.999', 2, '9.99'],
  ['1.995', 2, '1.99'],
  ['1.234', 2, '1.23'],
  ['1.5', 0, '1'],
  ['1.4', 0, '1'],
  ['0.0001', 2, '0'],
  ['1.20', 2, '1.20'],
  ['100', 8, '100'],
  ['9007199254740993.125', 2, '9007199254740993.12'],
])('formats catalog rate %s with at most %i decimal places', (rate, precision, expected) => {
  expect(formatBuiltinRate(rate, precision)).toBe(expected);
});
