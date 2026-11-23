import { describe, expect, it } from 'vitest';

import { formatAmount, parseAmount } from './fixedPoint';

describe('parseAmount', () => {
  it('converts decimal text into a scaled integer', () => {
    expect(parseAmount('123.45', 2)).toBe(12345n);
  });

  it('pads missing decimal places', () => {
    expect(parseAmount('123.4', 2)).toBe(12340n);
  });

  it('rejects excess decimal places', () => {
    expect(() => parseAmount('1.234', 2)).toThrow();
  });

  it('preserves integers beyond the safe number range', () => {
    expect(parseAmount('9007199254740993', 0)).toBe(9007199254740993n);
  });

  it('rejects Int64 overflow', () => {
    expect(() => parseAmount('9223372036854775808', 0)).toThrow();
  });
});

describe('formatAmount', () => {
  it('formats a small fractional amount', () => {
    expect(formatAmount(5n, 2)).toBe('0.05');
  });

  it('handles zero decimal places', () => {
    expect(formatAmount(100n, 0)).toBe('100');
  });

  it('preserves the stored value through a round trip', () => {
    const value = 9223372036854775807n;

    expect(parseAmount(formatAmount(value, 9), 9)).toBe(value);
  });
});
