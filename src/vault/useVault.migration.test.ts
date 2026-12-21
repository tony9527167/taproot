// @vitest-environment happy-dom
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadInitialVaultState } from './useVault';
import { createVaultEnvelope, loadVaultEnvelope } from '../storage/vaultRepository';
import { createPlainVault } from '../storage/vaultEnvelope';

const v1Payload = {
  version: 1,
  assets: [
    {
      id: '550e8400-e29b-41d4-a716-446655440000',
      type: 'cash',
      value: '12345',
      currency: 'USD',
      currencyScale: 2,
      quantity: '1',
      quantityScale: 0,
      unitType: 'unit',
      symbol: '',
      note: 'legacy asset',
    },
  ],
  snapshots: [],
  customAssetTypes: [],
  customInstitutions: [],
  catalogs: {},
};

beforeEach(() => vi.stubGlobal('indexedDB', new IDBFactory()));
afterEach(() => vi.unstubAllGlobals());

async function writeRaw(value: unknown): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('taproot', 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('vaults')) {
        request.result.createObjectStore('vaults');
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('vaults', 'readwrite');
      tx.objectStore('vaults').put(value, 'primary');
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    };
    request.onerror = () => reject(request.error);
  });
}

it.each([0, 1])('rejects a stored v%s vault without modifying it', async (version) => {
  const stored = { envelopeVersion: 1, revision: 5, encryption: { name: 'none' }, payload: JSON.stringify({ ...v1Payload, version }) };
  await writeRaw(stored);

  await expect(loadInitialVaultState()).rejects.toThrow('unsupported vault payload version.');

  const request = indexedDB.open('taproot', 1);
  const value = await new Promise<unknown>((resolve, reject) => {
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction('vaults', 'readonly');
      const read = transaction.objectStore('vaults').get('primary');
      transaction.oncomplete = () => {
        db.close();
        resolve(read.result);
      };
      transaction.onabort = () => reject(transaction.error);
    };
    request.onerror = () => reject(request.error);
  });

  expect(value).toEqual(stored);
});

it('loads a v2 vault without rewriting its revision', async () => {
  const envelope = createPlainVault();
  await createVaultEnvelope(envelope);

  expect(await loadInitialVaultState()).toMatchObject({ status: 'ready', envelope });
  expect(await loadVaultEnvelope()).toEqual(envelope);
});
