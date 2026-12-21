import { describe, expect, it } from 'vitest';

import { globalOptions } from '@/configs';
import { mergeAssetTypes, mergeCryptocurrencies, mergeInstitutions, mergeUnitTypes, retainReferencedCryptocurrencies } from './merge';
import { activeMetadata, decodeMetadataResponse, decodeOnlineConfig, defaultOnlineConfig, metadataKinds, metadataUrl } from './model';

const coin = { code: '_:EXAMPLE' as const, displayName: { en: 'Example Coin' }, decimals: 8, rate: '250' };
const fiat = { code: '_:EXAMPLE' as const, displayName: { en: 'Example Fiat' }, minorUnit: 2, rate: '250' };
const assetType = {
  id: 'LOAN' as const,
  group: 'other' as const,
  displayName: { en: 'Private loan', 'zh-CN': '私人贷款' },
};
const decodedAssetType = {
  id: 'LOAN' as const,
  displayName: 'Private loan',
  description: '',
  group: 'other' as const,
  unit: 'unit' as const,
};
const unitType = { id: 'BARREL' as const, group: 'tangible' as const, displayName: { en: 'Barrel', 'zh-CN': '桶' } };
const decodedUnitType = { id: 'BARREL' as const, displayName: 'Barrel', description: '', group: 'tangible' as const };
const bank = { id: 'EXAMPLE_BANK', displayName: 'Example Bank', regionCode: 'US' };
const onlineBank = { id: 'EXAMPLE_BANK', displayName: { en: 'Example Bank', 'zh-CN': '示例银行' }, regionCode: 'US' };
const updatedAtUtc = '2026-12-20 05:36:26';

