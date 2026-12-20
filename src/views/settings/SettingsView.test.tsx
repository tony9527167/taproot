import { fiatCurrencyCatalog } from '../../models/fiatCurrencyCatalog';
// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SettingsView as RoutedSettingsView } from './SettingsView';
import type { SettingsViewProps } from './settingsTypes';
import { Router } from 'wouter-preact';
import { memoryLocation } from 'wouter-preact/memory-location';
import { messages } from '../../i18n';
import { exportBackup, isMetadataBackup, importBackupDocument, parseBackup } from '../../storage/vaultBackup';
import { resetAllSettings } from '../../resetSettings';

vi.mock('../../resetSettings', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../resetSettings')>();
  return { ...actual, resetAllSettings: vi.fn(actual.resetAllSettings) };
});
vi.mock('../../language', () => ({ useLanguage: () => ({ t: messages.en }) }));
vi.mock('../../storage/vaultBackup', () => ({
  exportBackup: vi.fn(),
  isMetadataBackup: vi.fn(),
  importBackupDocument: vi.fn(),
  parseBackup: vi.fn(),
  MAX_BACKUP_BYTES: 1024,
}));

const saveAssets = vi.fn().mockResolvedValue(true);
let container: HTMLDivElement;
let location = memoryLocation({ path: '/settings' });

function SettingsView(props: SettingsViewProps) {
  return (
    <Router hook={location.hook}>
      <RoutedSettingsView {...props} />
    </Router>
  );
}

beforeEach(() => {
  location = memoryLocation({ path: '/settings' });
  vi.resetAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  vi.mocked(isMetadataBackup).mockReturnValue(false);
  vi.mocked(parseBackup).mockReturnValue({ envelopeVersion: 1, revision: 0, encryption: { name: 'none' }, payload: '{}' });
  saveAssets.mockResolvedValue(true);

  container = document.createElement('div');
  document.body.append(container);

  act(() => render(<SettingsView assets={[]} savingVault={false} saveVaultError="" saveAssets={saveAssets} />, container));
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();

  vi.restoreAllMocks();
});

