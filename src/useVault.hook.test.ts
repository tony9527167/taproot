// @vitest-environment happy-dom
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useVault } from './useVault';
import { loadVaultEnvelope, saveVaultEnvelope } from './storage/vaultRepository';
import { createPlainVault, createEncryptedVault, readPlainVaultAssets } from './storage/vaultEnvelope';
import type { Asset } from './models/asset';

vi.mock('./storage/vaultRepository', () => ({ loadVaultEnvelope: vi.fn(), createVaultEnvelope: vi.fn(), saveVaultEnvelope: vi.fn() }));

const asset: Asset = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  type: 'cash',
  value: 9007199254740993n,
  currency: 'USD',
  currencyScale: 2,
  quantity: 1n,
  quantityScale: 0,
  unitType: 'unit',
  symbol: '',
  note: 'Savings',
};
let container: HTMLDivElement;
let vault: ReturnType<typeof useVault>;

function Probe() {
  vault = useVault();
  return null;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((accept, fail) => {
    resolve = accept;
    reject = fail;
  });
  return { promise, resolve, reject };
}

async function mount() {
  await act(async () => {
    render(h(Probe, {}), container);
  });
  await act(async () => {
    await Promise.resolve();
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  container = document.createElement('div');
  document.body.append(container);
  vi.mocked(loadVaultEnvelope).mockResolvedValue(createPlainVault([asset]));
  vi.mocked(saveVaultEnvelope).mockResolvedValue();
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
});

describe('useVault saving', () => {
  it('keeps current assets until persistence commits, then advances revision', async () => {
    await mount();
    const pending = deferred<void>();
    vi.mocked(saveVaultEnvelope).mockReturnValue(pending.promise);
    let saving!: Promise<boolean>;
    await act(async () => {
      saving = vault.saveAssets([{ ...asset, note: 'Updated' }]);
    });
    expect(vault.savingVault).toBe(true);
    expect(vault.state).toMatchObject({ status: 'ready', envelope: { revision: 0 }, assets: [asset] });
    expect(saveVaultEnvelope).toHaveBeenCalledWith(expect.objectContaining({ revision: 1 }), 0);
    await act(async () => {
      pending.resolve();
      await saving;
    });
    expect(await saving).toBe(true);
    expect(vault.savingVault).toBe(false);
    expect(vault.state).toMatchObject({ status: 'ready', envelope: { revision: 1 }, assets: [{ ...asset, note: 'Updated' }] });
  });

  it('preserves state after failure and allows a subsequent save', async () => {
    await mount();
    vi.mocked(saveVaultEnvelope).mockRejectedValueOnce(new Error('Storage full'));
    await act(async () => {
      expect(await vault.saveAssets([])).toBe(false);
    });
    expect(vault.state).toMatchObject({ status: 'ready', assets: [asset], envelope: { revision: 0 } });
    expect(vault.saveVaultError).toBe('Storage full');
    expect(vault.savingVault).toBe(false);
    await act(async () => {
      expect(await vault.saveAssets([])).toBe(true);
    });
    expect(vault.saveVaultError).toBe('');
    expect(vault.state).toMatchObject({ status: 'ready', assets: [], envelope: { revision: 1 } });
  });

  it('blocks overlapping saves immediately, before a render', async () => {
    await mount();
    const pending = deferred<void>();
    vi.mocked(saveVaultEnvelope).mockReturnValue(pending.promise);
    await act(async () => {
      const first = vault.saveAssets([]);
      expect(await vault.saveAssets([asset])).toBe(false);
      expect(saveVaultEnvelope).toHaveBeenCalledTimes(1);
      pending.resolve();
      expect(await first).toBe(true);
    });
  });

  it('snapshots caller data before awaiting persistence', async () => {
    await mount();
    const pending = deferred<void>();
    vi.mocked(saveVaultEnvelope).mockReturnValue(pending.promise);
    const draft = [{ ...asset, note: 'Snapshot' }];
    await act(async () => {
      const saving = vault.saveAssets(draft);
      draft[0].note = 'Changed later';
      draft.length = 0;
      pending.resolve();
      await saving;
    });
    const candidate = vi.mocked(saveVaultEnvelope).mock.calls[0][0];
    expect(readPlainVaultAssets(candidate)).toEqual([{ ...asset, note: 'Snapshot' }]);
    expect(vault.state).toMatchObject({ assets: [{ ...asset, note: 'Snapshot' }] });
  });

  it('uses the latest revision even through a retained save callback', async () => {
    await mount();
    const saveAssets = vault.saveAssets;
    await act(async () => {
      expect(await saveAssets([])).toBe(true);
      expect(await saveAssets([asset])).toBe(true);
    });
    expect(vi.mocked(saveVaultEnvelope).mock.calls.map((call) => call[1])).toEqual([0, 1]);
    expect(vault.state).toMatchObject({ envelope: { revision: 2 }, assets: [asset] });
  });

  it('rejects invalid assets before persistence and releases the save guard', async () => {
    await mount();
    await act(async () => {
      expect(await vault.saveAssets([{ ...asset, value: -1n }])).toBe(false);
    });
    expect(saveVaultEnvelope).not.toHaveBeenCalled();
    expect(vault.saveVaultError).not.toBe('');
    expect(vault.savingVault).toBe(false);
    expect(vault.state).toMatchObject({ assets: [asset] });
  });

  it('blocks saving during loading', async () => {
    const pending = deferred<ReturnType<typeof createPlainVault>>();
    vi.mocked(loadVaultEnvelope).mockReturnValue(pending.promise);
    await mount();
    expect(vault.state.status).toBe('loading');
    expect(await vault.saveAssets([])).toBe(false);
    expect(saveVaultEnvelope).not.toHaveBeenCalled();
    await act(async () => {
      pending.resolve(createPlainVault());
    });
  });

  it('blocks saving after a load error', async () => {
    vi.mocked(loadVaultEnvelope).mockRejectedValue(new Error('Database unavailable'));
    await mount();
    expect(vault.state.status).toBe('error');
    expect(await vault.saveAssets([])).toBe(false);
    expect(saveVaultEnvelope).not.toHaveBeenCalled();
  });

  it('blocks saving an encrypted vault', async () => {
    const { envelope } = await createEncryptedVault('example-password');
    vi.mocked(loadVaultEnvelope).mockResolvedValue(envelope);
    await mount();
    expect(vault.state.status).toBe('locked');
    expect(await vault.saveAssets([])).toBe(false);
    expect(saveVaultEnvelope).not.toHaveBeenCalled();
  });

  it('does not retry stale writes automatically', async () => {
    await mount();
    vi.mocked(saveVaultEnvelope).mockRejectedValue(new Error('Vault revision conflict. Reload before saving.'));
    await act(async () => {
      expect(await vault.saveAssets([])).toBe(false);
    });
    expect(saveVaultEnvelope).toHaveBeenCalledTimes(1);
    expect(vault.saveVaultError).toContain('conflict');
    expect(vault.state).toMatchObject({ envelope: { revision: 0 }, assets: [asset] });
  });

  it('prevents new saves after unmount and lets an in-flight commit finish', async () => {
    await mount();
    const pending = deferred<void>();
    vi.mocked(saveVaultEnvelope).mockReturnValue(pending.promise);
    let saving!: Promise<boolean>;
    await act(async () => {
      saving = vault.saveAssets([]);
    });
    const saveAssets = vault.saveAssets;
    act(() => render(null, container));
    pending.resolve();
    expect(await saving).toBe(true);
    expect(await saveAssets([])).toBe(false);
    expect(saveVaultEnvelope).toHaveBeenCalledTimes(1);
  });
});

it('saves custom metadata atomically, preserves it on asset edits, and blocks referenced deletions', async () => {
  const type = {
    id: 'custom:loan' as const,
    displayGroupRawValue: 'other' as const,
    displayName: 'Private loan',
    displayDescription: '',
    defaultUnitType: 'unit' as const,
  };
  vi.mocked(loadVaultEnvelope).mockResolvedValue(createPlainVault([{ ...asset, type: type.id }], [type]));
  await mount();

  await act(async () => {
    expect(await vault.saveCustomAssetTypes([])).toBe(false);
  });

  expect(saveVaultEnvelope).not.toHaveBeenCalled();
  expect(vault.state).toMatchObject({ customAssetTypes: [type] });

  const renamed = { ...type, displayName: 'Renamed loan' };
  vi.mocked(saveVaultEnvelope).mockRejectedValueOnce(new Error('Storage full'));
  await act(async () => {
    expect(await vault.saveCustomAssetTypes([renamed])).toBe(false);
  });

  expect(vault.state).toMatchObject({ customAssetTypes: [type], assets: [{ ...asset, type: type.id }] });

  await act(async () => {
    expect(await vault.saveCustomAssetTypes([renamed])).toBe(true);
  });
  await act(async () => {
    expect(await vault.saveAssets([])).toBe(true);
  });

  expect(vault.state).toMatchObject({ customAssetTypes: [renamed], assets: [] });

  await act(async () => {
    expect(await vault.saveCustomAssetTypes([])).toBe(true);
  });

  expect(vault.state).toMatchObject({ customAssetTypes: [], assets: [] });
});

it('keeps both assets and definitions unchanged when a replacement import fails', async () => {
  await mount();
  const type = {
    id: 'custom:loan' as const,
    displayGroupRawValue: 'other' as const,
    displayName: 'Private loan',
    displayDescription: '',
    defaultUnitType: 'unit' as const,
  };
  vi.mocked(saveVaultEnvelope).mockRejectedValueOnce(new Error('Storage full'));

  await act(async () => {
    expect(await vault.saveAssets([{ ...asset, type: type.id }], [type])).toBe(false);
  });

  expect(vault.state).toMatchObject({ assets: [asset], customAssetTypes: [] });

  await act(async () => {
    expect(await vault.saveAssets([{ ...asset, type: type.id }], [type])).toBe(true);
  });

  expect(vault.state).toMatchObject({ assets: [{ ...asset, type: type.id }], customAssetTypes: [type] });
});
