// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { metadataRequestTimeoutMs } from './client';
import { OnlineMetadataProvider, useOnlineMetadata } from './context';
import { defaultOnlineConfig, metadataKinds } from './model';
import { readOnlineMetadata, saveOnlineMetadata } from './storage';

let container: HTMLDivElement;
let current: ReturnType<typeof useOnlineMetadata>;
const url = 'https://example.com/all.json';
const config = { ...defaultOnlineConfig(), enabled: true, url };
const data = {
  updatedAtUtc: '2026-12-20 05:36:26',
  fiatCurrencyRates: [{ code: 'EUR', rate: '90' }],
  cryptocurrencyRates: [{ code: 'BTC', rate: '0.0013' }],
  fiatCurrencies: [],
  cryptocurrencies: [],
  assetTypes: [],
  unitTypes: [],
  institutions: [],
};

function Probe() {
  current = useOnlineMetadata();
  return null;
}

async function mount() {
  await act(async () =>
    render(
      <OnlineMetadataProvider>
        <Probe />
      </OnlineMetadataProvider>,
      container
    )
  );
}

async function settle() {
  await vi.waitFor(async () => {
    await act(async () => {});
    expect(current.busy).toBe(false);
  });
}

beforeEach(() => {
  localStorage.clear();
  container = document.createElement('div');
  document.body.append(container);
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('stays offline by default and caches successful updates across mounts', async () => {
  const fetchMock = vi.fn().mockImplementation(async () => new Response(JSON.stringify(data)));
  vi.stubGlobal('fetch', fetchMock);
  await mount();

  expect(fetchMock).not.toHaveBeenCalled();

  await act(async () => {
    expect(current.configure(config)).toBe(true);
  });

  await settle();

  expect(current.rates).toEqual({ EUR: '90', BTC: '0.0013' });
  expect(readOnlineMetadata().cache.fiatCurrencyRates?.data).toEqual({ fiatCurrencyRates: [{ code: 'EUR', rate: '90' }] });
  expect(readOnlineMetadata().cache.fiatCurrencyRates?.updatedAtUtc).toBe(data.updatedAtUtc);

  act(() => render(null, container));
  fetchMock.mockRejectedValue(new TypeError('Offline'));
  await mount();
  await settle();

  expect(current.rates).toEqual({ EUR: '90', BTC: '0.0013' });
  expect(current.failed).toEqual([...metadataKinds]);
});

it('keeps failed caches and other categories when refreshing one category', async () => {
  saveOnlineMetadata({
    config,
    cache: { fiatCurrencyRates: { url, fetchedAt: 1, data: { fiatCurrencyRates: [{ code: 'EUR', rate: '80' }] } } },
  });
  const fetchMock = vi.fn().mockImplementation(async () => new Response(JSON.stringify(data)));
  vi.stubGlobal('fetch', fetchMock);
  await mount();
  await settle();
  const institutions = current.cache.institutions;
  fetchMock.mockRejectedValue(new TypeError('Offline'));

  await act(async () => current.refresh('fiatCurrencyRates'));

  expect(current.rates).toEqual({ EUR: '90', BTC: '0.0013' });
  expect(current.cache.institutions).toBe(institutions);
  expect(current.failed).toEqual(['fiatCurrencyRates']);
  expect(current.notice).toBe('failure');

  fetchMock.mockResolvedValue(new Response(JSON.stringify({ fiatCurrencyRates: [{ code: 'EUR', rate: '95' }] })));
  await act(async () => current.refresh('fiatCurrencyRates'));

  expect(current.rates.EUR).toBe('95');
  expect(current.cache.institutions).toBe(institutions);
  expect(current.failed).toEqual([]);
});

it('ignores late responses after disabling and aborts the request', async () => {
  let resolveResponse: (response: Response) => void = () => {};
  const fetchMock = vi.fn().mockImplementation(
    () =>
      new Promise<Response>((resolve) => {
        resolveResponse = resolve;
      })
  );
  vi.stubGlobal('fetch', fetchMock);
  saveOnlineMetadata({ config, cache: {} });
  await mount();
  const signal: AbortSignal = fetchMock.mock.calls[0][1].signal;

  await act(async () => {
    current.configure({ ...config, enabled: false });
  });
  await act(async () => {
    resolveResponse(new Response(JSON.stringify(data)));
  });

  expect(signal.aborted).toBe(true);
  expect(current.config.enabled).toBe(false);
  expect(current.rates).toEqual({});
  expect(current.cache).toEqual({});
  expect(current.busy).toBe(false);
});

it('does not accept updates or settings when storage fails', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(async () => new Response(JSON.stringify(data)))
  );
  saveOnlineMetadata({ config, cache: {} });
  await mount();
  await settle();
  const storage = localStorage;
  vi.stubGlobal('localStorage', {
    clear: () => storage.clear(),
    setItem: () => {
      throw new Error('Quota');
    },
  });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ ...data, fiatCurrencyRates: [{ code: 'EUR', rate: '99' }] }))));

  await act(async () => current.refresh());

  expect(current.rates.EUR).toBe('90');
  expect(current.storageFailed).toBe(true);

  act(() => {
    expect(current.configure({ ...config, enabled: false })).toBe(false);
  });

  expect(current.config.enabled).toBe(true);
});

