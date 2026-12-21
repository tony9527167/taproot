import { describe, expect, it } from 'vitest';

import type { Asset } from '@/models/asset';
import { formatCurrencyTotal } from './currencyTotal';

const usd: Asset = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  type: 'CASH',
  value: 12345n,
  currency: 'USD',
  currencyScale: 2,
  quantity: 100n,
  quantityScale: 0,
  unitType: 'UNIT',
  symbol: '',
  note: '',
};

describe('currency totals', () => {
  it('uses the target currency scale without converting matching assets', () => {
    expect(formatCurrencyTotal([usd], {}, 'USD')).toBe('123.45');
    expect(formatCurrencyTotal([{ ...usd, currency: 'JPY', currencyScale: 0, value: 100n }], {}, 'JPY')).toBe('100');
  });

  it('converts with rates quoted per 100 USD', () => {
    expect(formatCurrencyTotal([usd], { EUR: '80' }, 'EUR')).toBe('98.76');
    expect(formatCurrencyTotal([{ ...usd, currency: 'EUR', value: 8000n }], { EUR: '80' }, 'USD')).toBe('100.00');
  });

  it('converts between two non-USD currencies through exact fractions', () => {
    const eur = { ...usd, currency: 'EUR' as const, value: 8000n };
    expect(formatCurrencyTotal([eur], { EUR: '80', JPY: '12000' }, 'JPY')).toBe('12000');
  });

  it('applies custom rates to both source and target currencies', () => {
    const eur = { ...usd, currency: 'EUR' as const, value: 8000n };
    expect(formatCurrencyTotal([usd, eur], { EUR: '160' }, 'EUR')).toBe('277.52');
  });

  it('rounds once after summing exact converted fractions', () => {
    const tiny = { ...usd, currency: 'JPY' as const, value: 1n, currencyScale: 0 };
    expect(formatCurrencyTotal([tiny, tiny, tiny], { JPY: '30000' }, 'USD')).toBe('0.01');
  });

  it('rejects invalid source or target rates without a partial total', () => {
    const eur = { ...usd, currency: 'EUR' as const };
    expect(formatCurrencyTotal([eur], { EUR: '0' }, 'EUR')).toBe('123.45');
    expect(formatCurrencyTotal([eur], { EUR: '-1' }, 'USD')).toBeNull();
    expect(formatCurrencyTotal([usd], { EUR: '1e3' }, 'EUR')).toBeNull();
    expect(formatCurrencyTotal([usd], {}, 'USD')).toBe('123.45');
  });
});

it('rounds the exact converted total directly when fiat decimals are hidden', () => {
  const asset = { ...usd, value: 14949n };

  expect(formatCurrencyTotal([asset], { EUR: '1' }, 'EUR')).toBe('1.49');
  expect(formatCurrencyTotal([asset], { EUR: '1' }, 'EUR', false)).toBe('1');
  expect(formatCurrencyTotal([{ ...usd, value: 15000n }], { EUR: '1' }, 'EUR', false)).toBe('2');
});
