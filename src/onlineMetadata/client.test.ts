import { afterEach, expect, it, vi } from 'vitest';
import { updateMetadata } from './client';
import { defaultOnlineConfig } from './model';

const url = 'https://example.com/all.json';
const ratesUrl = 'https://example.com/rates.json';
const config = { ...defaultOnlineConfig(), enabled: true, url };
const updatedAtUtc = '2026-12-20 05:36:26';

function respond(data: unknown) {
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

it('fetches a shared URL once and validates each category independently', async () => {
  const fetchMock = vi.fn().mockResolvedValue(
    respond({
      updatedAtUtc,
      fiatCurrenciesRates: [{ code: 'EUR', rate: '85.12345678901234567890' }],
      cryptocurrenciesRates: [{ code: 'BTC', rate: '0.0013' }],
      fiatCurrencies: [{ code: '_:EXAMPLE', displayName: { en: 'Example Fiat' }, minorUnit: 2, rate: '250' }],
      assetTypes: [{ id: '_:LOAN', displayName: 'Private loan', displayDescription: '', displayGroupRawValue: 'other', defaultUnitType: 'percent' }],
      unitTypes: [{ id: '_:BARREL', displayName: 'Barrel', displayDescription: '', displayGroupRawValue: 'tangible' }],
      institutions: [],
      cryptocurrencies: [{ code: 'BAD' }],
    })
  );
  vi.stubGlobal('fetch', fetchMock);
  const signal = new AbortController().signal;

  const result = await updateMetadata(config, signal);

  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenCalledWith(url, expect.objectContaining({ signal, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error' }));
  expect(result.failed).toEqual(['cryptocurrencies']);
  expect(result.cache.fiatCurrenciesRates).toEqual({
    url,
    fetchedAt: expect.any(Number),
    updatedAtUtc,
    data: { fiatCurrenciesRates: [{ code: 'EUR', rate: '85.12345678901234567890' }] },
  });
  expect(result.cache.cryptocurrenciesRates?.data).toEqual({ cryptocurrenciesRates: [{ code: 'BTC', rate: '0.0013' }] });
  expect(result.cache.fiatCurrencies?.data).toEqual({
    fiatCurrencies: [{ code: '_:EXAMPLE', displayName: { en: 'Example Fiat' }, minorUnit: 2, rate: '250' }],
  });
  expect(result.cache.assetTypes?.data).toEqual({
    assetTypes: [{ id: '_:LOAN', displayName: 'Private loan', displayDescription: '', displayGroupRawValue: 'other', defaultUnitType: 'percent' }],
  });
  expect(result.cache.unitTypes?.data).toEqual({
    unitTypes: [{ id: '_:BARREL', displayName: 'Barrel', displayDescription: '', displayGroupRawValue: 'tangible' }],
  });
  expect(result.cache.institutions?.data).toEqual({ institutions: [] });
});

it('prefers category URLs and can update only one category', async () => {
  const fetchMock = vi.fn().mockResolvedValue(respond([{ code: 'EUR', rate: '90' }]));
  vi.stubGlobal('fetch', fetchMock);
  const customConfig = { ...config, sources: { ...config.sources, fiatCurrenciesRates: { enabled: true, url: ratesUrl } } };

  const result = await updateMetadata(customConfig, new AbortController().signal, 'fiatCurrenciesRates');

  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock.mock.calls[0][0]).toBe(ratesUrl);
  expect(Object.keys(result.cache)).toEqual(['fiatCurrenciesRates']);
  expect(result.cache.fiatCurrenciesRates?.data).toEqual({ fiatCurrenciesRates: [{ code: 'EUR', rate: '90' }] });
});

it('does not fetch disabled categories or sources without URLs', async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  const disabled = { ...config, enabled: false };

  await updateMetadata(disabled, new AbortController().signal);
  await updateMetadata({ ...defaultOnlineConfig(), enabled: true }, new AbortController().signal);
  await updateMetadata(
    { ...config, sources: { ...config.sources, fiatCurrenciesRates: { enabled: false, url: ratesUrl } } },
    new AbortController().signal,
    'fiatCurrenciesRates'
  );

  expect(fetchMock).not.toHaveBeenCalled();
});

it('reports failed category requests without falling back to the shared URL', async () => {
  const fetchMock = vi.fn().mockRejectedValue(new TypeError('Network failure'));
  vi.stubGlobal('fetch', fetchMock);

  const result = await updateMetadata(
    { ...config, sources: { ...config.sources, fiatCurrenciesRates: { enabled: true, url: ratesUrl } } },
    new AbortController().signal,
    'fiatCurrenciesRates'
  );

  expect(result.cache).toEqual({});
  expect(result.failed).toEqual(['fiatCurrenciesRates']);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock.mock.calls[0][0]).toBe(ratesUrl);
});

it.each([new Response('{}', { status: 500 }), new Response('not JSON'), new Response('{}', { headers: { 'Content-Length': String(3 * 1024 * 1024) } })])(
  'rejects unsuccessful, invalid or oversized responses',
  async (response) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

    const result = await updateMetadata(config, new AbortController().signal, 'fiatCurrenciesRates');

    expect(result.failed).toEqual(['fiatCurrenciesRates']);
    expect(result.cache).toEqual({});
  }
);