it('times out requests and clears transient feedback', async () => {
  vi.useFakeTimers();
  vi.stubGlobal(
    'fetch',
    vi.fn((requestUrl: string, options: RequestInit) => {
      expect(requestUrl).toBe(url);
      return new Promise<Response>((resolve, reject) => {
        if (!options.signal) {
          resolve(new Response('{}'));
          return;
        }
        options.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      });
    })
  );
  saveOnlineMetadata({ config, cache: {} });
  await mount();

  expect(current.busy).toBe(true);

  await act(async () => {
    await vi.advanceTimersByTimeAsync(metadataRequestTimeoutMs);
  });

  expect(current.busy).toBe(false);
  expect(current.failed).toHaveLength(metadataKinds.length);
  expect(current.notice).toBe('failure');

  await act(async () => {
    await vi.advanceTimersByTimeAsync(5000);
  });

  expect(current.notice).toBe('');
});

it('drops a corrupted cache category without discarding settings or other categories', () => {
  saveOnlineMetadata({
    config,
    cache: {
      fiatCurrencyRates: { url, fetchedAt: 1, data: { fiatCurrencyRates: [{ code: 'EUR', rate: 'invalid' }] } },
      institutions: { url, fetchedAt: 1, data: { institutions: [] } },
    },
  });

  const saved = readOnlineMetadata();

  expect(saved.config).toEqual(config);
  expect(saved.cache.fiatCurrencyRates).toBeUndefined();
  expect(saved.cache.institutions?.data).toEqual({ institutions: [] });
});

it('retains downloaded asset and unit types and institutions after reloading storage', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          updatedAtUtc: data.updatedAtUtc,
          assetTypes: [{ id: 'LOAN', unit: 'PERCENT', description: 'Private lending', displayName: { en: 'Loan' }, group: 'OTHER' }],
          unitTypes: [{ id: 'BARREL', displayName: { en: 'Barrel' }, group: 'TANGIBLE' }],
          institutions: [{ id: 'REMOTE', regionCode: 'US', displayName: { en: 'Remote Bank' } }],
        })
      )
    )
  );
  saveOnlineMetadata({ config, cache: {} });

  await mount();
  await settle();

  const saved = readOnlineMetadata();
  expect(current.failed).toEqual([]);
  expect(saved.cache.assetTypes?.data.assetTypes).toEqual(current.data.assetTypes);
  expect(saved.cache.assetTypes?.data.assetTypes?.[0]).toMatchObject({ id: 'LOAN', unit: 'PERCENT', description: 'Private lending' });
  expect(saved.cache.unitTypes?.data.unitTypes?.[0].id).toBe('BARREL');
  expect(saved.cache.institutions?.data.institutions?.[0].id).toBe('REMOTE');
});
