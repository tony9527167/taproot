// @vitest-environment happy-dom
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dueSnapshot, type SnapshotSchedule } from './automaticSnapshots';
import { useVault } from './useVault';
import { loadRawVaultEnvelope, loadVaultEnvelope, replaceVaultEnvelope, saveVaultEnvelope } from './storage/vaultRepository';
import { createPlainVault, createEncryptedVault, readPlainVaultAssets } from './storage/vaultEnvelope';
import { LegacyVaultVersionError } from './storage/vaultCodec';
import type { Asset } from './models/asset';

vi.mock('./storage/vaultRepository', () => ({
  loadVaultEnvelope: vi.fn(),
  loadRawVaultEnvelope: vi.fn(),
  createVaultEnvelope: vi.fn(),
  replaceVaultEnvelope: vi.fn(),
  saveVaultEnvelope: vi.fn(),
}));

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

let schedule: SnapshotSchedule | undefined;
function Probe() {
  vault = useVault(schedule);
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
  schedule = undefined;
  vi.restoreAllMocks();
  vi.useRealTimers();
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

  it('converts a stored legacy vault in place on first load, then loads it', async () => {
    const legacy = {
      envelopeVersion: 1,
      revision: 3,
      encryption: { name: 'none' },
      payload: JSON.stringify({ schemaVersion: 1, assets: [] }),
    };
    vi.mocked(loadVaultEnvelope)
      .mockRejectedValueOnce(new LegacyVaultVersionError(1))
      .mockResolvedValue(createPlainVault([asset]));
    vi.mocked(loadRawVaultEnvelope).mockResolvedValue(legacy);

    await mount();
    await act(async () => {
      for (let i = 0; i < 10; i++) await Promise.resolve();
    });

    expect(vault.state.status).toBe('ready');
    expect(replaceVaultEnvelope).toHaveBeenCalledTimes(1);
    expect(saveVaultEnvelope).not.toHaveBeenCalled();
    const [envelope, expectedRevision] = vi.mocked(replaceVaultEnvelope).mock.calls[0];
    expect(expectedRevision).toBe(3);
    expect(envelope.revision).toBe(4);
    if (!('payload' in envelope)) throw new Error('Expected a plain envelope.');
    expect(JSON.parse(envelope.payload).schemaVersion).toBe(2);
  });

  it('shows a generic error and stops when the stored vault still cannot be loaded', async () => {
    vi.mocked(loadVaultEnvelope).mockRejectedValue(new LegacyVaultVersionError(1));
    vi.mocked(loadRawVaultEnvelope).mockResolvedValue(null);

    await mount();

    expect(vault.state).toEqual({ status: 'error' });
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

describe('automatic snapshots', () => {
  const monthly: SnapshotSchedule = { interval: 'monthly', currency: 'USD', customRates: {} };

  it.each([
    ['monthly', 2],
    ['quarterly', 3],
    ['halfYearly', 6],
  ] as const)('starts a new %s period at local midnight', (interval, month) => {
    const start = new Date(2028, month, 1).getTime();
    const history = [{ at: start - 1, total: '1.00', currency: 'USD' as const }];
    const settings = { ...monthly, interval };

    expect(dueSnapshot(settings, [asset], history, start - 1)).toBeNull();
    expect(dueSnapshot(settings, [asset], history, start)).toEqual({ at: start, total: '90071992547409.93', currency: 'USD' });
  });

  it('uses custom rates and counts manual captures only in the selected currency', () => {
    const at = Date.now();
    const history = [{ at, total: '1.00', currency: 'USD' as const }];
    const settings = { ...monthly, currency: 'EUR' as const, customRates: { EUR: '200' } };

    expect(dueSnapshot(monthly, [asset], history, at)).toBeNull();
    expect(dueSnapshot(settings, [asset], history, at)?.total).toBe('180143985094819.86');
    expect(dueSnapshot(settings, [], history, at)).toBeNull();
    expect(dueSnapshot({ ...settings, interval: 'off' }, [asset], history, at)).toBeNull();
    expect(dueSnapshot({ ...settings, customRates: { EUR: '0' } }, [asset], history, at)).toBeNull();
  });

  it('waits for visibility and captures only once until the next month', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 0, 31, 23, 59, 30));
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    schedule = monthly;
    await mount();

    expect(saveVaultEnvelope).not.toHaveBeenCalled();

    hidden.mockReturnValue(false);
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await act(async () => {
      window.dispatchEvent(new Event('pageshow'));
    });

    expect(saveVaultEnvelope).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60000);
    });

    expect(saveVaultEnvelope).toHaveBeenCalledTimes(2);
    expect(vault.state).toMatchObject({ status: 'ready', snapshots: [{ currency: 'USD' }, { currency: 'USD' }] });
  });

  it('retries failed writes without publishing a phantom snapshot', async () => {
    vi.useFakeTimers();
    schedule = monthly;
    vi.mocked(saveVaultEnvelope).mockRejectedValueOnce(new Error('write failed'));
    await mount();

    expect(vault.autoSnapshotFailed).toBe(true);
    expect(vault.state).toMatchObject({ snapshots: [] });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60000);
    });

    expect(vault.autoSnapshotFailed).toBe(false);
    expect(vault.state).toMatchObject({ snapshots: [{ currency: 'USD' }] });
  });

  it('never writes while locked', async () => {
    schedule = monthly;
    const { envelope, session } = await createEncryptedVault('test', [asset]);
    session.lock();
    vi.mocked(loadVaultEnvelope).mockResolvedValue(envelope);

    await mount();

    expect(vault.state.status).toBe('locked');
    expect(saveVaultEnvelope).not.toHaveBeenCalled();
  });
});

