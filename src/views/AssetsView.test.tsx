// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AssetsView } from './AssetsView';
import { messages } from '../i18n';
import { useVault } from '../useVault';
import { loadVaultEnvelope } from '../storage/vaultRepository';
import { readPlainVaultAssets } from '../storage/vaultEnvelope';

vi.mock('../language', () => ({ useLanguage: () => ({ t: messages.en }) }));

let container: HTMLDivElement;
const saveAssets = vi.fn<Parameters<typeof AssetsView>[0]['saveAssets']>();

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('indexedDB', new IDBFactory());

  container = document.createElement('div');
  document.body.append(container);
  saveAssets.mockResolvedValue(true);
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();

  vi.unstubAllGlobals();
});

async function draw() {
  await act(async () => {
    render(<AssetsView assets={[]} savingVault={false} saveVaultError="" saveAssets={saveAssets} />, container);
  });

  act(() => container.querySelector<HTMLButtonElement>('button')!.click());
}

function fill(amount: string, note = 'Savings') {
  act(() => {
    const input = container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!;
    input.value = amount;
    input.dispatchEvent(new Event('input', { bubbles: true }));

    const textarea = container.querySelector('textarea')!;
    textarea.value = note;
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

async function submit() {
  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
}

describe('cash asset entry', () => {
  it('opens the form immediately when requested from Overview', async () => {
    await act(async () => {
      render(<AssetsView assets={[]} savingVault={false} saveVaultError="" saveAssets={saveAssets} initiallyEditing />, container);
    });

    expect(container.querySelector('form')).not.toBeNull();
  });

  it('uses the region currency when opened directly from Overview and resets new drafts to it', async () => {
    await act(async () => {
      render(<AssetsView assets={[]} savingVault={false} saveVaultError="" saveAssets={saveAssets} initiallyEditing newAssetCurrency="JPY" />, container);
    });

    expect(container.querySelector<HTMLInputElement>('[role="combobox"]')!.value).toBe('JPY');

    fill('123');
    await submit();

    expect(saveAssets.mock.lastCall![0][0]).toMatchObject({ currency: 'JPY', currencyScale: 0, value: 123n });

    act(() => container.querySelector<HTMLButtonElement>('button')!.click());

    expect(container.querySelector<HTMLInputElement>('[role="combobox"]')!.value).toBe('JPY');
  });

  it('groups assets by currency with exact subtotals and preserves detail actions', async () => {
    await draw();
    fill('123.45');
    await submit();

    const original = saveAssets.mock.lastCall![0][0];
    const yen = { ...original, id: 'yen', currency: 'JPY' as const, currencyScale: 0, value: 100n };
    const fractional = { ...original, id: 'fractional', currencyScale: 3, value: 5n };

    await act(async () => {
      render(<AssetsView assets={[original, yen, fractional]} savingVault={false} saveVaultError="" saveAssets={saveAssets} />, container);
    });

    const grouping = container.querySelector('[role="group"]')!;
    const buttons = grouping.querySelectorAll('button');

    expect(grouping.getAttribute('aria-label')).toBe(messages.en.groupBy);
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    expect(buttons[1].getAttribute('aria-pressed')).toBe('false');

    act(() => buttons[1].click());

    expect(buttons[0].getAttribute('aria-pressed')).toBe('false');
    expect(buttons[1].getAttribute('aria-pressed')).toBe('true');

    expect(container.querySelectorAll('ul')).toHaveLength(2);
    expect(container.querySelector('ul[aria-label="USD"]')!.querySelectorAll('li')).toHaveLength(2);
    expect(container.textContent).toContain('123.455 USD');
    expect(container.textContent).toContain('100 JPY');

    act(() => container.querySelector<HTMLButtonElement>('ul[aria-label="JPY"] li button')!.click());

    expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe('100');
    expect(container.querySelector<HTMLInputElement>('[role="combobox"]')!.value).toBe('JPY');

    act(() => container.querySelector<HTMLButtonElement>(`button[aria-label="${messages.en.deleteAsset}"]`)!.click());
    await act(async () => container.querySelector<HTMLButtonElement>('dialog .btn-error')!.click());

    expect(saveAssets).toHaveBeenLastCalledWith([original, fractional]);

    act(() => buttons[0].click());

    expect(container.querySelectorAll('ul')).toHaveLength(1);
  });

  it('opens a labeled modal and closes it with Escape', async () => {
    await draw();

    const dialog = container.querySelector('dialog')!;

    expect(dialog.open).toBe(true);
    expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)?.textContent).toBe(messages.en.addAsset);

    act(() => {
      dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    });

    expect(container.querySelector('dialog')).toBeNull();
    expect(saveAssets).not.toHaveBeenCalled();
  });

  it('keeps the modal open when Escape is pressed during saving', async () => {
    await act(async () => {
      render(<AssetsView assets={[]} savingVault={true} saveVaultError="" saveAssets={saveAssets} initiallyEditing />, container);
    });

    const dialog = container.querySelector('dialog')!;

    act(() => {
      dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    });

    expect(dialog.open).toBe(true);
    expect(container.querySelector('fieldset')!.disabled).toBe(true);
  });

  it('saves exact USD values and clears the form only on success', async () => {
    await draw();
    fill('90071992547409.93');

    await submit();

    expect(saveAssets).toHaveBeenCalledTimes(1);
    expect(saveAssets.mock.calls[0][0][0]).toMatchObject({
      type: 'cash',
      value: 9007199254740993n,
      currency: 'USD',
      currencyScale: 2,
      quantity: 1n,
      note: 'Savings',
    });

    expect(container.querySelector('form')).toBeNull();
    expect(container.textContent).toContain(messages.en.assetSaved);
  });

  it.each([
    ['EUR', '123.45', 12345n, 2],
    ['JPY', '123', 123n, 0],
    ['KWD', '123.456', 123456n, 3],
  ] as const)('creates %s assets with currency precision', async (currency, amount, value, currencyScale) => {
    await draw();

    act(() => {
      const select = container.querySelector<HTMLInputElement>('[role="combobox"]')!;
      select.value = currency;
      select.dispatchEvent(new Event('input', { bubbles: true }));
    });

    act(() => {
      container.querySelector('[role="combobox"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });

    fill(amount);
    await submit();

    expect(saveAssets.mock.lastCall![0][0]).toMatchObject({ currency, currencyScale, value });
  });

  it('searches currency names, handles no matches and selects with the keyboard', async () => {
    await draw();

    const input = container.querySelector<HTMLInputElement>('[role="combobox"]')!;

    function search(query: string) {
      act(() => {
        input.value = query;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    }

    search('no such currency');

    expect(container.querySelector('[role="listbox"]')!.textContent).toContain(messages.en.noCurrenciesFound);

    search('japanese');

    expect(container.querySelectorAll('[role="option"]')).toHaveLength(1);

    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    });

    expect(input.value).toBe('JPY');
    expect(saveAssets).not.toHaveBeenCalled();

    search('EUR');
    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    });

    expect(container.querySelector('dialog')).not.toBeNull();
    expect(input.value).toBe('JPY');

    search('USD');
    act(() => container.querySelector<HTMLElement>('[role="option"]')!.click());

    expect(input.value).toBe('USD');
    expect(container.querySelector('[role="listbox"]')).toBeNull();

    fill('12.34');
    await submit();

    expect(saveAssets.mock.lastCall![0][0]).toMatchObject({ currency: 'USD', value: 1234n });
  });

  it('rejects excess precision after changing currency without rounding the draft', async () => {
    await draw();
    fill('123.45');

    act(() => {
      const select = container.querySelector<HTMLInputElement>('[role="combobox"]')!;
      select.value = 'JPY';
      select.dispatchEvent(new Event('input', { bubbles: true }));
    });

    act(() => {
      container.querySelector('[role="combobox"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });

    await submit();

    expect(saveAssets).not.toHaveBeenCalled();
    expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe('123.45');
    expect(container.querySelector('[role="alert"]')!.textContent).toBe(messages.en.invalidAmount.replace('{scale}', '0'));
  });

  it('preserves stored precision when editing and duplicating, and updates currency on edit', async () => {
    await draw();
    fill('123.45');
    await submit();

    const original = { ...saveAssets.mock.lastCall![0][0], currency: 'JPY' as const, currencyScale: 2 };

    saveAssets.mockClear();

    await act(async () => {
      render(<AssetsView assets={[original]} savingVault={false} saveVaultError="" saveAssets={saveAssets} />, container);
    });

    act(() => container.querySelector<HTMLButtonElement>('li button')!.click());

    expect(container.querySelector<HTMLInputElement>('[role="combobox"]')!.value).toBe('JPY');

    await submit();

    expect(saveAssets.mock.lastCall![0][0]).toEqual(original);

    act(() => container.querySelector<HTMLButtonElement>('li button')!.click());
    act(() => container.querySelector<HTMLButtonElement>(`button[aria-label="${messages.en.duplicateAsset}"]`)!.click());
    await submit();

    expect(saveAssets.mock.lastCall![0][1]).toMatchObject({ currency: 'JPY', currencyScale: 2, value: original.value });

    act(() => container.querySelector<HTMLButtonElement>('li button')!.click());
    act(() => {
      const select = container.querySelector<HTMLInputElement>('[role="combobox"]')!;
      select.value = 'KWD';
      select.dispatchEvent(new Event('input', { bubbles: true }));
    });

    act(() => {
      container.querySelector('[role="combobox"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });

    fill('1.234');
    await submit();

    expect(saveAssets.mock.lastCall![0][0]).toMatchObject({ id: original.id, currency: 'KWD', currencyScale: 3, value: 1234n });
  });

  it.each(['', '-1', '1.234', '1e3', '92233720368547758.08'])('rejects invalid amount %j without saving', async (amount) => {
    await draw();
    fill(amount);

    await submit();

    expect(saveAssets).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')?.textContent).toBe(messages.en.invalidAmount.replace('{scale}', '2'));
    expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe(amount);
  });

  it('preserves draft values after failure and displays the storage error', async () => {
    saveAssets.mockResolvedValue(false);

    await draw();
    fill('123.45', 'Keep this draft');
    await submit();

    await act(async () => {
      render(<AssetsView assets={[]} savingVault={false} saveVaultError="Storage full" saveAssets={saveAssets} />, container);
    });

    expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe('123.45');
    expect(container.querySelector('textarea')!.value).toBe('Keep this draft');
    expect(container.textContent).toContain('Storage full');
  });

  it('requires confirmation and preserves assets when deletion fails', async () => {
    await draw();
    fill('123.45');
    await submit();

    const assets = [...saveAssets.mock.calls[0][0]];
    const other = { ...assets[0], id: 'other-asset', note: 'Keep me' };

    assets.push(other);
    saveAssets.mockClear();

    await act(async () => {
      render(<AssetsView assets={assets} savingVault={false} saveVaultError="" saveAssets={saveAssets} />, container);
    });

    const openDelete = () => {
      act(() => container.querySelector<HTMLButtonElement>(`li button[aria-label="${messages.en.assetDetails}"]`)!.click());

      expect(container.querySelector('li button[aria-label="' + messages.en.deleteAsset + '"]')).toBeNull();

      const removeButton = container.querySelector<HTMLButtonElement>(`dialog button[aria-label="${messages.en.deleteAsset}"]`)!;

      expect(removeButton.classList.contains('btn-sm')).toBe(true);

      act(() => removeButton.click());
    };

    openDelete();

    expect(saveAssets).not.toHaveBeenCalled();
    expect(container.querySelector('dialog')!.open).toBe(true);

    act(() => container.querySelector<HTMLButtonElement>('dialog button')!.click());

    expect(container.querySelector('dialog')).toBeNull();
    expect(saveAssets).not.toHaveBeenCalled();

    openDelete();
    saveAssets.mockResolvedValueOnce(false);
    await act(async () => container.querySelector<HTMLButtonElement>('dialog .btn-error')!.click());

    expect(container.querySelector('dialog')!.open).toBe(true);
    expect(container.querySelectorAll('li')).toHaveLength(2);

    await act(async () => container.querySelector<HTMLButtonElement>('dialog .btn-error')!.click());

    expect(saveAssets).toHaveBeenLastCalledWith([other]);
    expect(container.querySelector('dialog')).toBeNull();
    expect(container.querySelector('[role="status"]')?.textContent).toBe(messages.en.assetDeleted);
  });

  it('duplicates into a new asset without changing the original and allows cancellation', async () => {
    await draw();
    fill('123.45', 'Original savings');
    await submit();

    const original = { ...saveAssets.mock.calls[0][0][0] };
    saveAssets.mockClear();

    await act(async () => {
      render(<AssetsView assets={[original]} savingVault={false} saveVaultError="" saveAssets={saveAssets} />, container);
    });

    function duplicate() {
      act(() => container.querySelector<HTMLButtonElement>('li button')!.click());

      fill('999.99', 'Unsaved edit');

      act(() => container.querySelector<HTMLButtonElement>(`button[aria-label="${messages.en.duplicateAsset}"]`)!.click());

      expect(container.querySelector('h3')!.textContent).toBe(messages.en.addAsset);
      expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe('123.45');
      expect(container.querySelector('textarea')!.value).toBe('Original savings');
      expect(saveAssets).not.toHaveBeenCalled();
    }

    duplicate();
    act(() => {
      const cancel = Array.from(container.querySelectorAll<HTMLButtonElement>('form button')).find((button) => button.textContent === messages.en.cancel)!;
      cancel.click();
    });

    expect(container.querySelector('dialog')).toBeNull();
    expect(saveAssets).not.toHaveBeenCalled();
    expect(container.querySelectorAll('li')).toHaveLength(1);

    duplicate();
    fill('234.56', 'Copied savings');
    saveAssets.mockResolvedValueOnce(false);
    await submit();

    expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe('234.56');
    expect(container.querySelector('textarea')!.value).toBe('Copied savings');

    await submit();

    const result = saveAssets.mock.lastCall![0];

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual(original);
    expect(result[1]).toEqual({ ...original, id: expect.any(String), value: 23456n, note: 'Copied savings' });
    expect(result[1].id).not.toBe(original.id);
    expect(container.querySelector('dialog')).toBeNull();
  });

  it('blocks duplicate submissions while persistence is pending', async () => {
    let finish!: (value: boolean) => void;

    saveAssets.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );

    await draw();
    fill('1');
    await submit();
    await submit();

    expect(saveAssets).toHaveBeenCalledTimes(1);

    await act(async () => {
      finish(true);
    });
  });

  it('saves through the hook and repository, then restores assets after remount', async () => {
    function Harness() {
      const { state, savingVault: saving, saveVaultError, saveAssets } = useVault();

      return state.status === 'ready' ? (
        <AssetsView assets={state.assets} savingVault={saving} saveVaultError={saveVaultError} saveAssets={saveAssets} />
      ) : (
        <p>{state.status}</p>
      );
    }

    await act(async () => {
      render(<Harness />, container);
    });
    await vi.waitFor(() => expect(container.querySelector('button')).not.toBeNull());

    act(() => container.querySelector<HTMLButtonElement>('button')!.click());

    fill('123.45', 'Persisted savings');
    await submit();
    await vi.waitFor(() => expect(container.querySelector('[role="status"]')?.textContent).toBe(messages.en.assetSaved));

    const stored = await loadVaultEnvelope();

    expect(readPlainVaultAssets(stored)[0]).toMatchObject({ value: 12345n, note: 'Persisted savings' });

    const editButton = () => container.querySelector<HTMLButtonElement>('li button')!;

    act(() => editButton().click());

    expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe('123.45');
    expect(container.querySelector('textarea')!.value).toBe('Persisted savings');

    fill('999.99', 'Canceled draft');
    act(() => {
      const cancel = Array.from(container.querySelectorAll('form button')).find((button) => button.textContent === messages.en.cancel)!;
      (cancel as HTMLButtonElement).click();
    });

    expect(container.querySelector('form')).toBeNull();
    expect(container.querySelector('li')?.textContent).toContain('Persisted savings');
    expect(readPlainVaultAssets(await loadVaultEnvelope())[0].value).toBe(12345n);

    act(() => editButton().click());

    expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe('123.45');

    fill('234.56', 'Updated savings');
    await submit();
    await vi.waitFor(() => expect(container.querySelector('form')).toBeNull());

    const updatedAssets = readPlainVaultAssets(await loadVaultEnvelope());

    expect(updatedAssets).toHaveLength(1);
    expect(updatedAssets[0]).toMatchObject({
      ...readPlainVaultAssets(stored)[0],
      value: 23456n,
      note: 'Updated savings',
    });

    act(() => render(null, container));

    await act(async () => {
      render(<Harness />, container);
    });

    await vi.waitFor(() => {
      const spans = container.querySelectorAll('li p.text-right > span');

      expect(spans[0]?.textContent).toBe('234.56');
      expect(spans[1]?.textContent).toBe('USD');
    });

    expect(container.querySelector('li')?.textContent).toContain('Updated savings');
  });
});
