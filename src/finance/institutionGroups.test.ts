import { expect, it } from 'vitest';
import { groupAssetsByInstitution } from './institutionGroups';
import type { Asset } from '../models/asset';

const asset: Asset = {
  id: 'a',
  type: 'cash',
  currency: 'USD',
  currencyScale: 2,
  value: 100n,
  quantity: 1n,
  quantityScale: 0,
  unitType: 'unit',
  symbol: '',
  note: '',
};

it('distinguishes regional institutions and converts subtotals using exact rates', () => {
  const bank = { id: 'bank', displayName: 'Community', regionCode: 'US' };
  const groups = groupAssetsByInstitution(
    [
      { ...asset, institution: bank },
      { ...asset, id: 'b', currency: 'EUR', institution: bank },
      { ...asset, id: 'c', institution: { ...bank, regionCode: 'HK' } },
      asset,
    ],
    { EUR: '200' },
    'USD',
    'en'
  );

  expect(groups).toHaveLength(3);
  expect(groups.find((group) => group.id === 'US:BANK')).toMatchObject({ amount: '1.50', percent: '42%' });
  expect(groups.find((group) => group.id === 'HK:BANK')?.assets).toHaveLength(1);
  expect(groups.find((group) => group.id === '')?.label).toBe('None');
});

it('keeps missing-rate groups visible without a misleading converted subtotal', () => {
  const groups = groupAssetsByInstitution([{ ...asset, currency: 'custom:TEST' }], {}, 'USD', 'en');

  expect(groups[0]).toMatchObject({ amount: null, percent: '' });
});
