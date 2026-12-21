import { TaprootLimitsV1 } from '../models/limitsV1';

export interface VaultEnvelopeV1 {
  envelopeVersion: 1;
  revision: number;
  kdf: {
    name: 'PBKDF2';
    hash: 'SHA-256';
    iterations: number;
    salt: string;
  };

  encryption: {
    name: 'AES-GCM';
    iv: string;
  };

  ciphertext: string;
}

export interface EncryptedPayload {
  iv: Uint8Array<ArrayBuffer>;
  ciphertext: ArrayBuffer;
}

export async function encryptPayload(plaintext: string, key: CryptoKey, additionalData: Uint8Array<ArrayBuffer>): Promise<EncryptedPayload> {
  // Generate a fresh IV for every encryption, including repeated saves.
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData, tagLength: 128 }, key, new TextEncoder().encode(plaintext));
  return { iv, ciphertext };
}

export async function decryptPayload(payload: EncryptedPayload, key: CryptoKey, additionalData: Uint8Array<ArrayBuffer>): Promise<string> {
  if (payload.iv.byteLength !== 12) {
    throw new Error('IV must contain 12 bytes.');
  }
  const plaintext = await globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv: payload.iv, additionalData, tagLength: 128 }, key, payload.ciphertext);
  return new TextDecoder('utf-8', { fatal: true }).decode(plaintext);
}

// ref: https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey
export async function deriveVaultKey(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<CryptoKey> {
  if (password.length === 0) {
    throw new Error('Password must not be empty.');
  }

  if (salt.byteLength !== 16) {
    throw new Error('Salt must contain 16 bytes.');
  }

  if (!Number.isSafeInteger(iterations) || iterations < TaprootLimitsV1.minPBKDF2Iterations) {
    throw new Error('Iterations must be a positive integer.');
  }

  const passwordBytes = new TextEncoder().encode(password);

  const keyMaterial = await globalThis.crypto.subtle.importKey('raw', passwordBytes, 'PBKDF2', false, ['deriveKey']);

  return globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations,
    },
    keyMaterial,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    ['encrypt', 'decrypt']
  );
}
