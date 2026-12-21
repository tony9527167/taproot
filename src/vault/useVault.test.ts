import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadInitialVaultState } from './useVault';
import { createVaultEnvelope, loadVaultEnvelope } from '../storage/vaultRepository';
import { createPlainVault, createEncryptedVault } from '../storage/vaultEnvelope';
import type { Asset } from '../models/asset';

vi.mock('../storage/vaultRepository', () => ({ createVaultEnvelope: vi.fn(), loadVaultEnvelope: vi.fn() }));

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

beforeEach(() => vi.resetAllMocks());

describe('initial vault loading', () => {
  it('creates a plain empty vault only when storage is empty', async () => {
    vi.mocked(loadVaultEnvelope).mockResolvedValue(null);
    vi.mocked(createVaultEnvelope).mockResolvedValue();
    const envelope = createPlainVault();

    expect(await loadInitialVaultState()).toEqual({
      status: 'ready',
      envelope,
      assets: [],
      snapshots: [],
      customAssetTypes: [],
      customInstitutions: [],
      catalogs: { unitTypes: [], cryptocurrencies: [], exchangeRates: {} },
    });
    expect(createVaultEnvelope).toHaveBeenCalledExactlyOnceWith(envelope);
  });

  it('restores existing assets and revision without writing on startup', async () => {
    const envelope = { ...createPlainVault([asset]), revision: 7 };
    vi.mocked(loadVaultEnvelope).mockResolvedValue(envelope);

    expect(await loadInitialVaultState()).toEqual({
      status: 'ready',
      envelope,
      assets: [asset],
      snapshots: [],
      customAssetTypes: [],
      customInstitutions: [],
      catalogs: { unitTypes: [], cryptocurrencies: [], exchangeRates: {} },
    });
    expect(createVaultEnvelope).not.toHaveBeenCalled();
  });

  it('preserves an encrypted vault and reports the locked state', async () => {
    const { envelope } = await createEncryptedVault('example-password', [asset]);
    vi.mocked(loadVaultEnvelope).mockResolvedValue(envelope);

    expect(await loadInitialVaultState()).toEqual({ status: 'locked' });
    expect(createVaultEnvelope).not.toHaveBeenCalled();
  });

  it('reloads the winning vault after concurrent first-time creation', async () => {
    const envelope = createPlainVault([asset]);
    vi.mocked(loadVaultEnvelope).mockResolvedValueOnce(null).mockResolvedValueOnce(envelope);
    vi.mocked(createVaultEnvelope).mockRejectedValue(new DOMException('Vault already exists', 'ConstraintError'));

    expect(await loadInitialVaultState()).toEqual({
      status: 'ready',
      envelope,
      assets: [asset],
      snapshots: [],
      customAssetTypes: [],
      customInstitutions: [],
      catalogs: { unitTypes: [], cryptocurrencies: [], exchangeRates: {} },
    });
    expect(loadVaultEnvelope).toHaveBeenCalledTimes(2);
    expect(createVaultEnvelope).toHaveBeenCalledTimes(1);
  });

  it('preserves an encrypted vault created by another tab', async () => {
    const { envelope } = await createEncryptedVault('example-password');
    vi.mocked(loadVaultEnvelope).mockResolvedValueOnce(null).mockResolvedValueOnce(envelope);
    vi.mocked(createVaultEnvelope).mockRejectedValue(new DOMException('Vault already exists', 'ConstraintError'));

    expect(await loadInitialVaultState()).toEqual({ status: 'locked' });
  });

  it('does not treat a load failure as an empty database', async () => {
    const error = new Error('Invalid stored envelope');
    vi.mocked(loadVaultEnvelope).mockRejectedValue(error);

    await expect(loadInitialVaultState()).rejects.toBe(error);
    expect(createVaultEnvelope).not.toHaveBeenCalled();
  });

  it('propagates creation failures without replacing or reloading data', async () => {
    const error = new DOMException('Storage full', 'QuotaExceededError');
    vi.mocked(loadVaultEnvelope).mockResolvedValue(null);
    vi.mocked(createVaultEnvelope).mockRejectedValue(error);

    await expect(loadInitialVaultState()).rejects.toBe(error);
    expect(loadVaultEnvelope).toHaveBeenCalledTimes(1);
  });

  it('reports a missing vault after a creation conflict', async () => {
    vi.mocked(loadVaultEnvelope).mockResolvedValue(null);
    vi.mocked(createVaultEnvelope).mockRejectedValue(new DOMException('Vault already exists', 'ConstraintError'));

    await expect(loadInitialVaultState()).rejects.toThrow('not found');
    expect(createVaultEnvelope).toHaveBeenCalledTimes(1);
  });

  it('propagates failure while reloading after a creation conflict', async () => {
    const error = new Error('Database unavailable');
    vi.mocked(loadVaultEnvelope).mockResolvedValueOnce(null).mockRejectedValueOnce(error);
    vi.mocked(createVaultEnvelope).mockRejectedValue(new DOMException('Vault already exists', 'ConstraintError'));

    await expect(loadInitialVaultState()).rejects.toBe(error);
  });
});