it('renames institution snapshots atomically, preserves failed edits and rejects deletion in use', async () => {
  const institution = { id: 'custom:community', regionCode: 'US', displayName: 'Community bank' };
  const linked = { ...asset, institution, accountName: 'Joint savings' };
  vi.mocked(loadVaultEnvelope).mockResolvedValue(createPlainVault([linked], [], [], [institution]));
  await mount();
  const renamed = { ...institution, displayName: 'Local bank' };
  vi.mocked(saveVaultEnvelope).mockRejectedValueOnce(new Error('Storage full'));

  await act(async () => {
    expect(await vault.saveCustomInstitutions([renamed])).toBe(false);
  });

  expect(vault.state).toMatchObject({ assets: [linked], customInstitutions: [institution] });

  await act(async () => {
    expect(await vault.saveCustomInstitutions([renamed])).toBe(true);
  });

  expect(vault.state).toMatchObject({ assets: [{ ...linked, institution: renamed }], customInstitutions: [renamed] });

  await act(async () => {
    expect(await vault.saveCustomInstitutions([])).toBe(false);
  });

  expect(vault.saveVaultError).toContain('in use');
});

it('protects units referenced by assets or custom asset-type defaults', async () => {
  const unit = { id: 'custom:barrel' as const, displayName: 'Barrel', displayDescription: '', displayGroupRawValue: 'tangible' as const };
  const type = { id: 'custom:oil' as const, displayName: 'Oil', displayDescription: '', displayGroupRawValue: 'tangible' as const, defaultUnitType: unit.id };
  vi.mocked(loadVaultEnvelope).mockResolvedValue(createPlainVault([asset], [type], [], [], { unitTypes: [unit] }));
  await mount();

  await act(async () => {
    expect(await vault.saveCustomUnits([])).toBe(false);
  });

  expect(vault.saveVaultError).toContain('in use');

  await act(async () => {
    expect(await vault.saveCustomUnits([{ ...unit, displayName: 'Oil barrel' }])).toBe(true);
  });

  expect(vault.state).toMatchObject({ catalogs: { unitTypes: [{ ...unit, displayName: 'Oil barrel' }] } });
});

it('updates asset-change history in the same period and keeps explicit clearing empty until resume', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2027, 4, 10, 12));
  schedule = { interval: 'monthly', currency: 'USD', customRates: {} };
  const periodic = { at: new Date(2027, 4, 1).getTime(), total: '10.00', currency: 'USD' as const, trigger: 'appLaunch' as const };
  vi.mocked(loadVaultEnvelope).mockResolvedValue(createPlainVault([asset], [], [periodic]));
  await mount();

  await act(async () => {
    expect(await vault.saveAssets([{ ...asset, value: 200n }])).toBe(true);
  });

  expect(vault.state).toMatchObject({ snapshots: [periodic, { total: '2.00', trigger: 'assetsChanged' }] });

  await act(async () => {
    expect(await vault.saveAssets([{ ...asset, value: 300n }])).toBe(true);
  });

  expect(vault.state).toMatchObject({ snapshots: [periodic, { total: '3.00', trigger: 'assetsChanged' }] });

  await act(async () => {
    expect(await vault.clearSnapshotHistory()).toBe(true);
    await vi.advanceTimersByTimeAsync(60000);
  });

  expect(vault.state).toMatchObject({ snapshots: [], assets: [{ ...asset, value: 300n }] });

  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
  });

  expect(vault.state).toMatchObject({ snapshots: [{ total: '3.00', trigger: 'appForeground' }] });
});

it('preserves saved rates if a later write fails and supports retry', async () => {
  await mount();

  await act(async () => {
    expect(await vault.saveCustomExchangeRates({ EUR: '85.12345678901234567890' })).toBe(true);
  });

  expect(vault.state).toMatchObject({ catalogs: { exchangeRates: { EUR: '85.12345678901234567890' } } });
  vi.mocked(saveVaultEnvelope).mockRejectedValueOnce(new Error('Storage full'));

  await act(async () => {
    expect(await vault.saveCustomExchangeRates({ EUR: '90' })).toBe(false);
  });

  expect(vault.state).toMatchObject({ catalogs: { exchangeRates: { EUR: '85.12345678901234567890' } } });

  await act(async () => {
    expect(await vault.saveCustomExchangeRates({ EUR: '90' })).toBe(true);
  });

  expect(vault.state).toMatchObject({ catalogs: { exchangeRates: { EUR: '90' } } });
});
