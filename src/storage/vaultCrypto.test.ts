import { describe, expect, it } from 'vitest';

import { decryptPayload, deriveVaultKey, encryptPayload } from './vaultCrypto';

describe('deriveVaultKey', () => {
  it('derives a non-exportable AES-GCM key', async () => {
    const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));

    // Low work factor for this unit test only.
    const key = await deriveVaultKey('example-password', salt, 1);

    expect(key.type).toBe('secret');
    expect(key.algorithm).toEqual({
      name: 'AES-GCM',
      length: 256,
    });
    expect(key.extractable).toBe(false);
    expect(key.usages).toEqual(['encrypt', 'decrypt']);
  });

  it('rejects an empty password', async () => {
    await expect(deriveVaultKey('', new Uint8Array(16), 1)).rejects.toThrow('Password');
  });

  it.each([0, 8, 15, 17])('rejects an invalid salt length: %s', async (length) => {
    await expect(deriveVaultKey('example-password', new Uint8Array(length), 1)).rejects.toThrow('Salt');
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])('rejects invalid iterations: %s', async (iterations) => {
    await expect(deriveVaultKey('example-password', new Uint8Array(16), iterations)).rejects.toThrow('Iterations');
  });
});

describe('payload encryption', () => {
  const metadata = new TextEncoder().encode('vault-envelope-v1');

  // Low work factor for unit tests only.
  const makeKey = (password = 'example-password') => deriveVaultKey(password, new Uint8Array(16), 1);

  it.each(['', 'Savings account', 'Savings 💰\n123.45'])('round trips plaintext %j with a reproducible derived key', async (plaintext) => {
    const encrypted = await encryptPayload(plaintext, await makeKey(), metadata);

    expect(encrypted.iv.byteLength).toBe(12);
    expect(encrypted.ciphertext.byteLength).toBe(new TextEncoder().encode(plaintext).byteLength + 16);
    expect(await decryptPayload(encrypted, await makeKey(), metadata)).toBe(plaintext);
  });

  it('generates different IVs and ciphertext for repeated encryption', async () => {
    const key = await makeKey();
    const first = await encryptPayload('Savings', key, metadata);
    const second = await encryptPayload('Savings', key, metadata);

    expect(first.iv).not.toEqual(second.iv);
    expect(new Uint8Array(first.ciphertext)).not.toEqual(new Uint8Array(second.ciphertext));
    expect(await decryptPayload(first, key, metadata)).toBe('Savings');
    expect(await decryptPayload(second, key, metadata)).toBe('Savings');
  });

  it('rejects a key derived from a different password', async () => {
    const encrypted = await encryptPayload('Savings', await makeKey(), metadata);

    await expect(decryptPayload(encrypted, await makeKey('different-password'), metadata)).rejects.toThrow();
  });

  it.each(['ciphertext', 'tag', 'iv', 'metadata'] as const)('rejects modified %s', async (target) => {
    const key = await makeKey();
    const encrypted = await encryptPayload('Savings', key, metadata);
    const changedMetadata = metadata.slice();
    const bytes = new Uint8Array(encrypted.ciphertext);

    if (target === 'ciphertext') {
      bytes[0] ^= 1;
    }
    if (target === 'tag') {
      bytes[bytes.length - 1] ^= 1;
    }
    if (target === 'iv') {
      encrypted.iv[0] ^= 1;
    }
    if (target === 'metadata') {
      changedMetadata[0] ^= 1;
    }

    await expect(decryptPayload(encrypted, key, changedMetadata)).rejects.toThrow();
  });

  it.each([0, 8, 11, 13, 16])('rejects an IV length of %s', async (length) => {
    const key = await makeKey();
    const encrypted = await encryptPayload('Savings', key, metadata);

    await expect(decryptPayload({ ...encrypted, iv: new Uint8Array(length) }, key, metadata)).rejects.toThrow('IV');
  });

  it('rejects truncated ciphertext', async () => {
    const key = await makeKey();
    const encrypted = await encryptPayload('Savings', key, metadata);

    await expect(decryptPayload({ ...encrypted, ciphertext: encrypted.ciphertext.slice(0, 15) }, key, metadata)).rejects.toThrow();
  });

  it('rejects authenticated bytes that are not valid UTF-8', async () => {
    const key = await makeKey();
    const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: metadata, tagLength: 128 }, key, new Uint8Array([0xff]));

    await expect(decryptPayload({ iv, ciphertext }, key, metadata)).rejects.toThrow();
  });
});
