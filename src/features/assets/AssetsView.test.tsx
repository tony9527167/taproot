// cspell:ignore ICBC ICBKCNBJXXX
// @vitest-environment happy-dom
import { IDBFactory } from 'fake-indexeddb';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { flagSource } from '@/components/icons/Flag';
import { assetRowNoteMaxCharacters } from '@/finance/assetDisplay';
import { assetNoteInputMaxCharacters, valuationInput } from '@/finance/assetForm';
import { messages } from '@/i18n/i18n';
import type { Asset } from '@/models/asset';
import { assetTypeName, builtinAssetTypes } from '@/models/assetMetadata';
import { defaultInstitution, institutions } from '@/models/metadata';
import { decodeVaultPayload, encodeVaultPayload } from '@/storage/vaultCodec';
import { readPlainVaultAssets } from '@/storage/vaultEnvelope';
import { loadVaultEnvelope } from '@/storage/vaultRepository';
import { useVault } from '@/vault/useVault';
import { AssetsView } from './AssetsView';

vi.mock('@/i18n/language', () => ({ useLanguage: () => ({ t: messages.en }) }));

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

it('displays asset type icons and institution region flags before option text', async () => {
  await draw();

  act(() => selectInput(messages.en.assetType).click());

  const typeOptions = [...container.querySelectorAll('[role="option"]')];

  expect(typeOptions.length).toBeGreaterThan(0);
  for (const option of typeOptions) {
    expect(option.firstElementChild?.querySelector('svg')).not.toBeNull();
    expect(option.lastElementChild?.textContent?.trim()).not.toBe('');
  }

  act(() => {
    selectInput(messages.en.assetType).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    selectInput(messages.en.institution).click();
  });

  const institutionOptions = [...container.querySelectorAll('[role="option"]')];

  expect(institutionOptions).toHaveLength(institutions().length);
  for (const [index, option] of institutionOptions.entries()) {
    expect(option.firstElementChild?.querySelector('img')?.getAttribute('src')).toBe(flagSource(institutions()[index].regionCode));
    expect(option.lastElementChild?.textContent).toContain(institutions()[index].displayName);
  }
});

