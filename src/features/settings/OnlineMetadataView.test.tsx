// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Router } from 'wouter-preact';
import { memoryLocation } from 'wouter-preact/memory-location';

import { messages } from '@/i18n/i18n';
import { LanguageProvider } from '@/i18n/language';
import { OnlineMetadataProvider } from '@/onlineMetadata/context';
import { defaultOnlineConfig, metadataKinds } from '@/onlineMetadata/model';
import { readOnlineMetadata, saveOnlineMetadata } from '@/onlineMetadata/storage';
import { SettingsView } from './SettingsView';

const t = messages.en;
const url = 'https://example.com/all.json';
const data = {
  updatedAtUtc: '2026-12-20 05:36:26',
  fiatCurrencyRates: [{ code: 'EUR', rate: '91' }],
  cryptocurrencyRates: [{ code: 'BTC', rate: '0.0013' }],
  fiatCurrencies: [{ code: '_:FIAT', displayName: { en: 'Example Fiat' }, minorUnit: 2, rate: '250' }],
  institutions: [{ id: 'REMOTE', displayName: { en: 'Remote Bank', 'zh-CN': '远程银行' }, regionCode: 'US' }],
  cryptocurrencies: [{ code: '_:EXAMPLE', displayName: { en: 'Example Coin' }, decimals: 8, rate: '250' }],
  assetTypes: [{ id: 'LOAN', group: 'other', displayName: { en: 'Private loan', 'zh-CN': '私人贷款' } }],
  unitTypes: [{ id: 'BARREL', group: 'tangible', displayName: { en: 'Barrel', 'zh-CN': '桶' } }],
};
let container: HTMLDivElement;
let location = memoryLocation({ path: '/settings', record: true });
const save = vi.fn().mockResolvedValue(true);

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('taproot.language', 'en');
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(async () => new Response(JSON.stringify(data)))
  );
  container = document.createElement('div');
  document.body.append(container);
  location = memoryLocation({ path: '/settings', record: true });
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

async function mount(path = '/settings', online = false) {
  location = memoryLocation({ path, record: true });
  if (online) {
    const config = { ...defaultOnlineConfig(), enabled: true, url };
    saveOnlineMetadata({ config, cache: Object.fromEntries(metadataKinds.map((kind) => [kind, { url, fetchedAt: 1, data: { [kind]: data[kind] } }])) });
  }
  await act(async () =>
    render(
      <LanguageProvider>
        <OnlineMetadataProvider>
          <Router hook={location.hook}>
            <SettingsView
              assets={[]}
              savingVault={false}
              saveVaultError=""
              saveAssets={save}
              onSaveInstitutions={save}
              onSaveCryptocurrencies={save}
              onSaveAssetTypes={save}
              onSaveUnitTypes={save}
            />
          </Router>
        </OnlineMetadataProvider>
      </LanguageProvider>,
      container
    )
  );
}

async function click(label: string) {
  const button = [...(container.querySelector('dialog') ?? container).querySelectorAll('button')].find(
    (item) => item.textContent?.trim() === label || item.querySelector('span.block')?.textContent === label || item.getAttribute('aria-label') === label
  );
  expect(button, label).toBeDefined();
  await act(async () => {
    button!.focus();
    button!.click();
  });
}

