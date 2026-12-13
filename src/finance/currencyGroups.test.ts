import { describe, expect, it } from 'vitest';
import type { Asset } from '../models/asset';
import { formatAssetTotal, groupAssetsByCurrency } from './currencyGroups';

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

describe('currency groups', () => {
  it('keeps currencies separate, orders groups by code, and preserves asset order', () => {
    const yen = { ...asset, id: 'yen', currency: 'JPY' as const, currencyScale: 0, value: 100n };
    const fractional = { ...asset, id: 'fractional', currencyScale: 3, value: 5n };
    const assets = [asset, yen, fractional];

    const groups = groupAssetsByCurrency(assets);

    expect(groups.map((group) => group.currency)).toEqual(['JPY', 'USD']);
    expect(groups[0]).toEqual({ currency: 'JPY', assets: [yen], total: '100' });
    expect(groups[1]).toEqual({ currency: 'USD', assets: [asset, fractional], total: '123.455' });
    expect(assets).toEqual([asset, yen, fractional]);
  });

  it('supports empty, zero, custom currencies and totals exceeding Int64', () => {
    expect(groupAssetsByCurrency([])).toEqual([]);
    expect(formatAssetTotal([])).toBe('0');
    expect(formatAssetTotal([{ ...asset, value: 0n, currencyScale: 3 }])).toBe('0.000');
    expect(groupAssetsByCurrency([{ ...asset, currency: 'custom:example' }])[0].currency).toBe('custom:example');
    expect(
      formatAssetTotal([
        { ...asset, value: 9223372036854775807n },
        { ...asset, value: 9223372036854775807n },
      ])
    ).toBe('184467440737095516.14');
  });

  it('refuses mixed-currency arithmetic without conversion', () => {
    expect(() => formatAssetTotal([asset, { ...asset, currency: 'EUR' }])).toThrow('different currencies');
  });
});