function selectInput(label: string): HTMLInputElement {
  const element = Array.from(container.querySelectorAll('label')).find((element) => element.textContent?.trim() === label)!;
  return document.getElementById(element.htmlFor) as HTMLInputElement;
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

    expect(selectInput(messages.en.currency).value).toBe('JPY');

    fill('123');
    await submit();

    expect(saveAssets.mock.lastCall![0][0]).toMatchObject({ currency: 'JPY', currencyScale: 0, value: 123n });

    act(() => container.querySelector<HTMLButtonElement>('button')!.click());

    expect(selectInput(messages.en.currency).value).toBe('JPY');
  });

  it('truncates long asset notes in the list', async () => {
    await draw();
    fill('1', 'a'.repeat(assetRowNoteMaxCharacters + 1));
    await submit();

    const asset = saveAssets.mock.lastCall![0][0];

    await act(async () => {
      render(<AssetsView assets={[asset]} savingVault={false} saveVaultError="" saveAssets={saveAssets} />, container);
    });

    expect(container.querySelector('li p.mt-1')!.textContent).toBe(`${'a'.repeat(assetRowNoteMaxCharacters - 1)}.`);
  });

  it('limits note input length', async () => {
    await draw();

    expect(container.querySelector('textarea')!.maxLength).toBe(assetNoteInputMaxCharacters);
  });

  it('preserves an existing note longer than the input limit when editing', async () => {
    await draw();
    fill('1');
    await submit();

    const note = 'a'.repeat(assetNoteInputMaxCharacters + 1);
    const asset = { ...saveAssets.mock.lastCall![0][0], note };

    await act(async () => {
      render(<AssetsView assets={[asset]} savingVault={false} saveVaultError="" saveAssets={saveAssets} />, container);
    });

    act(() => container.querySelector<HTMLButtonElement>('button[aria-label="Details"]')!.click());

    expect(container.querySelector('textarea')!.value).toBe(note);

    const modalBox = container.querySelector('.modal-box')!;

    expect(modalBox.classList.contains('[scrollbar-width:none]')).toBe(true);
    expect(modalBox.classList.contains('[&::-webkit-scrollbar]:hidden')).toBe(true);
    expect(modalBox.classList.contains('overflow-hidden')).toBe(false);

    await submit();

    expect(saveAssets.mock.lastCall![0][0].note).toBe(note);
  });

  it('lists assets newest first by default', async () => {
    await draw();
    fill('1', 'oldest');
    await submit();

    const oldest = saveAssets.mock.lastCall![0][0];
    const newest = { ...oldest, id: 'newest', note: 'newest' };

    await act(async () => {
      render(<AssetsView assets={[oldest, newest]} savingVault={false} saveVaultError="" saveAssets={saveAssets} />, container);
    });

    const items = Array.from(container.querySelectorAll('li'));
    expect(items).toHaveLength(2);
    expect(items[0].textContent).toContain('newest');
    expect(items[1].textContent).toContain('oldest');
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
    expect(selectInput(messages.en.currency).value).toBe('JPY');

    act(() => container.querySelector<HTMLButtonElement>(`button[aria-label="${messages.en.delete}"]`)!.click());
    await act(async () => container.querySelector<HTMLButtonElement>('dialog .btn-error')!.click());

    expect(saveAssets).toHaveBeenLastCalledWith([original, fractional]);

    act(() => buttons[2].click());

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
      type: 'CASH',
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
      const select = selectInput(messages.en.currency);
      select.value = currency;
      select.dispatchEvent(new Event('input', { bubbles: true }));
    });

    act(() => {
      selectInput(messages.en.currency).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });

    fill(amount);
    await submit();

    expect(saveAssets.mock.lastCall![0][0]).toMatchObject({ currency, currencyScale, value });
  });

  it('searches currency names, handles no matches and selects with the keyboard', async () => {
    await draw();

    const input = selectInput(messages.en.currency);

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
      const select = selectInput(messages.en.currency);
      select.value = 'JPY';
      select.dispatchEvent(new Event('input', { bubbles: true }));
    });

    act(() => {
      selectInput(messages.en.currency).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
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

    expect(selectInput(messages.en.currency).value).toBe('JPY');

    await submit();

    expect(saveAssets.mock.lastCall![0][0]).toEqual(original);

    act(() => container.querySelector<HTMLButtonElement>('li button')!.click());
    act(() => container.querySelector<HTMLButtonElement>(`button[aria-label="${messages.en.duplicate}"]`)!.click());
    await submit();

    expect(saveAssets.mock.lastCall![0][1]).toMatchObject({ currency: 'JPY', currencyScale: 2, value: original.value });

    act(() => container.querySelector<HTMLButtonElement>('li button')!.click());
    act(() => {
      const select = selectInput(messages.en.currency);
      select.value = 'KWD';
      select.dispatchEvent(new Event('input', { bubbles: true }));
    });

    act(() => {
      selectInput(messages.en.currency).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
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
    expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value.replaceAll(',', '')).toBe(amount);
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
      const item = Array.from(container.querySelectorAll('li')).find((li) => li.textContent?.includes('Savings'))!;
      act(() => item.querySelector<HTMLButtonElement>(`button[aria-label="${messages.en.details}"]`)!.click());

      expect(container.querySelector('li button[aria-label="' + messages.en.delete + '"]')).toBeNull();

      const removeButton = container.querySelector<HTMLButtonElement>(`dialog button[aria-label="${messages.en.delete}"]`)!;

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

      act(() => container.querySelector<HTMLButtonElement>(`button[aria-label="${messages.en.duplicate}"]`)!.click());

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
      modifiedAtUnixMs: expect.any(Number),
    });

    expect(updatedAssets[0].modifiedAtUnixMs).toBeGreaterThan(readPlainVaultAssets(stored)[0].modifiedAtUnixMs!);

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

function choose(label: string, query: string) {
  const picker = selectInput(label);
  act(() => {
    picker.value = query;
    picker.dispatchEvent(new Event('input', { bubbles: true }));
  });
  act(() => {
    picker.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  });
}

function field(label: string, value: string) {
  act(() => {
    const element = Array.from(container.querySelectorAll('label')).find((element) => element.textContent?.trim() === label)!;
    const input = element.querySelector('input')!;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

describe('asset types and metadata', () => {
  it.each(builtinAssetTypes)('creates and round trips a %s asset with its correct label', async (type) => {
    await draw();
    choose(messages.en.assetType, type);
    fill('123.45');
    await submit();

    const asset = saveAssets.mock.lastCall![0][0];

    expect(asset.type).toBe(type);
    expect(asset.value).toBe(12345n);
    expect(decodeVaultPayload(encodeVaultPayload([asset]))).toEqual([asset]);
    if (type === 'SECURITIES' || type === 'CRYPTO') {
      expect(asset.valuationAtUnixMs).toBeGreaterThan(0);
    } else {
      expect(asset.valuationAtUnixMs).toBeUndefined();
    }

    act(() => render(<AssetsView assets={[asset]} savingVault={false} saveVaultError="" saveAssets={saveAssets} />, container));

    expect(container.querySelector('li .font-medium')!.textContent).toBe(assetTypeName(type, 'en'));
  });

  it('searches type names in both languages without changing the saved type until selection', async () => {
    await draw();
    const picker = selectInput(messages.en.assetType);

    act(() => {
      picker.value = '房产';
      picker.dispatchEvent(new Event('input', { bubbles: true }));
    });

    expect(container.querySelectorAll('[role="option"]')).toHaveLength(1);
    expect(container.querySelector('[role="option"]')!.textContent).toContain(messages.en.realEstate);

    act(() => {
      picker.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    });
    fill('10');
    await submit();

    expect(saveAssets.mock.lastCall![0][0].type).toBe('CASH');
  });

  it('requires positive property quantity and preserves an invalid draft', async () => {
    await draw();
    choose(messages.en.assetType, 'REAL_ESTATE');
    fill('100');
    field(messages.en.quantity, '0');
    await submit();

    expect(saveAssets).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')!.textContent).toBe(messages.en.positiveQuantityRequired);

    field(messages.en.quantity, '52.123456789');
    choose(messages.en.unitType, 'SQ_METER');
    await submit();

    expect(saveAssets.mock.lastCall![0][0]).toMatchObject({
      type: 'REAL_ESTATE',
      value: 10000n,
      quantity: 52123456789n,
      quantityScale: 9,
      unitType: 'SQ_METER',
    });
  });

  it('requires a valid market valuation time', async () => {
    await draw();
    choose(messages.en.assetType, 'SECURITIES');
    fill('100');
    field(messages.en.valuationTime, '');
    await submit();

    expect(saveAssets).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')!.textContent).toBe(messages.en.invalidValuationTime.replace('{date}', '1970-01-01'));

    const time = 1797141000000;
    field(messages.en.valuationTime, valuationInput(time));
    await submit();

    expect(saveAssets.mock.lastCall![0][0]).toMatchObject({ type: 'SECURITIES', valuationAtUnixMs: time, unitType: 'SHARE' });
  });

  it('preserves metadata and stored precision when editing and duplicating a market asset', async () => {
    const original = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      type: 'SECURITIES' as const,
      value: 123456789n,
      currency: 'USD' as const,
      currencyScale: 6,
      quantity: 123456789012345678n,
      quantityScale: 18,
      unitType: 'LOT' as const,
      symbol: 'AAPL',
      note: 'Keep',
      valuationAtUnixMs: 1797141000123,
    };

    act(() => render(<AssetsView assets={[original]} savingVault={false} saveVaultError="" saveAssets={saveAssets} />, container));
    act(() => container.querySelector<HTMLButtonElement>('li button')!.click());
    await submit();

    expect(saveAssets.mock.lastCall![0][0]).toEqual(original);

    act(() => container.querySelector<HTMLButtonElement>('li button')!.click());
    field(messages.en.assetSymbol, 'UNSAVED');
    act(() => container.querySelector<HTMLButtonElement>(`[aria-label="${messages.en.duplicate}"]`)!.click());
    await submit();

    expect(saveAssets.mock.lastCall![0][1]).toEqual({ ...original, id: expect.any(String) });
    expect(saveAssets.mock.lastCall![0][1].id).not.toBe(original.id);
  });

  it('retains type, quantity, unit, symbol and valuation drafts after persistence fails', async () => {
    saveAssets.mockResolvedValueOnce(false);
    await draw();
    choose(messages.en.assetType, 'PRECIOUS_METALS_AND_JEWELRY');
    fill('100');
    field(messages.en.quantity, '12.345678901');
    field(messages.en.assetSymbol, 'GOLD');
    await submit();

    expect(container.querySelector('form')).not.toBeNull();
    expect(selectInput(messages.en.assetType).value).toBe(messages.en.preciousMetalsAndJewelry);

    await submit();

    expect(saveAssets.mock.lastCall![0][0]).toMatchObject({
      type: 'PRECIOUS_METALS_AND_JEWELRY',
      quantity: 12345678901n,
      quantityScale: 9,
      unitType: 'GRAM',
      symbol: 'GOLD',
    });
  });
});

it('selects named custom types with their default units and preserves existing assets after renaming', async () => {
  const type = {
    id: 'LOAN' as const,
    group: 'OTHER' as const,
    displayName: 'Private loan',
    description: 'Family lending',
    unit: 'PERCENT' as const,
  };

  act(() =>
    render(<AssetsView assets={[]} customAssetTypes={[type]} savingVault={false} saveVaultError="" saveAssets={saveAssets} initiallyEditing />, container)
  );
  choose(messages.en.assetType, 'family lending');

  expect(selectInput(messages.en.assetType).value).toBe('Private loan');
  expect(selectInput(messages.en.unitType).value).toBe(messages.en.unitPercent);

  fill('100');
  await submit();

  const asset = saveAssets.mock.lastCall![0][0];

  expect(asset).toMatchObject({ type: type.id, unitType: 'PERCENT' });

  act(() =>
    render(
      <AssetsView
        assets={[asset]}
        customAssetTypes={[{ ...type, displayName: 'Family loan', unit: 'UNIT' }]}
        savingVault={false}
        saveVaultError=""
        saveAssets={saveAssets}
      />,
      container
    )
  );

  expect(container.querySelector('li .font-medium')!.textContent).toBe('Family loan');

  act(() => container.querySelector<HTMLButtonElement>('li button')!.click());
  await submit();

  expect(saveAssets.mock.lastCall![0][0]).toEqual(asset);
});

it('shows a primary-currency asset type breakdown with shares', () => {
  const cash: Asset = {
    id: 'CASH',
    type: 'CASH',
    value: 300n,
    currency: 'USD',
    currencyScale: 2,
    quantity: 1n,
    quantityScale: 0,
    unitType: 'UNIT',
    symbol: '',
    note: '',
  };

  act(() =>
    render(
      <AssetsView
        saveVaultError=""
        savingVault={false}
        saveAssets={saveAssets}
        assets={[cash, { ...cash, id: 'stock', type: 'SECURITIES', currency: 'JPY', currencyScale: 0, value: 100n }]}
        rates={{ JPY: '10000' }}
      />,
      container
    )
  );

  const rows = container.querySelectorAll('section h3');
  expect(rows).toHaveLength(2);
  expect(rows[0].textContent).toContain(messages.en.cash);
  expect(rows[0].textContent).toContain('75%');
  expect(rows[0].textContent).toContain('3.00');
  expect(rows[1].textContent).toContain(messages.en.securities);
  expect(rows[1].textContent).toContain('25%');
  expect(rows[1].textContent).toContain('1.00');
});

it('selects an institution by native alias and saves its identity with the account name', async () => {
  await draw();
  fill('100.00');
  const picker = selectInput(messages.en.institution);

  act(() => {
    picker.focus();
    picker.value = '中国工商银行';
    picker.dispatchEvent(new Event('input', { bubbles: true }));
  });

  act(() => {
    picker.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  });
  const account = Array.from(container.querySelectorAll('label'))
    .find((label) => label.textContent?.trim() === messages.en.accountName)!
    .querySelector('input')!;

  act(() => {
    account.value = 'Joint savings';
    account.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await submit();

  expect(saveAssets.mock.lastCall![0][0]).toMatchObject({
    institution: { id: 'ICBKCNBJXXX', regionCode: 'CN', displayName: 'ICBC' },
    accountName: 'Joint savings',
  });
});

it('searches display names and account metadata without modifying saved assets', async () => {
  const asset: Asset = {
    id: '11111111-1111-4111-8111-111111111111',
    type: 'CASH',
    currency: 'JPY',
    currencyScale: 0,
    value: 100n,
    quantity: 1n,
    quantityScale: 0,
    unitType: 'UNIT',
    symbol: '',
    note: 'Travel',
    accountName: 'Joint savings',
  };
  const other = { ...asset, id: '22222222-2222-4222-8222-222222222222', currency: 'USD' as const, accountName: 'Personal', note: 'Home' };
  act(() => render(<AssetsView assets={[asset, other]} savingVault={false} saveVaultError="" saveAssets={saveAssets} />, container));
  const search = container.querySelector<HTMLInputElement>('input[type="search"]')!;
  const searchFor = (text: string) =>
    act(() => {
      search.value = text;
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });

  searchFor('日元');

  expect(container.querySelectorAll('li')).toHaveLength(1);
  expect(container.textContent).toContain('Joint savings');

  searchFor('unknown');

  expect(container.textContent).toContain(messages.en.noAssetsFound);

  await act(async () =>
    Array.from(container.querySelectorAll('button'))
      .find((button) => button.textContent === messages.en.clearSearch)!
      .click()
  );

  expect(container.querySelectorAll('li')).toHaveLength(2);
  expect(document.activeElement).toBe(search);
  expect(saveAssets).not.toHaveBeenCalled();
});

it('groups filtered assets by institution with converted subtotals', async () => {
  const institution = { id: 'BANK', displayName: 'Community', regionCode: 'US' };
  const asset: Asset = {
    id: '11111111-1111-4111-8111-111111111111',
    type: 'CASH',
    currency: 'USD',
    currencyScale: 2,
    value: 100n,
    quantity: 1n,
    quantityScale: 0,
    unitType: 'UNIT',
    symbol: '',
    note: 'Travel',
    institution,
  };
  act(() =>
    render(
      <AssetsView
        assets={[asset, { ...asset, id: '22222222-2222-4222-8222-222222222222', currency: 'EUR', note: 'Home' }]}
        rates={{ EUR: '200' }}
        savingVault={false}
        saveVaultError=""
        saveAssets={saveAssets}
      />,
      container
    )
  );

  await act(async () =>
    Array.from(container.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === messages.en.byInstitution)!
      .click()
  );

  expect(container.querySelector('h3')?.textContent).toContain('Community · US');
  expect(container.querySelector('h3')?.textContent).toContain('1.50 USD');

  act(() => {
    const search = container.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'Travel';
    search.dispatchEvent(new Event('input', { bubbles: true }));
  });

  expect(container.querySelector('h3')?.textContent).toContain('1.00 USD');
  expect(saveAssets).not.toHaveBeenCalled();
});

it('automatically dismisses successful save feedback without an acknowledgment', async () => {
  vi.useFakeTimers();
  try {
    await draw();
    fill('100.00');
    await submit();

    expect(container.textContent).toContain(messages.en.assetSaved);
    expect(container.querySelector('dialog')).toBeNull();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(container.textContent).not.toContain(messages.en.assetSaved);
  } finally {
    vi.useRealTimers();
  }
});

it('names the add dialog and defaults new assets to the shared default institution', async () => {
  await draw();

  expect(container.querySelector('#asset-dialog-title')?.textContent).toBe('Add asset');
  expect(selectInput(messages.en.institution).value).toBe('default');
  expect(institutions().at(-1)).toEqual(defaultInstitution);

  await act(async () => {
    selectInput(messages.en.institution).dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });

  const institutionOptions = [...container.querySelectorAll('[role="option"]')];

  expect(institutionOptions.some((option) => option.textContent === messages.en.none)).toBe(false);
  expect(institutionOptions.some((option) => option.textContent?.includes(defaultInstitution.displayName))).toBe(true);

  await act(async () => {
    selectInput(messages.en.institution).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  });

  fill('1234567.89');

  expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe('1,234,567.89');

  await submit();

  expect(saveAssets.mock.lastCall![0][0]).toMatchObject({ value: 123456789n, institution: defaultInstitution });
});

it('preserves decimal precision and groups pasted amounts', async () => {
  await draw();
  fill('1,234,567.890');

  expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe('1,234,567.890');

  await submit();

  expect(saveAssets).not.toHaveBeenCalled();
  expect(container.querySelector('[role="alert"]')).not.toBeNull();
});

it('places additional details after the note input', async () => {
  await draw();

  const note = container.querySelector('textarea')!;
  const details = container.querySelector('details')!;

  expect(note.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

it('offers account grouping only for multiple accounts and keeps it available while searching', () => {
  const asset: Asset = {
    id: 'savings',
    type: 'CASH',
    currency: 'USD',
    currencyScale: 2,
    value: 100n,
    quantity: 1n,
    quantityScale: 0,
    unitType: 'UNIT',
    symbol: '',
    note: 'Travel',
    accountName: 'Savings',
    institution: { id: 'BANK', displayName: 'Community', regionCode: 'US' },
  };
  const drawAssets = (assets: readonly Asset[]) =>
    act(() => render(<AssetsView assets={assets} savingVault={false} saveVaultError="" saveAssets={saveAssets} />, container));
  const accountButton = () => [...container.querySelectorAll('button')].find((button) => button.textContent?.trim() === messages.en.byAccount);

  drawAssets([asset, { ...asset, id: 'duplicate' }]);
  expect(accountButton()).toBeUndefined();

  drawAssets([asset, { ...asset, id: 'checking', accountName: 'Checking', value: 200n, note: 'Home' }]);
  act(() => accountButton()!.click());

  expect(accountButton()!.getAttribute('aria-pressed')).toBe('true');
  expect([...container.querySelectorAll('[role="group"] button')].map((button) => button.textContent?.trim())).toEqual([
    messages.en.byType,
    messages.en.byCurrency,
    messages.en.byInstitution,
    messages.en.byAccount,
    messages.en.allAssets,
  ]);
  expect([...container.querySelectorAll('h3')].map((heading) => heading.textContent)).toEqual([
    expect.stringContaining('Checking · Community · US'),
    expect.stringContaining('Savings · Community · US'),
  ]);
  expect(container.querySelector('h3')?.textContent).toContain('2.00 USD');

  act(() => {
    const search = container.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'Travel';
    search.dispatchEvent(new Event('input', { bubbles: true }));
  });

  expect(accountButton()).toBeDefined();
  expect(container.querySelectorAll('h3')).toHaveLength(1);
  expect(container.querySelector('h3')?.textContent).toContain('Savings');

  drawAssets([asset]);
  expect(accountButton()).toBeUndefined();
  expect(container.querySelector('[aria-pressed="true"]')?.textContent).toBe(messages.en.byType);
});

it('rejects a new asset when its default currency has no exchange rate', async () => {
  act(() =>
    render(
      <AssetsView
        assets={[]}
        newAssetCurrency="LOCAL"
        fiatCurrencies={[{ code: 'LOCAL', displayName: { en: 'Local currency' }, minorUnit: 2 }]}
        rates={{}}
        savingVault={false}
        saveVaultError=""
        saveAssets={saveAssets}
      />,
      container
    )
  );
  act(() => container.querySelector<HTMLButtonElement>('button')!.click());
  fill('12.34');

  await submit();

  expect(saveAssets).not.toHaveBeenCalled();
  expect(container.querySelector('[role="alert"]')?.textContent).toBe(messages.en.currencyRateMissing);
});

it('keeps an existing asset editable after its currency loses its rate', async () => {
  const asset: Asset = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    type: 'CASH',
    currency: 'LOCAL',
    currencyScale: 2,
    value: 1234n,
    quantity: 1n,
    quantityScale: 0,
    unitType: 'UNIT',
    symbol: '',
    note: 'Savings',
  };
  act(() =>
    render(
      <AssetsView
        assets={[asset]}
        fiatCurrencies={[{ code: 'LOCAL', displayName: { en: 'Local currency' }, minorUnit: 2 }]}
        rates={{}}
        savingVault={false}
        saveVaultError=""
        saveAssets={saveAssets}
      />,
      container
    )
  );
  act(() => container.querySelector<HTMLButtonElement>('li button')!.click());
  fill('56.78');

  await submit();

  expect(saveAssets).toHaveBeenCalledWith([{ ...asset, value: 5678n }]);
});
