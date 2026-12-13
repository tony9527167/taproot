import { expect, it } from 'vitest';
import { parseAssetQuantity, parseValuationInput, valuationInput } from './assetForm';
import type { Asset } from '../models/asset';

const original: Asset = {
  id: 'asset',
  type: 'securities',
  value: 100n,
  currency: 'USD',
  currencyScale: 2,
  quantity: 123450000n,
  quantityScale: 6,
  unitType: 'share',
  symbol: 'AAPL',
  note: '',
};

it('retains existing quantity precision and accepts additional precision exactly', () => {
  expect(parseAssetQuantity('123.450000', original)).toEqual({ quantity: 123450000n, quantityScale: 6 });
  expect(parseAssetQuantity('123.45', original)).toEqual({ quantity: 123450000n, quantityScale: 6 });
  expect(parseAssetQuantity('0.123456789012345678')).toEqual({ quantity: 123456789012345678n, quantityScale: 18 });
});

it.each(['-1', '1e3', '1,000', '0.1234567890123456789', '9223372036854775808'])('rejects quantity %s instead of rounding or overflowing', (value) => {
  expect(() => parseAssetQuantity(value)).toThrow();
});

it('formats local valuation time to seconds while preserving an unchanged stored instant', () => {
  const timestamp = 1797141000123;
  const text = valuationInput(timestamp);

  expect(text).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  expect(parseValuationInput(text)).toBe(timestamp - 123);
  expect(parseValuationInput(text, timestamp)).toBe(timestamp);
  expect(parseValuationInput(valuationInput(0), 0)).toBe(0);
});

it.each(['', 'invalid', '1960-01-01 00:00:00', '2026-02-30 12:00:00', '2026-12-13T12:00:00', '2026-12-13 25:00:00'])(
  'rejects invalid or negative valuation time %s',
  (value) => {
    expect(() => parseValuationInput(value)).toThrow();
  }
);