function password(value: string, index = 0) {
  act(() => {
    const input = container.querySelectorAll<HTMLInputElement>('input[type="password"]')[index];
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

async function click(label: string) {
  await act(async () => {
    Array.from((container.querySelector('dialog') ?? container).querySelectorAll('button'))
      .find((button) => button.textContent === label)!
      .click();
  });
}

function file(name = 'backup.json', text = '{}') {
  act(() => {
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;

    Object.defineProperty(input, 'files', { configurable: true, value: [{ name, size: text.length, text: async () => text }] });
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

it('shows only Data actions until Export opens a cancellable password modal', async () => {
  expect(container.textContent).toContain(messages.en.data);
  expect(container.querySelector('input[type="password"]')).toBeNull();

  await click(messages.en.exportData);

  expect(container.querySelector('dialog')!.open).toBe(true);
  expect(container.querySelectorAll('input[type="password"]')).toHaveLength(1);

  password('secret');
  act(() => {
    container.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
  });

  expect(container.querySelector('dialog')).toBeNull();
  expect(exportBackup).not.toHaveBeenCalled();

  await click(messages.en.exportData);

  expect(container.querySelector<HTMLInputElement>('input[type="password"]')!.value).toBe('');
});

it.each(['', 'password'])('exports with optional password %j', async (value) => {
  vi.mocked(exportBackup).mockResolvedValue('backup');
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:backup');
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

  await click(messages.en.exportData);
  password(value);
  await click(messages.en.exportData);

  expect(exportBackup).toHaveBeenCalledWith([], value, [], [], [], {});
  await vi.waitFor(() => expect(container.querySelector('dialog')).toBeNull());
});

it('imports plaintext without a password, allows cancellation and retries failed saves', async () => {
  vi.mocked(importBackupDocument).mockResolvedValue({ customInstitutions: [], catalogs: {}, assets: [], snapshots: [], customAssetTypes: [] });

  file();
  await vi.waitFor(() => expect(container.textContent).toContain(`${messages.en.assets}:`));

  expect(container.querySelector('input[type="password"]')).toBeNull();
  expect(container.querySelector('input[name="importMode"]')).toBeNull();
  expect(container.textContent).not.toContain(messages.en.restoreConfirmation);
  expect(saveAssets).not.toHaveBeenCalled();

  await click(messages.en.cancel);

  expect(saveAssets).not.toHaveBeenCalled();

  file();
  await vi.waitFor(() => expect(container.textContent).toContain(`${messages.en.assets}:`));

  saveAssets.mockResolvedValueOnce(false);
  await click(messages.en.importData);

  expect(container.textContent).toContain(`${messages.en.assets}:`);
  expect(container.querySelector('[role="alert"]')?.textContent).toContain(messages.en.assetSaveFailed);

  await click(messages.en.importData);
  await vi.waitFor(() => expect(container.querySelector('dialog')).toBeNull());
  expect(container.textContent).not.toContain(messages.en.backupRestored);

  expect(saveAssets).toHaveBeenLastCalledWith([], [], [], false, [], {});
});

it('asks for a password only for encrypted files and retains the prompt on failure', async () => {
  vi.mocked(parseBackup).mockReturnValue({
    envelopeVersion: 1,
    revision: 0,
    encryption: { name: 'AES-GCM', iv: '' },
    kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: '' },
    ciphertext: '',
  });

  vi.mocked(importBackupDocument)
    .mockRejectedValueOnce(new Error('Incorrect password'))
    .mockResolvedValue({ customInstitutions: [], catalogs: {}, assets: [], snapshots: [], customAssetTypes: [] });

  file();
  await vi.waitFor(() => expect(container.querySelector('input[type="password"]')).not.toBeNull());

  password('wrong');
  await click(messages.en.importData);
  await vi.waitFor(() => expect(container.querySelector('[role="alert"]')?.textContent).toContain(messages.en.backupFailed));

  expect(container.querySelector('[role="alert"]')?.textContent).toContain('Incorrect password');
  expect(saveAssets).not.toHaveBeenCalled();

  password('correct');
  await click(messages.en.importData);
  await vi.waitFor(() => expect(container.textContent).toContain(`${messages.en.assets}:`));

  expect(container.querySelector('input[type="password"]')).toBeNull();
});

it('rejects invalid files without saving', async () => {
  vi.mocked(parseBackup).mockImplementation(() => {
    throw new Error('Invalid backup');
  });

  file();
  await vi.waitFor(() => expect(container.querySelector('[role="alert"]')?.textContent).toContain(messages.en.backupFailed));

  expect(saveAssets).not.toHaveBeenCalled();
});

it('exposes the residential region setting and sends changes to the app', async () => {
  const onHomeRegionChange = vi.fn();

  await act(async () => {
    render(
      <SettingsView assets={[]} savingVault={false} saveVaultError="" saveAssets={saveAssets} homeRegion="HK" onHomeRegionChange={onHomeRegionChange} />,
      container
    );
  });

  const row = Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes(messages.en.homeRegion))!;

  expect(row.querySelector('svg')).not.toBeNull();
  expect(row.textContent).toContain('HK');
  expect(row.textContent).toContain('Hong Kong');
  expect(container.querySelector('input[type="search"]')).toBeNull();

  act(() => {
    row.focus();
    row.click();
  });

  expect(container.querySelector('dialog')!.open).toBe(true);

  const selected = container.querySelector('button[aria-pressed="true"]')!;

  expect(selected.querySelector('img')?.getAttribute('src')).toBe('/flags/hk.svg');
  expect(selected.textContent).not.toContain('HK');
  expect(selected.textContent).not.toContain('HKD');

  const input = container.querySelector<HTMLInputElement>('input[type="search"]')!;

  function search(query: string) {
    act(() => {
      input.value = query;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  search('no such region');

  expect(container.textContent).toContain(messages.en.noRegionsFound);

  search('中国');

  expect(container.querySelector('dialog ul')!.textContent).toContain('China');
  expect(onHomeRegionChange).not.toHaveBeenCalled();

  act(() => {
    container.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
  });

  expect(container.querySelector('dialog')).toBeNull();
  expect(document.activeElement).toBe(row);
  expect(onHomeRegionChange).not.toHaveBeenCalled();

  act(() => {
    row.focus();
    row.click();
  });

  const searchInput = container.querySelector<HTMLInputElement>('input[type="search"]')!;

  act(() => {
    searchInput.value = 'jpy';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
  });

  const regions = container.querySelectorAll<HTMLButtonElement>('dialog li button');

  expect(regions).toHaveLength(1);
  expect(regions[0].querySelector('img')?.getAttribute('src')).toBe('/flags/jp.svg');
  expect(regions[0].textContent).toContain('Japan');
  expect(regions[0].textContent).not.toContain('JPY');

  act(() => regions[0].click());

  expect(onHomeRegionChange).toHaveBeenLastCalledWith('JP');
  expect(container.querySelector('dialog')).toBeNull();
});

it('opens a dedicated rates page from Metadata More and restores focus when returning', () => {
  act(() =>
    render(<SettingsView assets={[]} savingVault={false} saveVaultError="" saveAssets={saveAssets} customRates={{}} onSaveRates={() => {}} />, container)
  );
  const metadataEntry = Array.from(container.querySelectorAll('button'))
    .filter((button) => button.textContent === messages.en.more)
    .at(0)!;

  act(() => metadataEntry.click());
  const ratesButton = Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes(messages.en.exchangeRates))!;

  act(() => ratesButton.click());

  expect(container.querySelector('h2')!.textContent).toBe(messages.en.exchangeRates);
  expect(container.textContent).not.toContain(messages.en.exportData);
  expect(container.querySelector('dialog')).toBeNull();

  act(() => container.querySelector<HTMLButtonElement>(`[aria-label="${messages.en.back}"]`)!.click());

  expect(container.querySelector('h2')!.textContent).toBe(messages.en.more);
  expect(document.activeElement?.textContent).toContain(messages.en.exchangeRates);

  act(() => container.querySelector<HTMLButtonElement>(`[aria-label="${messages.en.back}"]`)!.click());

  expect(container.querySelector('h2')!.textContent).toBe(messages.en.settings);
  expect(document.activeElement?.textContent).toBe(metadataEntry.textContent);
});

it('previews custom definitions and restores them with assets only after confirmation', async () => {
  const type = {
    id: '_:LOAN' as const,
    displayGroupRawValue: 'other' as const,
    displayName: 'Family loan',
    displayDescription: '',
    defaultUnitType: 'unit' as const,
  };
  vi.mocked(importBackupDocument).mockResolvedValue({ customInstitutions: [], catalogs: {}, assets: [], snapshots: [], customAssetTypes: [type] });

  file();
  await vi.waitFor(() => expect(container.textContent).toContain(`${messages.en.assets}:`));

  expect(container.querySelector('dialog')!.textContent).toContain(`${messages.en.assetTypes}: 1`);
  expect(saveAssets).not.toHaveBeenCalled();

  await click(messages.en.importData);

  expect(saveAssets).toHaveBeenCalledWith([], [type], [], false, [], {});
});

it('opens asset type management from Metadata and restores entry focus on return', async () => {
  act(() =>
    render(
      <SettingsView assets={[]} savingVault={false} saveVaultError="" saveAssets={saveAssets} customAssetTypes={[]} onSaveAssetTypes={vi.fn()} />,
      container
    )
  );
  const row = Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes(messages.en.assetTypes))!;

  act(() => row.click());

  expect(container.querySelector('h2')!.textContent).toBe(messages.en.assetTypes);

  act(() => container.querySelector<HTMLButtonElement>(`[aria-label="${messages.en.back}"]`)!.click());

  expect(container.querySelector('h2')!.textContent).toBe(messages.en.settings);
  expect(document.activeElement?.textContent).toContain(messages.en.assetTypes);
});

it('exposes the primary currency setting and sends changes to the app', async () => {
  const onPrimaryCurrencyChange = vi.fn();

  await act(async () => {
    render(
      <SettingsView
        assets={[]}
        savingVault={false}
        saveVaultError=""
        saveAssets={saveAssets}
        primaryCurrency="USD"
        onPrimaryCurrencyChange={onPrimaryCurrencyChange}
      />,
      container
    );
  });

  const row = Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes(messages.en.primaryCurrency))!;

  expect(row.textContent).toContain('USD');
  expect(row.textContent).toContain(fiatCurrencyCatalog.USD.displayName.en);
  expect(row.querySelector('img')?.getAttribute('src')).toBe('/flags/us.svg');
  expect(container.querySelector('input[type="search"]')).toBeNull();

  act(() => {
    row.focus();
    row.click();
  });

  expect(container.querySelector('dialog')!.open).toBe(true);
  expect(container.querySelector('dialog')!.textContent).toContain(messages.en.primaryCurrencyHint);

  const searchInput = container.querySelector<HTMLInputElement>('input[type="search"]')!;

  act(() => {
    searchInput.value = 'JPY';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
  });

  const selected = container.querySelector<HTMLButtonElement>('dialog button[aria-pressed="false"]')!;

  expect(selected.textContent).not.toContain('JPY');
  expect(selected.querySelector('img')?.getAttribute('src')).toBe('/flags/jp.svg');
  expect(onPrimaryCurrencyChange).not.toHaveBeenCalled();

  act(() => selected.click());

  expect(onPrimaryCurrencyChange).toHaveBeenCalledWith('JPY');
  expect(container.querySelector('dialog')).toBeNull();
  expect(document.activeElement).toBe(row);
});

it('edits automatic snapshot frequency in a modal and saves only on confirmation', async () => {
  const change = vi.fn();
  act(() =>
    render(
      <SettingsView
        assets={[]}
        savingVault={false}
        saveVaultError=""
        saveAssets={saveAssets}
        onPrimaryCurrencyChange={vi.fn()}
        onSnapshotIntervalChange={change}
        onSnapshotCycleDayChange={vi.fn()}
        onClearHistory={vi.fn()}
      />,
      container
    )
  );
  await act(async () => {
    Array.from(container.querySelectorAll('button'))
      .find((button) => button.textContent?.includes(messages.en.autoSnapshots))!
      .click();
  });
  await act(async () => {
    Array.from(container.querySelectorAll('button'))
      .find((button) => button.textContent?.includes(messages.en.snapshotFrequency))!
      .click();
  });
  const select = container.querySelector<HTMLSelectElement>('dialog select')!;
  expect(select.value).toBe('off');

  select.value = 'quarterly';
  act(() => {
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });

  expect(change).not.toHaveBeenCalled();

  await click(messages.en.save);

  expect(change).toHaveBeenCalledWith('quarterly');
});

it('opens More from Data, disables removal for an empty vault, and restores focus on return', async () => {
  const entry = Array.from(container.querySelectorAll('button'))
    .filter((button) => button.textContent === messages.en.more)
    .at(-1)!;

  await act(async () => entry.click());

  const remove = Array.from(container.querySelectorAll('button')).find((button) => button.textContent === messages.en.removeAllAssets)!;
  expect(remove.disabled).toBe(true);
  expect(saveAssets).not.toHaveBeenCalled();

  act(() => container.querySelector<HTMLButtonElement>(`[aria-label="${messages.en.back}"]`)!.click());

  expect(document.activeElement?.textContent).toBe(entry.textContent);
});

it('keeps the metadata and data More lists distinct', async () => {
  act(() =>
    render(
      <SettingsView
        assets={[]}
        savingVault={false}
        saveVaultError=""
        saveAssets={saveAssets}
        onSaveUnits={vi.fn()}
        onSaveCryptocurrencies={vi.fn()}
        onSaveRates={vi.fn()}
      />,
      container
    )
  );
  const moreButtons = () => Array.from(container.querySelectorAll('button')).filter((button) => button.textContent === messages.en.more);
  const has = (label: string) => Array.from(container.querySelectorAll('button')).some((button) => button.textContent?.includes(label));

  await act(async () => moreButtons().at(0)!.click());

  expect(container.querySelector('h2')!.textContent).toBe(messages.en.more);
  expect(has(messages.en.unitTypes)).toBe(true);
  expect(has(messages.en.fiatCurrencies)).toBe(true);
  expect(has(messages.en.cryptocurrencies)).toBe(true);
  expect(has(messages.en.exchangeRates)).toBe(true);
  expect(has(messages.en.regionFlags)).toBe(false);
  expect(has(messages.en.cryptoIcons)).toBe(false);
  expect(has(messages.en.removeAllAssets)).toBe(false);
  expect(has(messages.en.resetAllSettings)).toBe(false);
  expect(has(messages.en.assetTypes)).toBe(false);
  expect(has(messages.en.institutions)).toBe(false);

  act(() => container.querySelector<HTMLButtonElement>(`[aria-label="${messages.en.back}"]`)!.click());
  await act(async () => moreButtons().at(-1)!.click());

  const dataItems = Array.from(container.querySelectorAll('button'))
    .map((button) => button.textContent ?? '')
    .filter((text) => text.length > 0);

  expect(dataItems).toEqual([messages.en.removeAllAssets, messages.en.resetAllSettings]);
});

it('confirms removal and shows automatically hidden results without acknowledgment', async () => {
  const asset = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    type: 'cash' as const,
    value: 12345n,
    currency: 'USD' as const,
    currencyScale: 2,
    quantity: 1n,
    quantityScale: 0,
    unitType: 'unit' as const,
    symbol: '',
    note: '',
  };
  act(() => render(<SettingsView assets={[asset]} savingVault={false} saveVaultError="Disk full" saveAssets={saveAssets} />, container));

  const dataEntry = Array.from(container.querySelectorAll('button'))
    .filter((button) => button.textContent === messages.en.more)
    .at(-1)!;
  await act(async () => dataEntry.click());
  await click(messages.en.removeAllAssets);

  expect(container.querySelector('dialog')!.textContent).toContain(messages.en.cannotUndo);
  expect(document.activeElement?.textContent).toBe(messages.en.cancel);
  expect(saveAssets).not.toHaveBeenCalled();

  await click(messages.en.cancel);

  expect(container.querySelector('dialog')).toBeNull();
  expect(document.activeElement?.textContent).toBe(messages.en.removeAllAssets);
  expect(saveAssets).not.toHaveBeenCalled();

  await click(messages.en.removeAllAssets);
  saveAssets.mockResolvedValueOnce(false);
  await click(messages.en.confirm);

  expect(container.querySelector('dialog')).toBeNull();
  expect(container.querySelector('[role="alert"]')!.textContent).toContain('Disk full');
  expect(saveAssets).toHaveBeenLastCalledWith([], [], [], false, [], {});

  await click(messages.en.removeAllAssets);
  vi.useFakeTimers();
  await click(messages.en.confirm);

  expect(container.querySelector('dialog')).toBeNull();
  expect(container.querySelector('[role="status"]')!.textContent).toContain(messages.en.assetsRemoved.replace('{count}', '1'));
  expect(saveAssets).toHaveBeenLastCalledWith([], [], [], false, [], {});

  act(() => {
    vi.advanceTimersByTime(5000);
  });
  vi.useRealTimers();

  expect(container.querySelector('[role="status"]')).toBeNull();

  expect(container.querySelector('dialog')).toBeNull();
});

it('resets all settings after confirmation and reloads to apply defaults', async () => {
  localStorage.setItem('taproot.primaryCurrency', 'EUR');
  localStorage.setItem('taproot.theme', 'dark');
  localStorage.setItem('unrelated.key', 'keep');
  const reload = vi.spyOn(window.location, 'reload').mockImplementation(() => {});

  const dataEntry = Array.from(container.querySelectorAll('button'))
    .filter((button) => button.textContent === messages.en.more)
    .at(-1)!;
  await act(async () => dataEntry.click());

  await click(messages.en.resetAllSettings);

  expect(container.querySelector('dialog')!.textContent).toContain(messages.en.cannotUndo);
  expect(document.activeElement?.textContent).toBe(messages.en.cancel);

  await click(messages.en.cancel);

  expect(container.querySelector('dialog')).toBeNull();
  expect(document.activeElement?.textContent).toBe(messages.en.resetAllSettings);
  expect(reload).not.toHaveBeenCalled();

  await click(messages.en.resetAllSettings);
  await click(messages.en.confirm);

  expect(localStorage.getItem('taproot.primaryCurrency')).toBeNull();
  expect(localStorage.getItem('taproot.theme')).toBeNull();
  expect(localStorage.length).toBe(0);
  expect(sessionStorage.getItem('taproot.settingsResetNotice')).toBe('1');
  expect(reload).toHaveBeenCalledOnce();
});

it('shows a one-shot confirmation after settings were reset', async () => {
  vi.useFakeTimers();
  sessionStorage.setItem('taproot.settingsResetNotice', '1');

  const dataEntry = Array.from(container.querySelectorAll('button'))
    .filter((button) => button.textContent === messages.en.more)
    .at(-1)!;
  await act(async () => dataEntry.click());

  expect(container.querySelector('[role="status"]')!.textContent).toContain(messages.en.metadataSaved);
  expect(sessionStorage.getItem('taproot.settingsResetNotice')).toBeNull();

  act(() => {
    vi.advanceTimersByTime(5000);
  });
  vi.useRealTimers();

  expect(container.querySelector('[role="status"]')).toBeNull();
});

it('shows the specific reason when resetting settings fails', async () => {
  vi.mocked(resetAllSettings).mockImplementationOnce(() => {
    throw new Error('Storage blocked');
  });
  const reload = vi.spyOn(window.location, 'reload').mockImplementation(() => {});

  const dataEntry = Array.from(container.querySelectorAll('button'))
    .filter((button) => button.textContent === messages.en.more)
    .at(-1)!;
  await act(async () => dataEntry.click());

  await click(messages.en.resetAllSettings);
  await click(messages.en.confirm);

  expect(container.querySelector('dialog')).toBeNull();
  expect(container.querySelector('[role="alert"]')!.textContent).toContain('Storage blocked');
  expect(reload).not.toHaveBeenCalled();
});

it('previews a CSV import without asking for a password and saves only after confirmation', async () => {
  const { exportAssetCsv } = await import('../../storage/assetCsv');
  const asset = {
    id: '11111111-1111-4111-8111-111111111111',
    type: 'cash' as const,
    currency: 'USD' as const,
    currencyScale: 2,
    value: 100n,
    quantity: 1n,
    quantityScale: 0,
    unitType: 'unit' as const,
    symbol: '',
    note: '',
    accountName: '',
  };

  file('assets.csv', exportAssetCsv([asset]));
  await vi.waitFor(() => expect(container.textContent).toContain(`${messages.en.assets}:`));

  expect(container.querySelector('input[type="password"]')).toBeNull();
  expect(container.querySelector('input[name="importMode"]')).toBeNull();
  expect(container.textContent).not.toContain(messages.en.restoreConfirmation);
  expect(saveAssets).not.toHaveBeenCalled();

  await click(messages.en.importData);

  expect(saveAssets.mock.lastCall![0]).toEqual([asset]);
});

it('exports CSV without encryption even after entering a JSON password', async () => {
  const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:backup');
  let filename = '';
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    filename = this.download;
  });

  await click(messages.en.exportData);
  password('secret');

  act(() => {
    container.querySelector<HTMLInputElement>('input[value="csv"]')!.click();
  });

  expect(container.querySelector('input[type="password"]')).toBeNull();
  expect(container.textContent).toContain(messages.en.csvBackupHint);

  await click(messages.en.exportData);

  const blob = createObjectURL.mock.calls[0]![0] as Blob;
  expect(blob.type).toBe('text/csv;charset=utf-8');
  expect(await blob.text()).toContain('account.id,account.displayName,');
  expect(filename).toMatch(/\.csv$/);
  expect(exportBackup).not.toHaveBeenCalled();
  expect(container.querySelector('dialog')).toBeNull();
});

it('offers only JSON and CSV and restores optional encryption when switching back to JSON', async () => {
  await click(messages.en.exportData);

  expect(Array.from(container.querySelectorAll<HTMLInputElement>('input[name="exportFormat"]'), (input) => input.value)).toEqual(['json', 'csv']);
  expect(container.querySelector<HTMLInputElement>('input[type="file"]')!.accept).toBe('.json,.csv,application/json,text/csv');

  act(() => container.querySelector<HTMLInputElement>('input[value="csv"]')!.click());
  expect(container.querySelector('input[type="password"]')).toBeNull();

  act(() => container.querySelector<HTMLInputElement>('input[value="json"]')!.click());
  expect(container.querySelector<HTMLInputElement>('input[type="password"]')!.required).toBe(false);
  expect(container.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(false);
});

it('rejects unsupported import formats without changing saved data', async () => {
  file('backup.tdf');

  await vi.waitFor(() => expect(container.textContent).toContain(messages.en.backupFailed));

  expect(importBackupDocument).not.toHaveBeenCalled();
  expect(saveAssets).not.toHaveBeenCalled();
  expect(container.querySelector('dialog')).toBeNull();
});

it('previews merge counts, preserves unrelated assets and keeps failed imports retryable', async () => {
  const asset = {
    id: '11111111-1111-4111-8111-111111111111',
    type: 'cash' as const,
    currency: 'USD' as const,
    currencyScale: 2,
    value: 100n,
    quantity: 1n,
    quantityScale: 0,
    unitType: 'unit' as const,
    symbol: '',
    note: 'Current',
  };
  const unrelated = { ...asset, id: '22222222-2222-4222-8222-222222222222' };
  const incoming = { ...asset, value: 200n, note: 'Incoming' };
  act(() => render(<SettingsView assets={[asset, unrelated]} savingVault={false} saveVaultError="" saveAssets={saveAssets} />, container));
  vi.mocked(importBackupDocument).mockResolvedValue({ customInstitutions: [], catalogs: {}, assets: [incoming], customAssetTypes: [], snapshots: [] });
  file();
  await vi.waitFor(() => expect(container.textContent).toContain(messages.en.restoreConfirmation));

  act(() => {
    container.querySelector<HTMLInputElement>('input[name="importMode"][value="merge"]')!.click();
  });

  expect(container.textContent).toContain(messages.en.mergeHint);
  expect(container.textContent).toContain(`${messages.en.updatedAssets}: 1`);
  expect(saveAssets).not.toHaveBeenCalled();
  saveAssets.mockResolvedValueOnce(false);

  await click(messages.en.merge);

  expect(container.querySelector('dialog')).not.toBeNull();

  await click(messages.en.merge);

  expect(saveAssets.mock.lastCall![0]).toEqual([incoming, unrelated]);
  expect(container.querySelector('dialog')).toBeNull();
});

it('opens cryptocurrency management from Metadata More and restores focus on return', async () => {
  act(() => render(<SettingsView assets={[]} savingVault={false} saveVaultError="" saveAssets={saveAssets} onSaveCryptocurrencies={vi.fn()} />, container));
  const metadataEntry = Array.from(container.querySelectorAll('button'))
    .filter((button) => button.textContent === messages.en.more)
    .at(0)!;

  await act(async () => metadataEntry.click());
  const entry = Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes(messages.en.cryptocurrencies))!;

  await act(async () => entry.click());

  expect(container.querySelector('h2')?.textContent).toBe(messages.en.cryptocurrencies);
  expect(container.querySelector('input[type="search"]')).not.toBeNull();

  await act(async () => container.querySelector<HTMLButtonElement>(`button[aria-label="${messages.en.back}"]`)!.click());

  expect(container.querySelector('h2')?.textContent).toBe(messages.en.more);
  expect(document.activeElement?.textContent).toContain(messages.en.cryptocurrencies);

  await act(async () => container.querySelector<HTMLButtonElement>(`button[aria-label="${messages.en.back}"]`)!.click());

  expect(container.querySelector('h2')?.textContent).toBe(messages.en.settings);
  expect(document.activeElement?.textContent).toBe(metadataEntry.textContent);
});

it('browses fiat aliases and precision without changing the selected currency', async () => {
  const change = vi.fn();
  act(() => render(<SettingsView assets={[]} savingVault={false} saveVaultError="" saveAssets={saveAssets} onPrimaryCurrencyChange={change} />, container));

  await act(async () =>
    Array.from(container.querySelectorAll('button'))
      .filter((button) => button.textContent === messages.en.more)
      .at(0)!
      .click()
  );
  await act(async () =>
    Array.from(container.querySelectorAll('button'))
      .find((button) => button.textContent?.includes(messages.en.fiatCurrencies))!
      .click()
  );
  const search = container.querySelector<HTMLInputElement>('input[type="search"]')!;
  act(() => {
    search.value = '港幣';
    search.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const row = container.querySelector<HTMLButtonElement>('li button')!;

  expect(container.querySelectorAll('li')).toHaveLength(1);
  expect(row.textContent).toContain(fiatCurrencyCatalog.HKD.displayName.en);

  row.focus();
  await act(async () => row.click());

  expect(container.querySelector('dialog dl')?.textContent).toContain('HKD');
  expect(container.querySelector('dialog dl')?.textContent).toContain(messages.en.fiatDecimalPlaces);
  expect(container.querySelector('dialog button[type="submit"]')).toBeNull();

  await click(messages.en.close);

  expect(search.value).toBe('港幣');
  expect(document.activeElement).toBe(row);
  expect(change).not.toHaveBeenCalled();
  expect(saveAssets).not.toHaveBeenCalled();
});

it('imports companion metadata as a merge without offering asset replacement', async () => {
  const asset = {
    id: '11111111-1111-4111-8111-111111111111',
    type: 'cash' as const,
    currency: 'USD' as const,
    currencyScale: 2,
    value: 123n,
    quantity: 1n,
    quantityScale: 0,
    unitType: 'unit' as const,
    symbol: '',
    note: '',
  };
  const catalogs = { exchangeRates: { EUR: '85.12345678901234567890' } };
  act(() => render(<SettingsView assets={[asset]} savingVault={false} saveVaultError="" saveAssets={saveAssets} />, container));
  vi.mocked(isMetadataBackup).mockReturnValue(true);
  vi.mocked(importBackupDocument).mockResolvedValue({ customInstitutions: [], assets: [], customAssetTypes: [], snapshots: [], catalogs });

  file();
  await vi.waitFor(() => expect(container.textContent).toContain(messages.en.metadataRestoreHint));

  expect(container.querySelector('input[name="importMode"]')).toBeNull();
  expect(saveAssets).not.toHaveBeenCalled();

  await click(messages.en.merge);

  expect(saveAssets.mock.lastCall![0]).toEqual([asset]);
  expect(saveAssets.mock.lastCall![5].exchangeRates).toEqual(catalogs.exchangeRates);
});

it('allows removal when only snapshots remain', async () => {
  act(() =>
    render(
      <SettingsView assets={[]} snapshots={[{ at: 1, total: '12.00', currency: 'USD' }]} savingVault={false} saveVaultError="" saveAssets={saveAssets} />,
      container
    )
  );

  const dataEntry = Array.from(container.querySelectorAll('button'))
    .filter((button) => button.textContent === messages.en.more)
    .at(-1)!;
  await act(async () => dataEntry.click());

  const remove = Array.from(container.querySelectorAll('button')).find((button) => button.textContent === messages.en.removeAllAssets)!;
  expect(remove.disabled).toBe(false);

  await click(messages.en.removeAllAssets);
  await click(messages.en.confirm);

  expect(saveAssets).toHaveBeenCalledWith([], [], [], false, [], {});
  expect(container.querySelector('dialog')).toBeNull();
});

it('allows clearing custom metadata when no assets or snapshots remain', async () => {
  act(() =>
    render(<SettingsView assets={[]} catalogs={{ exchangeRates: { EUR: '1.25' } }} savingVault={false} saveVaultError="" saveAssets={saveAssets} />, container)
  );

  const dataEntry = Array.from(container.querySelectorAll('button'))
    .filter((button) => button.textContent === messages.en.more)
    .at(-1)!;
  await act(async () => dataEntry.click());

  const remove = Array.from(container.querySelectorAll('button')).find((button) => button.textContent === messages.en.removeAllAssets)!;
  expect(remove.disabled).toBe(false);

  await click(messages.en.removeAllAssets);
  await click(messages.en.confirm);

  expect(saveAssets).toHaveBeenCalledWith([], [], [], false, [], {});
  expect(container.querySelector('dialog')).toBeNull();
});
