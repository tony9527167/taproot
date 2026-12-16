// @vitest-environment happy-dom
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { loadInitialVaultState } from './useVault';
import { loadVaultEnvelope } from './storage/vaultRepository';

const v1Payload = {
  schemaVersion: 1,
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
      if (!request.result.objectStoreNames.contains('vaults')) request.result.createObjectStore('vaults');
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

it('converts a locally stored v1 vault to v2 on first load', async () => {
  await writeRaw({ envelopeVersion: 1, revision: 5, encryption: { name: 'none' }, payload: JSON.stringify(v1Payload) });

  const state = await loadInitialVaultState();

  expect(state.status).toBe('ready');
  if (state.status !== 'ready') return;
  expect(state.assets[0].value).toBe(12345n);
  const stored = await loadVaultEnvelope();
  if (!stored || !('payload' in stored)) throw new Error('Expected a plain vault.');
  expect(JSON.parse(stored.payload).schemaVersion).toBe(2);
  expect(stored.revision).toBe(6);
});