describe('online metadata contracts', () => {
  it('takes the default enabled state from the global options', () => {
    expect(globalOptions.useOnlineMetadata).toBe(false);
    expect(defaultOnlineConfig().enabled).toBe(globalOptions.useOnlineMetadata);
    expect(defaultOnlineConfig().url).toBe('');
  });

  it('accepts wrapped and individual payloads without changing decimal strings', () => {
    const rates = [
      { code: 'EUR', rate: '85.123456789012345678901234567890' },
      { code: '_:EXAMPLE', rate: '250' },
    ];

    expect(decodeMetadataResponse('fiatCurrencyRates', { fiatCurrencyRates: rates, updatedAtUtc }, true)).toEqual({
      data: { fiatCurrencyRates: rates },
      updatedAtUtc,
    });
    expect(decodeMetadataResponse('fiatCurrencyRates', rates, false)).toEqual({ data: { fiatCurrencyRates: rates } });
    expect(decodeMetadataResponse('cryptocurrencyRates', { cryptocurrencyRates: [{ code: 'BTC', rate: '0.0013178351' }], updatedAtUtc }, true)).toEqual({
      data: { cryptocurrencyRates: [{ code: 'BTC', rate: '0.0013178351' }] },
      updatedAtUtc,
    });
    expect(decodeMetadataResponse('institutions', [onlineBank], false).data.institutions).toEqual([{ ...bank, category: 'other' }]);
    expect(decodeMetadataResponse('institutions', [{ ...onlineBank, category: 'bank' }], false).data.institutions).toEqual([{ ...bank, category: 'bank' }]);
    expect(decodeMetadataResponse('cryptocurrencies', [coin], false).data.cryptocurrencies).toEqual([coin]);
    expect(decodeMetadataResponse('fiatCurrencies', [fiat], false).data.fiatCurrencies).toEqual([fiat]);
    expect(decodeMetadataResponse('fiatCurrencies', [{ code: '_:FIAT', displayName: { en: 'Example Fiat' } }], false).data.fiatCurrencies).toEqual([
      { code: '_:FIAT', displayName: { en: 'Example Fiat' }, minorUnit: 2 },
    ]);
    expect(
      decodeMetadataResponse('cryptocurrencies', [{ code: '_:COIN', displayName: { en: 'Example Coin', 'zh-CN': '示例币' } }], false).data.cryptocurrencies
    ).toEqual([{ code: '_:COIN', displayName: { en: 'Example Coin', 'zh-CN': '示例币' }, decimals: 8 }]);
    expect(decodeMetadataResponse('assetTypes', [assetType], false).data.assetTypes).toEqual([decodedAssetType]);
    expect(decodeMetadataResponse('unitTypes', [unitType], false).data.unitTypes).toEqual([decodedUnitType]);
    expect(decodeMetadataResponse('assetTypes', [{ id: 'DEFAULT', displayName: { en: 'Default' } }], false).data.assetTypes).toEqual([
      { ...decodedAssetType, id: 'DEFAULT', displayName: 'Default' },
    ]);
    expect(decodeMetadataResponse('unitTypes', [{ id: 'DEFAULT', displayName: { en: 'Default' } }], false).data.unitTypes).toEqual([
      { ...decodedUnitType, id: 'DEFAULT', displayName: 'Default', group: 'other' },
    ]);
  });

  it('rejects invalid timestamps, duplicate or invalid rates and invalid definitions', () => {
    expect(decodeMetadataResponse('fiatCurrencyRates', {}, true)).toEqual({ data: {} });
    for (const rates of [
      { EUR: '85' },
      [{ code: 'USD', rate: '100' }],
      [{ code: 'EUR', rate: 85 }],
      [{ code: 'EUR', rate: '0' }],
      [{ code: 'EUR', rate: '1e3' }],
      [
        { code: 'EUR', rate: '90' },
        { code: 'EUR', rate: '91' },
      ],
      [null],
    ]) {
      expect(() => decodeMetadataResponse('fiatCurrencyRates', rates, false)).toThrow();
    }
    expect(() => decodeMetadataResponse('cryptocurrencyRates', [{ code: 'USD', rate: '100' }], false)).toThrow();
    expect(() => decodeMetadataResponse('fiatCurrencyRates', { fiatCurrencyRates: [], updatedAtUtc: '2026-02-30 00:00:00' }, true)).toThrow();
    expect(() => decodeMetadataResponse('fiatCurrencyRates', { fiatCurrencyRates: [], updatedAtUtc: '2026-12-20' }, true)).toThrow();
    expect(() => decodeMetadataResponse('cryptocurrencies', [{ ...coin, decimals: 18 }], false)).toThrow();
    expect(() => decodeMetadataResponse('cryptocurrencies', [{ ...coin, code: '_:BTC' }], false)).toThrow();
    expect(() => decodeMetadataResponse('cryptocurrencies', [{ code: '_:EXAMPLE', name: 'Example Coin', decimals: 8 }], false)).toThrow();
    expect(() => decodeMetadataResponse('cryptocurrencies', [{ ...coin, displayName: { en: ' ' } }], false)).toThrow();
    expect(() => decodeMetadataResponse('fiatCurrencies', [{ ...fiat, code: '_:EUR' }], false)).toThrow();
    expect(() => decodeMetadataResponse('fiatCurrencies', [{ ...fiat, code: '_:BTC' }], false)).toThrow();
    expect(() => decodeMetadataResponse('fiatCurrencies', [{ ...fiat, minorUnit: -1 }], false)).toThrow();
    expect(() => decodeMetadataResponse('fiatCurrencies', [{ code: '_:EXAMPLE', displayName: { en: 'Example Fiat', 'zh-TW': 1 } }], false)).toThrow();
    for (const types of [
      [{ ...assetType, id: 'cash' }],
      [{ ...assetType, id: '_:' }],
      [{ ...assetType, displayName: ' ' }],
      [{ ...assetType, displayName: { en: ' ' } }],
      [{ ...assetType, displayName: { en: 'Loan', 'zh-TW': 1 } }],
      [{ ...assetType, group: 'unknown' }],
      [assetType, assetType],
    ]) {
      expect(() => decodeMetadataResponse('assetTypes', types, false)).toThrow();
    }
    for (const units of [
      [{ ...unitType, id: 'unit' }],
      [{ ...unitType, id: '_:' }],
      [{ ...unitType, displayName: ' ' }],
      [{ ...unitType, displayName: { en: ' ' } }],
      [{ ...unitType, displayName: { en: 'Barrel', 'zh-CN': 1 } }],
      [{ ...unitType, group: 'unknown' }],
      [unitType, unitType],
    ]) {
      expect(() => decodeMetadataResponse('unitTypes', units, false)).toThrow();
    }
    for (const institutions of [
      [{ ...onlineBank, displayName: 'Example Bank' }],
      [{ ...onlineBank, displayName: { en: ' ' } }],
      [{ ...onlineBank, displayName: { en: 'Example Bank', 'zh-TW': 1 } }],
      [{ ...onlineBank, description: 1 }],
      [{ ...onlineBank, category: 'unknown' }],
    ]) {
      expect(() => decodeMetadataResponse('institutions', institutions, false)).toThrow();
    }
    expect(() => decodeMetadataResponse('institutions', [onlineBank, { ...onlineBank, regionCode: 'us' }], false)).toThrow('Duplicate');
    expect(decodeMetadataResponse('institutions', [onlineBank, { ...onlineBank, regionCode: 'GB' }], false).data.institutions).toHaveLength(2);
  });

  it.each(metadataKinds)('accepts an omitted %s but validates present arrays and required item fields', (kind) => {
    expect(decodeMetadataResponse(kind, {}, true)).toEqual({ data: {} });
    expect(decodeMetadataResponse(kind, { [kind]: [] }, true)).toEqual({ data: { [kind]: [] } });
    expect(() => decodeMetadataResponse(kind, { [kind]: null }, true)).toThrow();
    expect(() => decodeMetadataResponse(kind, { [kind]: [{}] }, true)).toThrow();
    expect(() => decodeMetadataResponse(kind, { updatedAtUtc: '2026-02-30 00:00:00' }, true)).toThrow();
  });

  it('validates URLs and persisted settings', () => {
    expect(metadataUrl(' https://example.com/data.json ')).toBe('https://example.com/data.json');
    expect(metadataUrl('http://localhost:5173/data.json')).toContain('localhost');
    expect(metadataUrl('')).toBe('');

    for (const url of ['http://example.com/data', 'javascript:alert(1)', 'https://user:pass@example.com/', 'https://example.com/#secret']) {
      expect(() => metadataUrl(url)).toThrow();
    }
    expect(() => decodeOnlineConfig({ ...defaultOnlineConfig(), enabled: 'true' })).toThrow();
  });

  it('uses cache only when enabled and matching the configured source', () => {
    const config = { ...defaultOnlineConfig(), enabled: true, url: 'https://example.com/all.json' };
    const state = {
      config,
      cache: {
        fiatCurrencyRates: {
          url: config.url,
          fetchedAt: 10,
          updatedAtUtc,
          data: { fiatCurrencyRates: [{ code: 'EUR', rate: '90' }] },
        },
        institutions: { url: config.url, fetchedAt: 10, data: { institutions: [] } },
      },
    };

    expect(activeMetadata(state)).toEqual({ fiatCurrencyRates: [{ code: 'EUR', rate: '90' }], institutions: [] });
    expect(activeMetadata({ ...state, config: { ...config, enabled: false } })).toEqual({});
    expect(
      activeMetadata({
        ...state,
        config: { ...config, sources: { ...config.sources, fiatCurrencyRates: { enabled: true, url: 'https://example.com/rates' } } },
      })
    ).toEqual({ institutions: [] });
    expect(
      activeMetadata({
        ...state,
        config: { ...config, sources: { ...config.sources, fiatCurrencyRates: { enabled: false, url: '' } } },
      })
    ).toEqual({ institutions: [] });
  });
});

