/// <reference types="node" />
import { expect, it } from 'vitest';
import { decodeMetadataResponse } from '../src/onlineMetadata/model';
import {
  buildExchangeRatesDocument,
  candidateRateDates,
  exchangeRateSourceUrls,
  fetchExchangeRatesDocument,
  formatExchangeRatesFile,
  requiredCryptoRateCodes,
  requiredFiatRateCodes,
  requiredRateCodes,
} from './fetch-exchange-rates.ts';

const updatedAtUtc = '2026-12-20 01:17:00';

function usdPayload(date: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const usd: Record<string, unknown> = Object.fromEntries(requiredRateCodes.map((code) => [code.toLowerCase(), 2]));
  return { date, usd: { ...usd, ...overrides } };
}

type Route = (url: string) => Response | Error;

function fakeFetch(route: Route): { fetchImpl: typeof fetch; requests: string[] } {
  const requests: string[] = [];
  const fetchImpl = (async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    requests.push(url);
    const result = route(url);
    if (result instanceof Error) {
      throw result;
    }
    return result;
  }) as typeof fetch;
  return { fetchImpl, requests };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

it('splits every built-in fiat and crypto code per 100 USD and satisfies the online contract', () => {
  const payload = usdPayload('2026-12-20', {
    eur: 0.85700157,
    jpy: 160.39246301,
    kwd: 0.30799008,
    idr: 17379.99593181,
    aed: 3.6725,
    btc: 0.000013178351,
    usd: 1,
  });

  const document = buildExchangeRatesDocument(payload, '2026-12-20', updatedAtUtc);

  expect(document.updatedAtUtc).toBe(updatedAtUtc);
  expect(document.fiatCurrenciesRates).toHaveLength(requiredFiatRateCodes.length);
  expect(document.cryptocurrenciesRates).toHaveLength(requiredCryptoRateCodes.length);
  expect(Object.keys(document)).toEqual(['updatedAtUtc', 'fiatCurrenciesRates', 'cryptocurrenciesRates']);
  expect(document.fiatCurrenciesRates).toEqual(
    expect.arrayContaining([
      { code: 'EUR', rate: '85.700157' },
      { code: 'JPY', rate: '16039.246301' },
      { code: 'KWD', rate: '30.799008' },
      { code: 'IDR', rate: '1737999.593181' },
      { code: 'AED', rate: '367.25' },
    ])
  );
  expect(document.cryptocurrenciesRates).toContainEqual({ code: 'BTC', rate: '0.0013178351' });
  expect(document.fiatCurrenciesRates.map((entry) => entry.code)).not.toContain('USD');
  expect(document.cryptocurrenciesRates.map((entry) => entry.code)).not.toContain('USD');
  expect(decodeMetadataResponse('fiatCurrenciesRates', document, true)).toEqual({
    data: { fiatCurrenciesRates: document.fiatCurrenciesRates },
    updatedAtUtc,
  });
  expect(decodeMetadataResponse('cryptocurrenciesRates', document, true).data).toEqual({
    cryptocurrenciesRates: document.cryptocurrenciesRates,
  });
});

it('covers every fiat and crypto code in the bundled catalogs', () => {
  expect(requiredFiatRateCodes).toHaveLength(33);
  expect(requiredCryptoRateCodes).toHaveLength(13);
  expect(requiredRateCodes).toHaveLength(46);
  expect(requiredFiatRateCodes).toEqual(expect.arrayContaining(['CNH', 'MOP', 'TWD', 'RUB']));
  expect(requiredCryptoRateCodes).toEqual(expect.arrayContaining(['BTC', 'USDT', 'USDC', 'XMR', 'RVN']));
  expect(requiredRateCodes).not.toContain('USD');
});

it('shifts exponent and integer inputs without rounding', () => {
  const payload = usdPayload('2026-12-20', { eth: 1e-7, krw: 1e21, thb: '0.000' });

  expect(() => buildExchangeRatesDocument(payload, '2026-12-20', updatedAtUtc)).toThrow('Invalid THB rate.');
  payload.usd = { ...(payload.usd as Record<string, unknown>), thb: '35.5' };
  const document = buildExchangeRatesDocument(payload, '2026-12-20', updatedAtUtc);

  expect(document.cryptocurrenciesRates).toContainEqual({ code: 'ETH', rate: '0.00001' });
  expect(document.fiatCurrenciesRates).toContainEqual({ code: 'KRW', rate: '1' + '0'.repeat(23) });
  expect(document.fiatCurrenciesRates).toContainEqual({ code: 'THB', rate: '3550' });
});

it('rejects payloads with a missing code, wrong date, bad timestamp or malformed shape', () => {
  const missing = usdPayload('2026-12-20');
  delete (missing.usd as Record<string, unknown>).jpy;

  expect(() => buildExchangeRatesDocument(missing, '2026-12-20', updatedAtUtc)).toThrow('Missing exchange rate: JPY.');
  expect(() => buildExchangeRatesDocument(usdPayload('2026-12-19'), '2026-12-20', updatedAtUtc)).toThrow('Unexpected rate date: expected 2026-12-20.');
  expect(() => buildExchangeRatesDocument({ date: '2026-12-20' }, '2026-12-20', updatedAtUtc)).toThrow('Expected usd object.');
  expect(() => buildExchangeRatesDocument(null, '2026-12-20', updatedAtUtc)).toThrow('Expected payload object.');
  expect(() => buildExchangeRatesDocument(usdPayload('2026-12-20'), '2026-12-20', '2026-12-20T01:17:00Z')).toThrow('Invalid exchange rate update timestamp.');
});

