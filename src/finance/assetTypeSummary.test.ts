import { describe, expect, it } from 'vitest';
import { formatSharePercent, summarizeAssetsByType } from './assetTypeSummary';
import type { Asset } from '../models/asset';
import type { CustomAssetType } from '../models/customAssetType';

const asset = (overrides: Partial<Asset>): Asset => ({
  id: '550e8400-e29b-41d4-a716-446655440000',
  type: 'cash',
  value: 100n,
  currency: 'USD',
  currencyScale: 2,
  quantity: 1n,
  quantityScale: 0,
  unitType: 'unit',
  symbol: '',
  note: '',
  ...overrides,
});

describe('asset type summaries', () => {
  it('groups by localized type, converts totals, and sorts by share', () => {
    const rows = summarizeAssetsByType(
      [
        asset({ id: 'cash', type: 'cash', value: 300n }),
        asset({ id: 'stock', type: 'securities', value: 100n, currency: 'JPY', currencyScale: 0 }),
        asset({ id: 'bond', type: 'securities', value: 100n }),
      ],
      { JPY: '10000' },
      'USD',
      'zh-CN'
    );

    expect(rows).toMatchObject([
      { type: 'cash', name: '现金', amount: '3.00', percent: '60%' },
      { type: 'securities', name: '证券', amount: '2.00', percent: '40%' },
    ]);
  });

  it('uses custom asset type names', () => {
    const custom: CustomAssetType = {
      id: 'custom:loan',
      displayGroupRawValue: 'other',
      displayName: 'Private loan',
      displayDescription: '',
      defaultUnitType: 'unit',
    };

    const rows = summarizeAssetsByType([asset({ type: custom.id, value: 50n })], {}, 'USD', 'en', [custom]);

    expect(rows).toMatchObject([{ type: custom.id, name: 'Private loan', amount: '0.50', percent: '100%' }]);
  });

  it('formats whole percentages and tiny positive shares', () => {
    const total = { numerator: 10n, denominator: 1n, scale: 2 };

    expect(formatSharePercent({ numerator: 0n, denominator: 1n, scale: 2 }, total)).toBe('0%');
    expect(formatSharePercent({ numerator: 1n, denominator: 1000n, scale: 2 }, total)).toBe('<1%');
    expect(formatSharePercent({ numerator: 3n, denominator: 1n, scale: 2 }, total)).toBe('30%');
    expect(formatSharePercent({ numerator: 20n, denominator: 1n, scale: 2 }, total)).toBe('100%');
  });

  it('keeps assets visible when conversion is unavailable', () => {
    expect(summarizeAssetsByType([asset({ currency: 'EUR' })], {}, 'USD')).toMatchObject([{ amount: null, percent: '', assets: [{ currency: 'EUR' }] }]);
  });
});