it('deduplicates metadata with manual entries taking priority', () => {
  expect(mergeCryptocurrencies([{ ...coin, displayName: { en: 'Manual' } }], [coin])).toEqual([{ ...coin, displayName: { en: 'Manual' } }]);
  expect(mergeInstitutions([{ ...bank, displayName: 'Manual' }], [{ ...bank, regionCode: 'us' }])).toEqual([{ ...bank, displayName: 'Manual' }]);
  expect(mergeAssetTypes([{ ...decodedAssetType, displayName: 'Manual' }], [decodedAssetType])).toEqual([{ ...decodedAssetType, displayName: 'Manual' }]);
  expect(mergeUnitTypes([{ ...decodedUnitType, displayName: 'Manual' }], [decodedUnitType])).toEqual([{ ...decodedUnitType, displayName: 'Manual' }]);
});

it('retains only referenced definitions without freezing live rates or changing existing precision', () => {
  const assets = [{ currency: coin.code }];
  const existing = { ...coin, displayName: { en: 'Manual' }, decimals: 6 };

  expect(retainReferencedCryptocurrencies(assets, {}, [coin])).toEqual({ cryptocurrencies: [{ code: coin.code, displayName: coin.displayName, decimals: 8 }] });
  expect(retainReferencedCryptocurrencies(assets, { cryptocurrencies: [existing] }, [coin]).cryptocurrencies).toEqual([existing]);
  expect(retainReferencedCryptocurrencies([], {}, [coin]).cryptocurrencies).toEqual([]);
});

it('parses online default units and descriptions and rejects invalid values', () => {
  const value = { id: 'LOAN', displayName: { en: 'Loan' }, group: 'other', unit: 'percent', description: 'Private lending' };

  expect(decodeMetadataResponse('assetTypes', [value], false).data.assetTypes).toEqual([
    { id: 'LOAN', displayName: 'Loan', group: 'other', unit: 'percent', description: 'Private lending' },
  ]);
  expect(decodeMetadataResponse('assetTypes', [{ ...value, unit: 'BARREL' }], false).data.assetTypes?.[0].unit).toBe('BARREL');
  for (const unit of [null, '', 12, '_:INVALID']) {
    expect(() => decodeMetadataResponse('assetTypes', [{ ...value, unit }], false)).toThrow();
  }
  expect(() => decodeMetadataResponse('assetTypes', [{ ...value, description: 12 }], false)).toThrow();
});
