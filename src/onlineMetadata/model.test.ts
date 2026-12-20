import { describe, expect, it } from 'vitest';
import { globalOptions } from '../configs';
import { activeMetadata, decodeMetadataResponse, decodeOnlineConfig, defaultOnlineConfig, metadataUrl } from './model';
import { mergeCryptocurrencies, mergeInstitutions, retainReferencedCryptocurrencies } from './merge';

const coin = { code: '_:EXAMPLE' as const, name: 'Example Coin', minorUnit: 8, rate: '250' };
const bank = { id: 'example-bank', displayName: 'Example Bank', regionCode: 'US' };

describe('online metadata contracts', () => {
  it('takes the default enabled state from the global options', () => {
    expect(globalOptions.useOnlineMetadata).toBe(false);
    expect(defaultOnlineConfig().enabled).toBe(globalOptions.useOnlineMetadata);
    expect(defaultOnlineConfig().url).toBe('');
  });

  it('accepts wrapped and individual payloads without changing decimal strings', () => {
    const rates = { EUR: '85.123456789012345678901234567890' };

    expect(decodeMetadataResponse('exchangeRates', { exchangeRates: rates, rateDate: '2026-12-17' }, true)).toEqual({
      data: { exchangeRates: rates },
      rateDate: '2026-12-17',
    });
    expect(decodeMetadataResponse('exchangeRates', rates, false)).toEqual({ data: { exchangeRates: rates } });
    expect(decodeMetadataResponse('institutions', [bank], false).data.institutions).toEqual([bank]);
    expect(decodeMetadataResponse('cryptocurrencies', [coin], false).data.cryptocurrencies).toEqual([coin]);
  });

  it('rejects missing categories, invalid dates, numbers, zero rates and invalid definitions', () => {
    expect(() => decodeMetadataResponse('exchangeRates', {}, true)).toThrow('Missing metadata');
    for (const rates of [{ USD: '100' }, { EUR: 85 }, { EUR: '0' }, { EUR: '1e3' }]) {
      expect(() => decodeMetadataResponse('exchangeRates', rates, false)).toThrow();
    }
    expect(() => decodeMetadataResponse('exchangeRates', { exchangeRates: {}, rateDate: '2026-02-30' }, true)).toThrow();
    expect(() => decodeMetadataResponse('cryptocurrencies', [{ ...coin, minorUnit: 18 }], false)).toThrow();
    expect(() => decodeMetadataResponse('cryptocurrencies', [{ ...coin, code: '_:BTC' }], false)).toThrow();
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
    const state = { config, cache: { exchangeRates: { url: config.url, fetchedAt: 10, data: { exchangeRates: { EUR: '90' } } } } };

    expect(activeMetadata(state)).toEqual({ exchangeRates: { EUR: '90' } });
    expect(activeMetadata({ ...state, config: { ...config, enabled: false } })).toEqual({});
    expect(
      activeMetadata({ ...state, config: { ...config, sources: { ...config.sources, exchangeRates: { enabled: true, url: 'https://example.com/rates' } } } })
    ).toEqual({});
    expect(activeMetadata({ ...state, config: { ...config, sources: { ...config.sources, exchangeRates: { enabled: false, url: '' } } } })).toEqual({});
  });
});

it('deduplicates metadata with manual entries taking priority', () => {
  expect(mergeCryptocurrencies([{ ...coin, name: 'Manual' }], [coin])).toEqual([{ ...coin, name: 'Manual' }]);
  expect(mergeInstitutions([{ ...bank, displayName: 'Manual' }], [{ ...bank, regionCode: 'us' }])).toEqual([{ ...bank, displayName: 'Manual' }]);
});

it('retains only referenced definitions without freezing live rates or changing existing precision', () => {
  const assets = [{ currency: coin.code }];
  const existing = { ...coin, name: 'Manual', minorUnit: 6 };

  expect(retainReferencedCryptocurrencies(assets, {}, [coin])).toEqual({ cryptocurrencies: [{ code: coin.code, name: coin.name, minorUnit: 8 }] });
  expect(retainReferencedCryptocurrencies(assets, { cryptocurrencies: [existing] }, [coin]).cryptocurrencies).toEqual([existing]);
  expect(retainReferencedCryptocurrencies([], {}, [coin]).cryptocurrencies).toEqual([]);
});
