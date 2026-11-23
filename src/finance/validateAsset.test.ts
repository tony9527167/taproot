import { describe, expect, it } from 'vitest';

import type { Asset } from '../models/asset';
import { validateAsset } from './validateAsset';

function makeAsset(overrides: Partial<Asset> = {}): Asset {
  return {
    id: '550e8400-e29b-41d4-a716-446655440000',
    type: 'cash',
    value: 12345n,
    currency: 'USD',
    currencyScale: 2,
    quantity: 1n,
    quantityScale: 0,
    unitType: 'unit',
    symbol: '',
    note: '',
    ...overrides,
  };
}

describe('validateAsset', () => {
  describe.each(['type', 'currency', 'unitType'] as const)('custom identifier suffix for %s', (field) => {
    it.each(['custom:', 'custom: ', 'custom:\t\n'] as const)('rejects an empty or whitespace-only suffix in %j', (identifier) => {
      const asset = makeAsset({ [field]: identifier });
      const original = { ...asset };

      expect(validateAsset(asset)).toEqual([
        {
          field,
          message: 'Custom identifier must have a non-empty suffix.',
        },
      ]);
      expect(asset).toEqual(original);
    });

    it.each(['custom:equipment', 'custom:tola', 'custom:积分'] as const)('accepts a non-empty suffix in %j', (identifier) => {
      expect(validateAsset(makeAsset({ [field]: identifier }))).toEqual([]);
    });
  });

  it('reports all empty custom suffixes alongside a timestamp error', () => {
    const errors = validateAsset(
      makeAsset({
        type: 'custom:',
        currency: 'custom:',
        unitType: 'custom:',
        valuationAtUnixMs: -1,
      })
    );

    expect(errors).toHaveLength(4);
    expect(errors).toEqual(
      expect.arrayContaining([
        ...(['type', 'currency', 'unitType'] as const).map((field) => ({
          field,
          message: 'Custom identifier must have a non-empty suffix.',
        })),
        {
          field: 'valuationAtUnixMs',
          message: 'Valuation time must be a nonnegative safe integer.',
        },
      ])
    );
  });

  it('accepts a cash asset with empty optional text and no valuation time', () => {
    expect(validateAsset(makeAsset())).toEqual([]);
  });

  it.each(['securities', 'crypto'] as const)('requires a valuation time for %s', (type) => {
    expect(validateAsset(makeAsset({ type }))).toEqual([
      {
        field: 'valuationAtUnixMs',
        message: 'Market assets require a valuation time.',
      },
    ]);
  });

  it.each(['cash', 'bankAccount', 'realEstate', 'commodities', 'collectibles', 'other', 'custom:equipment'] as const)(
    'allows %s without a valuation time',
    (type) => {
      expect(validateAsset(makeAsset({ type }))).toEqual([]);
    }
  );

  describe.each(['cash', 'securities', 'crypto'] as const)('valuation time for %s', (type) => {
    it.each([0, 1795392000000, Number.MAX_SAFE_INTEGER])('accepts %s milliseconds', (valuationAtUnixMs) => {
      expect(validateAsset(makeAsset({ type, valuationAtUnixMs }))).toEqual([]);
    });

    it.each([-1, 0.5, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1])(
      'rejects %s milliseconds',
      (valuationAtUnixMs) => {
        expect(validateAsset(makeAsset({ type, valuationAtUnixMs }))).toEqual([
          {
            field: 'valuationAtUnixMs',
            message: 'Valuation time must be a nonnegative safe integer.',
          },
        ]);
      }
    );
  });

  it.each([undefined, -1, 1795392000000])('does not mutate an asset with valuation time %s', (valuationAtUnixMs) => {
    const asset = makeAsset({ type: 'securities', valuationAtUnixMs });
    const original = { ...asset };

    Object.freeze(asset);
    validateAsset(asset);

    expect(asset).toEqual(original);
  });
});
