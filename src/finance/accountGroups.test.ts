import { expect, it } from 'vitest';

import type { Asset } from '@/models/asset';
import { accountKey, groupAssetsByAccount } from './accountGroups';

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

it('distinguishes accounts by institution and name while combining currencies', () => {
  const bank = { id: 'bank', displayName: 'Community', regionCode: 'US' };
  const savings = { ...asset, institution: bank, accountName: 'Savings' };
  const groups = groupAssetsByAccount(
    [
      savings,
      { ...savings, id: 'euro', currency: 'EUR' },
      { ...savings, id: 'checking', accountName: 'Checking' },
      { ...savings, id: 'regional', institution: { ...bank, regionCode: 'HK' } },
      asset,
      { ...asset, id: 'empty', accountName: '' },
    ],
    { EUR: '200' },
    'USD',
    'en'
  );

  expect(groups).toHaveLength(4);
  expect(groups.find((group) => group.id === accountKey(savings))).toMatchObject({ amount: '1.50', label: 'Savings · Community · US' });
  expect(groups.find((group) => group.id === accountKey(asset))?.assets).toHaveLength(2);
});

it('keeps missing conversion rates visible and localizes unnamed accounts', () => {
  const groups = groupAssetsByAccount([{ ...asset, currency: '_:TEST' }], {}, 'USD', 'zh-CN');

  expect(groups[0]).toMatchObject({ amount: null, percent: '' });
  expect(groups[0].label).toBeTruthy();
});
