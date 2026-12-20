import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Asset } from '../models/asset';
import { decryptPayload, encryptPayload, deriveVaultKey } from './vaultCrypto';
import { createEncryptedVault, decodeBase64, encodeBase64, sealVault, unlockVault, validateVaultEnvelope, VAULT_KDF_ITERATIONS } from './vaultEnvelope';
import type { SealedVault } from './vaultEnvelope';
import { createPlainVault, readPlainVaultAssets, savePlainVault, validateStoredVaultEnvelope } from './vaultEnvelope';

const asset: Asset = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  type: 'cash',
  value: 9007199254740993n,
  currency: 'USD',
  currencyScale: 2,
  quantity: 9223372036854775807n,
  quantityScale: 18,
  unitType: 'unit',
  symbol: '',
  note: 'Savings 💰',
};
const password = 'example-password';

describe('plain vault envelopes', () => {
  it('creates and reloads assets without passwords or cryptography', () => {
    const spy = vi.spyOn(globalThis.crypto.subtle, 'deriveKey');
    try {
      const envelope = createPlainVault([asset]);
      expect(envelope.encryption.name).toBe('none');
      expect(envelope.revision).toBe(0);
      expect(readPlainVaultAssets(JSON.parse(JSON.stringify(envelope)))).toEqual([asset]);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it('supports an empty default vault', () => {
    expect(readPlainVaultAssets(createPlainVault())).toEqual([]);
  });

  it('prepares a candidate with the next revision without changing the previous envelope', () => {
    const original = createPlainVault([asset]);
    const edited = { ...asset, value: 9223372036854775807n };
    const candidate = savePlainVault(original, [edited]);
    expect(candidate.revision).toBe(1);
    expect(readPlainVaultAssets(candidate)).toEqual([edited]);
    expect(original.revision).toBe(0);
    expect(readPlainVaultAssets(original)).toEqual([asset]);
    expect(() => savePlainVault(original, [{ ...asset, value: -1n }])).toThrow();
    expect(readPlainVaultAssets(original)).toEqual([asset]);
  });

  it.each([
    { envelopeVersion: 2 },
    { revision: -1 },
    { revision: 0.5 },
    { payload: null },
    { payload: '{}' },
    { payload: '{' },
    { kdf: {} },
    { ciphertext: '' },
    { encryption: { name: 'unknown' } },
  ])('rejects malformed plain envelopes %j', (overrides) => {
    expect(() => readPlainVaultAssets({ ...createPlainVault(), ...overrides })).toThrow();
  });

  it('rejects revision overflow', () => {
    expect(() => savePlainVault({ ...createPlainVault(), revision: Number.MAX_SAFE_INTEGER }, [])).toThrow('overflow');
  });

  it('does not send plain envelopes to the encrypted unlock path', async () => {
    await expect(unlockVault(password, createPlainVault())).rejects.toThrow();
  });
});

describe('Base64', () => {
  it.each([[], [0], [0, 255], [0, 1, 127, 128, 255]])('round trips bytes %j', (...values) => {
    const bytes = new Uint8Array(values);
    expect(decodeBase64(encodeBase64(bytes))).toEqual(bytes);
  });
  it.each(['!', 'AA', 'AA===', ' AA==', 'AB==', 'AA==\n', '____'])('rejects invalid or non-canonical Base64 %j', (value) => {
    expect(() => decodeBase64(value)).toThrow('Base64');
  });
});

describe('vault envelopes', () => {
  let created: SealedVault;
  beforeAll(async () => {
    created = await createEncryptedVault(password, [asset]);
  });

  it('recognizes encrypted storage and never opens or saves it as plain', () => {
    expect(validateStoredVaultEnvelope(created.envelope)).toEqual(created.envelope);
    expect(() => readPlainVaultAssets(created.envelope)).toThrow('password');
    expect(() => savePlainVault(created.envelope, [])).toThrow('password');
    expect(() => validateStoredVaultEnvelope({ ...created.envelope, payload: '{}' })).toThrow('plaintext');
  });

  it('uses the production work factor and carries no plaintext or key', () => {
    expect(created.envelope.kdf.iterations).toBe(VAULT_KDF_ITERATIONS);
    const json = JSON.stringify(created.envelope);
    expect(json).not.toContain(password);
    expect(json).not.toContain(asset.note);
    expect(json).not.toContain(asset.value.toString());
    expect(() => JSON.stringify(created.session)).toThrow('serialized');
  });

  it('creates, reloads, unlocks, saves and unlocks with exact financial values', async () => {
    const session = await unlockVault(password, JSON.parse(JSON.stringify(created.envelope)));
    expect(session.assets).toEqual([asset]);
    const edited = { ...asset, value: 9223372036854775807n, note: 'Updated' };
    const saved = await sealVault(session, [edited]);
    expect(saved.envelope.revision).toBe(1);
    expect(saved.envelope.kdf).toEqual(created.envelope.kdf);
    expect(saved.envelope.encryption.iv).not.toBe(created.envelope.encryption.iv);
    expect(session.revision).toBe(0);
    expect(session.assets).toEqual([asset]);
    session.lock();
    expect(() => session.assets).toThrow('locked');
    await expect(sealVault(session, [asset])).rejects.toThrow('locked');
    const reloaded = await unlockVault(password, JSON.parse(JSON.stringify(saved.envelope)));
    expect(reloaded.assets).toEqual([edited]);
  });

  it('does not let callers mutate session assets or metadata through returned objects', async () => {
    const candidate = await sealVault(created.session, [asset]);
    candidate.envelope.kdf.salt = '';
    candidate.session.assets[0].note = 'Changed';
    expect(candidate.session.assets).toEqual([asset]);
    const next = await sealVault(candidate.session, [asset]);
    expect(next.envelope.kdf.salt).toBe(created.envelope.kdf.salt);
  });

  it('creates independent salts and supports empty vaults', async () => {
    const empty = await createEncryptedVault(password);
    expect(empty.envelope.kdf.salt).not.toBe(created.envelope.kdf.salt);
    expect((await unlockVault(password, empty.envelope)).assets).toEqual([]);
  });

  it('rejects a wrong password', async () => {
    await expect(unlockVault('wrong-password', created.envelope)).rejects.toThrow();
  });

  it.each(['revision', 'salt', 'iterations', 'iv', 'ciphertext'] as const)('rejects tampered %s', async (field) => {
    const envelope = structuredClone(created.envelope);
    if (field === 'revision') {
      envelope.revision++;
    }
    if (field === 'iterations') {
      envelope.kdf.iterations++;
    }
    if (field === 'salt' || field === 'iv' || field === 'ciphertext') {
      const encoded = field === 'salt' ? envelope.kdf.salt : field === 'iv' ? envelope.encryption.iv : envelope.ciphertext;
      const bytes = decodeBase64(encoded);
      bytes[0] ^= 1;
      if (field === 'salt') {
        envelope.kdf.salt = encodeBase64(bytes);
      }
      if (field === 'iv') {
        envelope.encryption.iv = encodeBase64(bytes);
      }
      if (field === 'ciphertext') {
        envelope.ciphertext = encodeBase64(bytes);
      }
    }
    await expect(unlockVault(password, envelope)).rejects.toThrow();
  });

  it('accepts reordered envelope properties', async () => {
    const original = created.envelope;
    const reordered = {
      ciphertext: original.ciphertext,
      encryption: original.encryption,
      kdf: { salt: original.kdf.salt, iterations: original.kdf.iterations, hash: original.kdf.hash, name: original.kdf.name },
      revision: original.revision,
      envelopeVersion: original.envelopeVersion,
    };
    expect((await unlockVault(password, reordered)).assets).toEqual([asset]);
  });

  it('rejects invalid decrypted JSON through the payload codec', async () => {
    const envelope = structuredClone(created.envelope);
    const key = await deriveVaultKey(password, decodeBase64(envelope.kdf.salt), envelope.kdf.iterations);
    const aad = new TextEncoder().encode(
      JSON.stringify(['taproot-vault', 1, 0, 'PBKDF2', 'SHA-256', envelope.kdf.iterations, envelope.kdf.salt, 'AES-GCM', 128])
    );
    // Establish that this fixture uses the same authenticated metadata before replacing plaintext.
    expect(await decryptPayload({ iv: decodeBase64(envelope.encryption.iv), ciphertext: decodeBase64(envelope.ciphertext).buffer }, key, aad)).toContain(
      'version'
    );
    const invalid = await encryptPayload('{"version":1,"assets":[]}', key, aad);
    envelope.encryption.iv = encodeBase64(invalid.iv);
    envelope.ciphertext = encodeBase64(new Uint8Array(invalid.ciphertext));
    await expect(unlockVault(password, envelope)).rejects.toThrow('unsupported vault payload version.');
  });

  it.each([
    { envelopeVersion: 2 },
    { revision: -1 },
    { revision: 0.5 },
    { revision: Number.MAX_SAFE_INTEGER + 1 },
    { kdf: null },
    { encryption: [] },
    { ciphertext: 'AA==' },
    { ciphertext: '?' },
  ])('rejects invalid envelope fields before key derivation: %j', async (overrides) => {
    const spy = vi.spyOn(globalThis.crypto.subtle, 'deriveKey');
    try {
      await expect(unlockVault(password, { ...created.envelope, ...overrides })).rejects.toThrow();
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it.each([0, 1, 599999, 2000001, 1.5, Number.NaN, Infinity, '600000'])('rejects invalid iterations %s before deriving', async (iterations) => {
    await expect(unlockVault(password, { ...created.envelope, kdf: { ...created.envelope.kdf, iterations } })).rejects.toThrow('iterations');
  });

  it.each([{ name: 'scrypt' }, { hash: 'SHA-1' }, { salt: encodeBase64(new Uint8Array(15)) }, { salt: '' }])('rejects invalid KDF settings %j', (overrides) => {
    expect(() => validateVaultEnvelope({ ...created.envelope, kdf: { ...created.envelope.kdf, ...overrides } })).toThrow();
  });

  it.each([{ name: 'AES-CBC' }, { iv: encodeBase64(new Uint8Array(11)) }, { iv: '' }])('rejects invalid encryption settings %j', (overrides) => {
    expect(() => validateVaultEnvelope({ ...created.envelope, encryption: { ...created.envelope.encryption, ...overrides } })).toThrow();
  });

  it.each([null, [], '', 1, {}])('rejects malformed envelopes %j', (value) => {
    expect(() => validateVaultEnvelope(value)).toThrow();
  });

  it('discards a candidate when the session locks during encryption', async () => {
    const candidate = await sealVault(created.session, [asset]);
    const saving = sealVault(candidate.session, [asset]);
    candidate.session.lock();
    await expect(saving).rejects.toThrow('locked while saving');
    expect(() => candidate.session.assets).toThrow('locked');
  });

  it('preserves the current session after a failed candidate save', async () => {
    await expect(sealVault(created.session, [{ ...asset, value: -1n }])).rejects.toThrow();
    expect(created.session.revision).toBe(0);
    expect(created.session.assets).toEqual([asset]);
  });
});
