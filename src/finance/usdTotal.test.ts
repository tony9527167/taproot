import { describe, expect, it } from 'vitest';
import { formatUsdTotal } from './usdTotal';
import type { Asset } from '../models/asset';

const asset: Asset = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  type: 'cash',
  value: 12345n,
  currency: 'USD',
  currencyScale: 2,
  quantity: 100n,
  quantityScale: 0,
  unitType: 'unit',
  symbol: '',
  note: '',
};

describe('USD totals', () => {
  it('formats an empty portfolio', () => {
    expect(formatUsdTotal([])).toBe('0.00');
  });
  it('sums total values without multiplying quantity', () => {
    expect(formatUsdTotal([asset, asset])).toBe('246.90');
  });
  it('aligns different stored scales without precision loss', () => {
    expect(formatUsdTotal([asset, { ...asset, value: 5n, currencyScale: 3 }])).toBe('123.455');
  });
  it('preserves aggregate values beyond the per-asset Int64 bound', () => {
    expect(
      formatUsdTotal([
        { ...asset, value: 9223372036854775807n },
        { ...asset, value: 9223372036854775807n },
      ])
    ).toBe('184467440737095516.14');
  });
  it('reports incomplete totals when any currency is not USD', () => {
    expect(formatUsdTotal([asset, { ...asset, currency: 'EUR' }])).toBeNull();
  });
});
