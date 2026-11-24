// cspell:words unstub
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { create, load, save } from './vaultRepository';
import { createPlainVault, createVault, openPlainVault, savePlainVault } from './vaultEnvelope';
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
    expect(await load()).toBeNull();
  });

  it('creates and reloads a plain vault with exact financial values', async () => {
    const envelope = createPlainVault([asset]);
    await create(envelope);
    expect(await load()).toEqual(envelope);
    expect(openPlainVault(await load())).toEqual([asset]);
  });

  it('stores encrypted envelopes without decrypting them', async () => {
    const { envelope, session } = await createVault('example-password', [asset]);
    await create(envelope);
    session.lock();
    expect(await load()).toEqual(envelope);
  });

  it('rejects duplicate creation without replacing saved data', async () => {
    const original = createPlainVault([asset]);
    await create(original);
    await expect(create(createPlainVault())).rejects.toThrow();
    expect(await load()).toEqual(original);
  });

  it('requires revision zero when creating', async () => {
    await expect(create({ ...createPlainVault(), revision: 1 })).rejects.toThrow('revision 0');
    expect(await load()).toBeNull();
  });

  it('saves only the next revision', async () => {
    const original = createPlainVault([asset]);
    const next = savePlainVault(original, [{ ...asset, note: 'Updated' }]);
    await create(original);
    await save(next, 0);
    expect(await load()).toEqual(next);
  });

  it('rejects saving a missing vault', async () => {
    await expect(save(savePlainVault(createPlainVault(), []), 0)).rejects.toThrow('No saved vault');
    expect(await load()).toBeNull();
  });

  it('rejects a stale revision and preserves the current vault', async () => {
    const initial = createPlainVault();
    const first = savePlainVault(initial, [asset]);
    await create(initial);
    await save(first, 0);
    await expect(save(savePlainVault(initial, []), 0)).rejects.toThrow('conflict');
    expect(await load()).toEqual(first);
  });

  it('commits exactly one of two concurrent writes at the same expected revision', async () => {
    const initial = createPlainVault();
    await create(initial);
    const candidates = [savePlainVault(initial, [asset]), savePlainVault(initial, [])];
    const results = await Promise.allSettled(candidates.map((candidate) => save(candidate, 0)));
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1);
    const winner = results.findIndex((result) => result.status === 'fulfilled');
    expect(await load()).toEqual(candidates[winner]);
  });

  it.each([-1, 0.5, Number.NaN, Infinity, Number.MAX_SAFE_INTEGER])('rejects expected revision %s', async (revision) => {
    await expect(save({ ...createPlainVault(), revision: 1 }, revision)).rejects.toThrow('expected revision');
  });

  it.each([0, 2])('rejects candidate revision %s when expecting zero', async (revision) => {
    await expect(save({ ...createPlainVault(), revision }, 0)).rejects.toThrow('Candidate revision');
  });

  it('rejects corrupted stored data rather than treating it as an empty vault', async () => {
    await writeRaw(null);
    await expect(load()).rejects.toThrow();
    await expect(save({ ...createPlainVault(), revision: 1 }, 0)).rejects.toThrow();
    await expect(load()).rejects.toThrow();
  });

  it('rejects an abort after a successful write request and rolls it back', async () => {
    const initial = createPlainVault([asset]);
    await create(initial);
    const originalPut = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, value, key) {
      const request = originalPut.call(this, value, key);
      request.addEventListener('success', () => this.transaction.abort());
      return request;
    });
    await expect(save(savePlainVault(initial, []), 0)).rejects.toThrow();
    expect(await load()).toEqual(initial);
  });

  it('propagates database-open errors', async () => {
    const db = await rawDatabase(2);
    db.close();
    await expect(load()).rejects.toThrow();
  });

  it('does not report success if IndexedDB is unavailable', async () => {
    vi.stubGlobal('indexedDB', undefined);
    await expect(load()).rejects.toThrow();
    await expect(create(createPlainVault())).rejects.toThrow();
  });

  it('closes connections so a later database upgrade can complete', async () => {
    await create(createPlainVault());
    await load();
    const db = await rawDatabase(2);
    expect(db.version).toBe(2);
    db.close();
  });
});
