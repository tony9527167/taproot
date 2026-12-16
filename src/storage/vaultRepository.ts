import { validateStoredVaultEnvelope, type StoredVaultEnvelope } from './vaultEnvelope';

const DB_NAME = 'taproot';
const DB_VERSION = 1;
const STORE_NAME = 'vaults';
const VAULT_KEY = 'primary';

export function loadVaultEnvelope(): Promise<StoredVaultEnvelope | null> {
  return transaction('readonly', (store) => {
    const request = store.get(VAULT_KEY);
    return () => {
      const value: unknown = request.result;
      return value === undefined ? null : validateStoredVaultEnvelope(value);
    };
  });
}

/** Read the stored value without decoding its payload, for legacy migration. */
export function loadRawVaultEnvelope(): Promise<unknown> {
  return transaction('readonly', (store) => {
    const request = store.get(VAULT_KEY);
    return () => {
      const value: unknown = request.result;
      return value === undefined ? null : value;
    };
  });
}

export async function createVaultEnvelope(envelope: StoredVaultEnvelope): Promise<void> {
  const candidate = validateStoredVaultEnvelope(envelope);
  if (candidate.revision !== 0) {
    throw new Error('A new vault must start at revision 0.');
  }
  await transaction('readwrite', (store) => {
    // add rejects an existing vault rather than overwriting it.
    store.add(candidate, VAULT_KEY);
    return () => undefined;
  });
}

async function writeVaultEnvelope(envelope: StoredVaultEnvelope, expectedRevision: number, readCurrentRevision: (value: unknown) => number): Promise<void> {
  const candidate = validateStoredVaultEnvelope(envelope);
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0 || expectedRevision >= Number.MAX_SAFE_INTEGER) {
    throw new Error('Invalid expected revision.');
  }
  if (candidate.revision !== expectedRevision + 1) {
    throw new Error('Candidate revision must equal the expected revision plus one.');
  }
  await transaction('readwrite', (store, abort) => {
    const request = store.get(VAULT_KEY);
    request.onsuccess = () => {
      try {
        const value: unknown = request.result;
        if (value === undefined) throw new Error('No saved vault exists.');
        if (readCurrentRevision(value) !== expectedRevision) {
          throw new Error('Vault revision conflict. Reload before saving.');
        }
        // Keep comparison and replacement within this same transaction.
        store.put(candidate, VAULT_KEY);
      } catch (error) {
        abort(error);
      }
    };
    return () => undefined;
  });
}

export function saveVaultEnvelope(envelope: StoredVaultEnvelope, expectedRevision: number): Promise<void> {
  return writeVaultEnvelope(envelope, expectedRevision, (value) => validateStoredVaultEnvelope(value).revision);
}

/**
 * Replace a legacy stored vault during migration. The current payload cannot be
 * decoded yet, so only its envelope header is checked before the atomic write.
 */
export function replaceVaultEnvelope(envelope: StoredVaultEnvelope, expectedRevision: number): Promise<void> {
  return writeVaultEnvelope(envelope, expectedRevision, readLegacyEnvelopeRevision);
}

function readLegacyEnvelopeRevision(value: unknown): number {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('envelope: expected an object.');
  const source = value as Record<string, unknown>;
  if (source.envelopeVersion !== 1) throw new Error('Unsupported envelopeVersion.');
  if (typeof source.revision !== 'number' || !Number.isSafeInteger(source.revision) || source.revision < 0) throw new Error('Invalid stored revision.');
  return source.revision;
}

/** Resolve only after commit. Every operation owns and closes its connection. */
async function transaction<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore, abort: (error: unknown) => void) => () => T): Promise<T> {
  const db = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, mode);
      let failure: unknown;
      let result: () => T;
      const abort = (error: unknown) => {
        failure = error;
        tx.abort();
      };
      tx.onabort = () => reject(failure ?? tx.error ?? new Error('Vault transaction aborted.'));
      tx.oncomplete = () => {
        try {
          resolve(result());
        } catch (error) {
          reject(error);
        }
      };
      try {
        result = action(tx.objectStore(STORE_NAME), abort);
      } catch (error) {
        abort(error);
      }
    });
  } finally {
    db.close();
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const rq = globalThis.indexedDB.open(DB_NAME, DB_VERSION);
    let blocked = false;

    rq.onupgradeneeded = () => {
      const db = rq.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    rq.onerror = () => {
      reject(rq.error ?? new Error('Failed to open vault storage.'));
    };

    rq.onblocked = () => {
      blocked = true;
      reject(new Error('Close other Taproot tabs and try again.'));
    };

    rq.onsuccess = () => {
      const db = rq.result;

      // A blocked request can succeed later, after its promise rejected.
      if (blocked) {
        db.close();
        return;
      }

      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}
