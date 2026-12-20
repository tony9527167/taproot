import { describe, expect, it } from 'vitest';
import { globalOptions } from '../configs';
import { activeMetadata, decodeMetadataResponse, decodeOnlineConfig, defaultOnlineConfig, metadataUrl } from './model';
import { mergeAssetTypes, mergeCryptocurrencies, mergeInstitutions, mergeUnitTypes, retainReferencedCryptocurrencies } from './merge';

const coin = { code: '_:EXAMPLE' as const, displayName: { en: 'Example Coin' }, decimals: 8, rate: '250' };
const fiat = { code: '_:EXAMPLE' as const, displayName: { en: 'Example Fiat' }, minorUnit: 2, rate: '250' };
const assetType = {
  id: '_:LOAN' as const,
  displayName: 'Private loan',
  displayDescription: 'Loan to friends',
  displayGroupRawValue: 'other' as const,
  defaultUnitType: 'percent' as const,
};
const unitType = { id: '_:BARREL' as const, displayName: 'Barrel', displayDescription: 'Oil barrel', displayGroupRawValue: 'tangible' as const };
const bank = { id: 'example-bank', displayName: 'Example Bank', regionCode: 'US' };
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

    expect(decodeMetadataResponse('fiatCurrenciesRates', { fiatCurrenciesRates: rates, updatedAtUtc }, true)).toEqual({
      data: { fiatCurrenciesRates: rates },
      updatedAtUtc,
    });
    expect(decodeMetadataResponse('fiatCurrenciesRates', rates, false)).toEqual({ data: { fiatCurrenciesRates: rates } });
    expect(decodeMetadataResponse('cryptocurrenciesRates', { cryptocurrenciesRates: [{ code: 'BTC', rate: '0.0013178351' }], updatedAtUtc }, true)).toEqual({
      data: { cryptocurrenciesRates: [{ code: 'BTC', rate: '0.0013178351' }] },
      updatedAtUtc,
    });
    expect(decodeMetadataResponse('institutions', [bank], false).data.institutions).toEqual([bank]);
    expect(decodeMetadataResponse('cryptocurrencies', [coin], false).data.cryptocurrencies).toEqual([coin]);
    expect(decodeMetadataResponse('fiatCurrencies', [fiat], false).data.fiatCurrencies).toEqual([fiat]);
    expect(decodeMetadataResponse('fiatCurrencies', [{ code: '_:FIAT', displayName: { en: 'Example Fiat' } }], false).data.fiatCurrencies).toEqual([
      { code: '_:FIAT', displayName: { en: 'Example Fiat' }, minorUnit: 2 },
    ]);
    expect(
      decodeMetadataResponse('cryptocurrencies', [{ code: '_:COIN', displayName: { en: 'Example Coin', 'zh-CN': '示例币' } }], false).data.cryptocurrencies
    ).toEqual([{ code: '_:COIN', displayName: { en: 'Example Coin', 'zh-CN': '示例币' }, decimals: 8 }]);
    expect(decodeMetadataResponse('assetTypes', [assetType], false).data.assetTypes).toEqual([assetType]);
    expect(decodeMetadataResponse('unitTypes', [unitType], false).data.unitTypes).toEqual([unitType]);
  });

  it('rejects missing categories, invalid timestamps, duplicate or invalid rates and invalid definitions', () => {
    expect(() => decodeMetadataResponse('fiatCurrenciesRates', {}, true)).toThrow('Missing metadata');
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
      expect(() => decodeMetadataResponse('fiatCurrenciesRates', rates, false)).toThrow();
    }
    expect(() => decodeMetadataResponse('cryptocurrenciesRates', [{ code: 'USD', rate: '100' }], false)).toThrow();
    expect(() => decodeMetadataResponse('fiatCurrenciesRates', { fiatCurrenciesRates: [], updatedAtUtc: '2026-02-30 00:00:00' }, true)).toThrow();
    expect(() => decodeMetadataResponse('fiatCurrenciesRates', { fiatCurrenciesRates: [], updatedAtUtc: '2026-12-20' }, true)).toThrow();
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
      [{ ...assetType, displayDescription: 1 }],
      [{ ...assetType, displayGroupRawValue: 'unknown' }],
      [{ ...assetType, defaultUnitType: 'invalid' }],
      [assetType, assetType],
    ]) {
      expect(() => decodeMetadataResponse('assetTypes', types, false)).toThrow();
    }
    for (const units of [
      [{ ...unitType, id: 'unit' }],
      [{ ...unitType, id: '_:' }],
      [{ ...unitType, displayName: ' ' }],
      [{ ...unitType, displayDescription: 1 }],
      [{ ...unitType, displayGroupRawValue: 'unknown' }],
      [unitType, unitType],
    ]) {
      expect(() => decodeMetadataResponse('unitTypes', units, false)).toThrow();
    }
    expect(() => decodeMetadataResponse('institutions', [bank, { ...bank, regionCode: 'us' }], false)).toThrow('Duplicate');
    expect(decodeMetadataResponse('institutions', [bank, { ...bank, regionCode: 'GB' }], false).data.institutions).toHaveLength(2);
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
        fiatCurrenciesRates: {
          url: config.url,
          fetchedAt: 10,
          updatedAtUtc,
          data: { fiatCurrenciesRates: [{ code: 'EUR', rate: '90' }] },
        },
        institutions: { url: config.url, fetchedAt: 10, data: { institutions: [] } },
      },
    };

    expect(activeMetadata(state)).toEqual({ fiatCurrenciesRates: [{ code: 'EUR', rate: '90' }], institutions: [] });
    expect(activeMetadata({ ...state, config: { ...config, enabled: false } })).toEqual({});
    expect(
      activeMetadata({
        ...state,
        config: { ...config, sources: { ...config.sources, fiatCurrenciesRates: { enabled: true, url: 'https://example.com/rates' } } },
      })
    ).toEqual({ institutions: [] });
    expect(
      activeMetadata({
        ...state,
        config: { ...config, sources: { ...config.sources, fiatCurrenciesRates: { enabled: false, url: '' } } },
      })
    ).toEqual({ institutions: [] });
  });
});

it('deduplicates metadata with manual entries taking priority', () => {
  expect(mergeCryptocurrencies([{ ...coin, displayName: { en: 'Manual' } }], [coin])).toEqual([{ ...coin, displayName: { en: 'Manual' } }]);
  expect(mergeInstitutions([{ ...bank, displayName: 'Manual' }], [{ ...bank, regionCode: 'us' }])).toEqual([{ ...bank, displayName: 'Manual' }]);
  expect(mergeAssetTypes([{ ...assetType, displayName: 'Manual' }], [assetType])).toEqual([{ ...assetType, displayName: 'Manual' }]);
  expect(mergeUnitTypes([{ ...unitType, displayName: 'Manual' }], [unitType])).toEqual([{ ...unitType, displayName: 'Manual' }]);
});

it('retains only referenced definitions without freezing live rates or changing existing precision', () => {
  const assets = [{ currency: coin.code }];
  const existing = { ...coin, displayName: { en: 'Manual' }, decimals: 6 };

  expect(retainReferencedCryptocurrencies(assets, {}, [coin])).toEqual({ cryptocurrencies: [{ code: coin.code, displayName: coin.displayName, decimals: 8 }] });
  expect(retainReferencedCryptocurrencies(assets, { cryptocurrencies: [existing] }, [coin]).cryptocurrencies).toEqual([existing]);
  expect(retainReferencedCryptocurrencies([], {}, [coin]).cryptocurrencies).toEqual([]);
});