function inputUrl(value: string) {
  act(() => {
    const input = container.querySelector<HTMLInputElement>('input[type="url"]')!;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

async function submit() {
  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
}

it('links the metadata format description beneath the cache priority note', async () => {
  await mount('/settings/online-metadata');

  const link = container.querySelector<HTMLAnchorElement>('a[target="_blank"]');

  expect(link?.textContent?.trim()).toBe(t.metadataFormatDescription);
  expect(link?.getAttribute('href')).toBe('https://github.com/tony9527167/taproot/blob/master/docs/online-metadata.md');
  expect(link?.parentElement?.previousElementSibling?.textContent).toBe(t.metadataPriority);
});

it('adds the online switch under fiat decimals and saves a source through a focused modal', async () => {
  await mount();
  const toggles = container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');

  expect(toggles).toHaveLength(2);
  expect(toggles[1].closest('label')?.textContent).toContain(t.useOnlineMetadata);
  expect(toggles[1].checked).toBe(false);

  await act(async () => {
    toggles[1].checked = true;
    toggles[1].dispatchEvent(new Event('change', { bubbles: true }));
  });
  await click(t.onlineMetadata);

  expect(location.history?.at(-1)).toBe('/settings/online-metadata');

  await click(t.allMetadata);
  inputUrl(url);
  await submit();

  expect(container.querySelector('dialog')).toBeNull();
  expect(readOnlineMetadata().config.url).toBe(url);
  expect(document.activeElement?.textContent).toContain(t.allMetadata);
  expect(fetch).toHaveBeenCalledWith(url, expect.anything());

  await click(t.back);

  expect(document.activeElement?.textContent).toContain(t.onlineMetadata);
});

it('keeps invalid and canceled source drafts out of saved settings and supports category refresh', async () => {
  await mount('/settings/online-metadata', true);
  await click(t.fiatCurrencyRates);
  inputUrl('http://example.com/rates.json');
  await submit();

  expect(container.querySelector('[role="alert"]')?.textContent).toContain(t.metadataInvalidUrl);
  expect(readOnlineMetadata().config.sources.fiatCurrencyRates.url).toBe('');

  await click(t.cancel);
  await click(t.fiatCurrencyRates);
  inputUrl('https://example.com/rates.json');
  await submit();

  expect(readOnlineMetadata().config.sources.fiatCurrencyRates.url).toBe('https://example.com/rates.json');

  await vi.waitFor(async () => {
    await act(async () => {});
    expect(container.querySelector<HTMLButtonElement>(`[aria-label="${t.metadataUpdate}: ${t.fiatCurrencyRates}"]`)?.disabled).toBe(false);
  });
  vi.mocked(fetch).mockClear();
  await act(async () => container.querySelector<HTMLButtonElement>(`[aria-label="${t.metadataUpdate}: ${t.fiatCurrencyRates}"]`)!.click());

  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledWith('https://example.com/rates.json', expect.anything());
});

it('shows remote custom-format institutions as read-only with their source', async () => {
  await mount('/settings/institutions', true);
  await click(`${t.other} - Remote Bank`);

  const dialog = container.querySelector('dialog')!;
  expect(dialog.textContent).toContain(t.metadataReadOnly);
  expect(dialog.textContent).toContain(url);
  expect([...dialog.querySelectorAll('button')].some((button) => button.textContent === t.save || button.textContent === t.delete)).toBe(false);
});

it('shows online cryptocurrencies as read-only and keeps manual save callbacks untouched', async () => {
  await mount('/settings/cryptocurrencies', true);
  await click('Example Coin');

  const dialog = container.querySelector('dialog')!;
  expect(dialog.textContent).toContain(t.metadataReadOnly);
  expect(dialog.textContent).toContain('_:EXAMPLE');
  expect(dialog.querySelector('input')).toBeNull();
  expect(save).not.toHaveBeenCalled();
});

it('shows online assets types and unit types as read-only with their source', async () => {
  await mount('/settings/asset-types', true);
  await click('Private loan');

  const typeDialog = container.querySelector('dialog')!;
  expect(typeDialog.textContent).toContain(t.metadataReadOnly);
  expect(typeDialog.textContent).toContain('LOAN');
  expect(typeDialog.textContent).toContain(url);
  expect(typeDialog.querySelector('input')).toBeNull();
  expect(save).not.toHaveBeenCalled();

  act(() => render(null, container));
  await mount('/settings/unit-types', true);
  await click('Barrel');

  const unitDialog = container.querySelector('dialog')!;
  expect(unitDialog.textContent).toContain(t.metadataReadOnly);
  expect(unitDialog.textContent).toContain('BARREL');
  expect(unitDialog.textContent).toContain(url);
  expect(unitDialog.querySelector('input')).toBeNull();
  expect(save).not.toHaveBeenCalled();
});

it.each([
  { path: '/settings/institutions', label: `${t.other} - Remote Bank` },
  { path: '/settings/cryptocurrencies', label: 'Example Coin' },
  { path: '/settings/asset-types', label: 'Private loan' },
  { path: '/settings/unit-types', label: 'Barrel' },
])('keeps an open online detail read-only when a pending update removes it: $path', async ({ path, label }) => {
  let finish: (response: Response) => void = () => {};
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          finish = resolve;
        })
    )
  );
  await mount(path, true);
  await click(label);

  await act(async () => {
    finish(
      new Response(
        JSON.stringify({
          fiatCurrencyRates: [],
          cryptocurrencyRates: [],
          fiatCurrencies: [],
          cryptocurrencies: [],
          assetTypes: [],
          unitTypes: [],
          institutions: [],
        })
      )
    );
  });
  await vi.waitFor(async () => {
    await act(async () => {});
    expect([...container.querySelectorAll('ul button')].some((button) => button.textContent?.includes(label))).toBe(false);
  });

  expect(container.querySelector('dialog')?.textContent).toContain(t.metadataReadOnly);
  expect(container.querySelector('dialog input')).toBeNull();
  expect(save).not.toHaveBeenCalled();
});
it('shows shared-feed validation errors beside only the malformed category', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(
      async () =>
        new Response(
          JSON.stringify({
            updatedAtUtc: data.updatedAtUtc,
            assetTypes: [{ id: 'LOAN' }],
            fiatCurrencyRates: data.fiatCurrencyRates,
          })
        )
    )
  );

  await mount('/settings/online-metadata', true);
  await vi.waitFor(async () => {
    await act(async () => {});
    expect(container.querySelector('button[aria-label="Update now: Asset types"]')?.parentElement?.querySelector('[role="alert"]')?.textContent).toBe(
      t.metadataUpdateFailed
    );
  });

  const rateButton = container.querySelector(`[aria-label="${t.metadataUpdate}: ${t.fiatCurrencyRates}"]`);
  expect(rateButton?.parentElement?.querySelector('[role="alert"]')).toBeNull();
  expect(readOnlineMetadata().cache.fiatCurrencyRates?.data.fiatCurrencyRates).toEqual(data.fiatCurrencyRates);
});
