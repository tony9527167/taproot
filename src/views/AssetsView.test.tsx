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
    const input = container.querySelector('input')!;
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

  it.each(['', '-1', '1.234', '1e3', '92233720368547758.08'])('rejects invalid amount %j without saving', async (amount) => {
    await draw();
    fill(amount);

    await submit();
    expect(saveAssets).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')?.textContent).toBe(messages.en.invalidAmount);
    expect(container.querySelector('input')!.value).toBe(amount);
  });

  it('preserves draft values after failure and displays the storage error', async () => {
    saveAssets.mockResolvedValue(false);

    await draw();

    fill('123.45', 'Keep this draft');
    await submit();

    await act(async () => {
      render(<AssetsView assets={[]} savingVault={false} saveVaultError="Storage full" saveAssets={saveAssets} />, container);
    });
    expect(container.querySelector('input')!.value).toBe('123.45');
    expect(container.querySelector('textarea')!.value).toBe('Keep this draft');
    expect(container.textContent).toContain('Storage full');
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

    act(() => render(null, container));
    await act(async () => {
      render(<Harness />, container);
    });

    await vi.waitFor(() => {
      const spans = container.querySelectorAll('li p.text-right > span');
      expect(spans[0]?.textContent).toBe('123.45');
      expect(spans[1]?.textContent).toBe('USD');
    });

    expect(container.querySelector('li')?.textContent).toContain('Persisted savings');
  });
});
