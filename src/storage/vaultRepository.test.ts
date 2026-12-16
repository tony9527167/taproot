// cspell:words unstub
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createVaultEnvelope, loadRawVaultEnvelope, loadVaultEnvelope, replaceVaultEnvelope, saveVaultEnvelope } from './vaultRepository';
import { createPlainVault, createEncryptedVault, readPlainVaultAssets, savePlainVault, type PlainVaultEnvelopeV1 } from './vaultEnvelope';
import type { Asset } from '../models/asset';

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

// Isolate each test's database without altering browser-production code.
beforeEach(() => vi.stubGlobal('indexedDB', new IDBFactory()));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function rawDatabase(version = 1): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('taproot', version);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('vaults')) request.result.createObjectStore('vaults');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function writeRaw(value: unknown): Promise<void> {
  const db = await rawDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('vaults', 'readwrite');
      tx.objectStore('vaults').put(value, 'primary');
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

describe('vault repository', () => {
  it('returns null for an empty database', async () => {
    expect(await loadVaultEnvelope()).toBeNull();
    expect(await loadRawVaultEnvelope()).toBeNull();
  });

  it('reads raw stored data without decoding the payload', async () => {
    const legacy = { envelopeVersion: 1, revision: 2, encryption: { name: 'none' }, payload: '{"schemaVersion":1,"assets":[]}' };
    await writeRaw(legacy);

    expect(await loadRawVaultEnvelope()).toEqual(legacy);
    await expect(loadVaultEnvelope()).rejects.toThrow('unsupported vault payload version.');
  });

  it('creates and reloads a plain vault with exact financial values', async () => {
    const envelope = createPlainVault([asset]);
    await createVaultEnvelope(envelope);
    expect(await loadVaultEnvelope()).toEqual(envelope);
    expect(readPlainVaultAssets(await loadVaultEnvelope())).toEqual([asset]);
  });

  it('stores encrypted envelopes without decrypting them', async () => {
    const { envelope, session } = await createEncryptedVault('example-password', [asset]);
    await createVaultEnvelope(envelope);
    session.lock();
    expect(await loadVaultEnvelope()).toEqual(envelope);
  });

  it('rejects duplicate creation without replacing saved data', async () => {
    const original = createPlainVault([asset]);
    await createVaultEnvelope(original);
    await expect(createVaultEnvelope(createPlainVault())).rejects.toThrow();
    expect(await loadVaultEnvelope()).toEqual(original);
  });

  it('requires revision zero when creating', async () => {
    await expect(createVaultEnvelope({ ...createPlainVault(), revision: 1 })).rejects.toThrow('revision 0');
    expect(await loadVaultEnvelope()).toBeNull();
  });

  it('saves only the next revision', async () => {
    const original = createPlainVault([asset]);
    const next = savePlainVault(original, [{ ...asset, note: 'Updated' }]);
    await createVaultEnvelope(original);
    await saveVaultEnvelope(next, 0);
    expect(await loadVaultEnvelope()).toEqual(next);
  });

  it('replaces a legacy stored vault without decoding its old payload', async () => {
    const legacy = { envelopeVersion: 1, revision: 2, encryption: { name: 'none' }, payload: '{"schemaVersion":1,"assets":[]}' };
    const migrated: PlainVaultEnvelopeV1 = {
      envelopeVersion: 1,
      revision: 3,
      encryption: { name: 'none' },
      payload:
        '{"schemaVersion":2,"assets":[],"snapshots":[],"metadata":{"assetTypes":[],"institutions":[],"unitTypes":[],"cryptocurrencies":[],"exchangeRates":{}}}',
    };
    await writeRaw(legacy);

    await replaceVaultEnvelope(migrated, 2);

    expect(await loadVaultEnvelope()).toEqual(migrated);
  });

  it('rejects replacing a legacy vault at a stale revision', async () => {
    await writeRaw({ envelopeVersion: 1, revision: 5, encryption: { name: 'none' }, payload: '{"schemaVersion":1,"assets":[]}' });
    const migrated: PlainVaultEnvelopeV1 = {
      envelopeVersion: 1,
      revision: 3,
      encryption: { name: 'none' },
      payload:
        '{"schemaVersion":2,"assets":[],"snapshots":[],"metadata":{"assetTypes":[],"institutions":[],"unitTypes":[],"cryptocurrencies":[],"exchangeRates":{}}}',
    };

    await expect(replaceVaultEnvelope(migrated, 2)).rejects.toThrow('conflict');
  });

  it('rejects saving a missing vault', async () => {
    await expect(saveVaultEnvelope(savePlainVault(createPlainVault(), []), 0)).rejects.toThrow('No saved vault');
    expect(await loadVaultEnvelope()).toBeNull();
  });

  it('rejects a stale revision and preserves the current vault', async () => {
    const initial = createPlainVault();
    const first = savePlainVault(initial, [asset]);
    await createVaultEnvelope(initial);
    await saveVaultEnvelope(first, 0);
    await expect(saveVaultEnvelope(savePlainVault(initial, []), 0)).rejects.toThrow('conflict');
    expect(await loadVaultEnvelope()).toEqual(first);
  });

  it('commits exactly one of two concurrent writes at the same expected revision', async () => {
    const initial = createPlainVault();
    await createVaultEnvelope(initial);
    const candidates = [savePlainVault(initial, [asset]), savePlainVault(initial, [])];
    const results = await Promise.allSettled(candidates.map((candidate) => saveVaultEnvelope(candidate, 0)));
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1);
    const winner = results.findIndex((result) => result.status === 'fulfilled');
    expect(await loadVaultEnvelope()).toEqual(candidates[winner]);
  });

  it.each([-1, 0.5, Number.NaN, Infinity, Number.MAX_SAFE_INTEGER])('rejects expected revision %s', async (revision) => {
    await expect(saveVaultEnvelope({ ...createPlainVault(), revision: 1 }, revision)).rejects.toThrow('expected revision');
  });

  it.each([0, 2])('rejects candidate revision %s when expecting zero', async (revision) => {
    await expect(saveVaultEnvelope({ ...createPlainVault(), revision }, 0)).rejects.toThrow('Candidate revision');
  });

  it('rejects corrupted stored data rather than treating it as an empty vault', async () => {
    await writeRaw(null);
    await expect(loadVaultEnvelope()).rejects.toThrow();
    await expect(saveVaultEnvelope({ ...createPlainVault(), revision: 1 }, 0)).rejects.toThrow();
    await expect(loadVaultEnvelope()).rejects.toThrow();
  });

  it('rejects an abort after a successful write request and rolls it back', async () => {
    const initial = createPlainVault([asset]);
    await createVaultEnvelope(initial);
    const originalPut = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, value, key) {
      const request = originalPut.call(this, value, key);
      request.addEventListener('success', () => this.transaction.abort());
      return request;
    });
    await expect(saveVaultEnvelope(savePlainVault(initial, []), 0)).rejects.toThrow();
    expect(await loadVaultEnvelope()).toEqual(initial);
  });

  it('propagates database-open errors', async () => {
    const db = await rawDatabase(2);
    db.close();
    await expect(loadVaultEnvelope()).rejects.toThrow();
  });

  it('does not report success if IndexedDB is unavailable', async () => {
    vi.stubGlobal('indexedDB', undefined);
    await expect(loadVaultEnvelope()).rejects.toThrow();
    await expect(createVaultEnvelope(createPlainVault())).rejects.toThrow();
  });

  it('closes connections so a later database upgrade can complete', async () => {
    await createVaultEnvelope(createPlainVault());
    await loadVaultEnvelope();
    const db = await rawDatabase(2);
    expect(db.version).toBe(2);
    db.close();
  });
});