it.each([0, -1, 'abc', null, '0.000', '', NaN, Infinity])('rejects invalid quote %o', (quote) => {
  expect(() => buildExchangeRatesDocument(usdPayload('2026-12-20', { eur: quote }), '2026-12-20', updatedAtUtc)).toThrow('Invalid EUR rate.');
});

it('tries today and the previous two UTC dates across both mirrors', () => {
  expect(candidateRateDates(new Date('2026-12-20T01:17:00Z'))).toEqual(['2026-12-20', '2026-12-19', '2026-12-18']);
  expect(candidateRateDates(new Date('2026-01-01T00:30:00Z'))).toEqual(['2026-01-01', '2025-12-31', '2025-12-30']);
  expect(exchangeRateSourceUrls('2026-12-20')).toEqual([
    'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@2026-12-20/v1/currencies/usd.json',
    'https://2026-12-20.currency-api.pages.dev/v1/currencies/usd.json',
  ]);
});

it('publishes the newest dated snapshot from the primary CDN with the update time', async () => {
  const { fetchImpl, requests } = fakeFetch(() => jsonResponse(usdPayload('2026-12-20', { eur: 0.85700157 })));

  const result = await fetchExchangeRatesDocument({ fetchImpl, now: new Date('2026-12-20T01:17:00Z') });

  expect(requests).toEqual(['https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@2026-12-20/v1/currencies/usd.json']);
  expect(result.sourceUrl).toBe(requests[0]);
  expect(result.failures).toEqual([]);
  expect(result.document.updatedAtUtc).toBe(updatedAtUtc);
  expect(result.document.fiatCurrenciesRates).toContainEqual({ code: 'EUR', rate: '85.700157' });
  expect(result.document.cryptocurrenciesRates).toContainEqual({ code: 'BTC', rate: '200' });
});

it('falls back to the mirror on network errors and to an earlier date on missing snapshots', async () => {
  const { fetchImpl, requests } = fakeFetch((url) => {
    if (url.includes('@2026-12-20') && url.includes('jsdelivr')) {
      return new Error('network down');
    }
    if (url.startsWith('https://2026-12-20.')) {
      return jsonResponse({ error: 'not found' }, 404);
    }
    if (url.includes('@2026-12-19') && url.includes('jsdelivr')) {
      return jsonResponse(usdPayload('2026-12-19'));
    }
    return Error('unexpected request');
  });

  const result = await fetchExchangeRatesDocument({ fetchImpl, now: new Date('2026-12-20T01:17:00Z') });

  expect(requests).toHaveLength(3);
  expect(requests[2]).toBe('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@2026-12-19/v1/currencies/usd.json');
  expect(result.sourceUrl).toBe(requests[2]);
  expect(result.failures).toEqual([
    'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@2026-12-20/v1/currencies/usd.json: network down',
    'https://2026-12-20.currency-api.pages.dev/v1/currencies/usd.json: HTTP 404.',
  ]);
  expect(result.document.updatedAtUtc).toBe(updatedAtUtc);
});

it('uses the mirror when the primary CDN fails', async () => {
  const mirrorUrl = 'https://2026-12-20.currency-api.pages.dev/v1/currencies/usd.json';
  const { fetchImpl } = fakeFetch((url) => (url === mirrorUrl ? jsonResponse(usdPayload('2026-12-20')) : Error('primary unavailable')));

  const result = await fetchExchangeRatesDocument({ fetchImpl, now: new Date('2026-12-20T01:17:00Z') });

  expect(result.sourceUrl).toBe(mirrorUrl);
  expect(result.failures).toEqual(['https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@2026-12-20/v1/currencies/usd.json: primary unavailable']);
});

it('reports every failed source and publishes nothing when no snapshot is usable', async () => {
  const { fetchImpl, requests } = fakeFetch((url) => (url.includes('jsdelivr') ? jsonResponse({ error: 'not found' }, 404) : new Error('mirror unavailable')));

  const result = fetchExchangeRatesDocument({ fetchImpl, now: new Date('2026-12-20T01:17:00Z') });

  await expect(result).rejects.toThrow('Unable to fetch exchange rates.');
  await expect(result).rejects.toThrow('2026-12-18.currency-api.pages.dev/v1/currencies/usd.json: mirror unavailable');
  expect(requests).toHaveLength(6);
});

it('formats the published file as pretty JSON with a trailing newline', () => {
  const document = buildExchangeRatesDocument(usdPayload('2026-12-20'), '2026-12-20', updatedAtUtc);

  const text = formatExchangeRatesFile(document);

  expect(text).toBe(`${JSON.stringify(document, null, 2)}\n`);
  expect(text.endsWith('\n')).toBe(true);
});
