import type { VaultCatalogs } from '../models/vaultCatalogs';
import type { Institution } from '../models/institution';
import type { Snapshot } from '../models/snapshot';
import type { CustomAssetType } from '../models/customAssetType';
import type { Asset } from '../models/asset';
import { decodeVaultPayload, decodeVaultDocument, encodeVaultPayload } from './vaultCodec';
import { decryptPayload, deriveVaultKey, encryptPayload } from './vaultCrypto';
import type { VaultEnvelopeV1 } from './vaultCrypto';

// Web-specific policy; intentionally differs from TaprootLimitsV1.
// Preserve existing encrypted-envelope compatibility; benchmark before release.
export const VAULT_KDF_ITERATIONS = 600_000;
export const MAX_VAULT_KDF_ITERATIONS = 2_000_000;
export const MAX_VAULT_CIPHERTEXT_BYTES = 16 * 1024 * 1024;
const MAX_BASE64_LENGTH = 4 * Math.ceil(MAX_VAULT_CIPHERTEXT_BYTES / 3);

type Metadata = Omit<VaultEnvelopeV1, 'ciphertext' | 'encryption'>;

/** Default local storage mode: versioned codec JSON, with no password requirement. */
export interface PlainVaultEnvelopeV1 {
  envelopeVersion: 1;
  revision: number;
  encryption: { name: 'none' };
  payload: string;
}

export type StoredVaultEnvelope = PlainVaultEnvelopeV1 | VaultEnvelopeV1;

function validateRevision(revision: unknown): asserts revision is number {
  if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0) {
    throw new Error('Invalid revision.');
  }
}

function encodePlainPayload(
  assets: readonly Asset[],
  customAssetTypes: readonly CustomAssetType[] = [],
  snapshots: readonly Snapshot[] = [],
  customInstitutions?: readonly Institution[],
  catalogs?: VaultCatalogs
): string {
  const payload = encodeVaultPayload(assets, customAssetTypes, snapshots, customInstitutions, catalogs);
  if (new TextEncoder().encode(payload).byteLength + 16 > MAX_VAULT_CIPHERTEXT_BYTES) {
    throw new Error('Vault payload exceeds the supported size.');
  }
  return payload;
}

export function createPlainVault(
  assets: readonly Asset[] = [],
  customAssetTypes: readonly CustomAssetType[] = [],
  snapshots: readonly Snapshot[] = [],
  customInstitutions?: readonly Institution[],
  catalogs?: VaultCatalogs
): PlainVaultEnvelopeV1 {
  return {
    envelopeVersion: 1,
    revision: 0,
    encryption: { name: 'none' },
    payload: encodePlainPayload(assets, customAssetTypes, snapshots, customInstitutions, catalogs),
  };
}

/** Validate the explicit storage mode. Never fall back to plaintext after decryption fails. */
export function validateStoredVaultEnvelope(value: unknown): StoredVaultEnvelope {
  const source = object(value, 'envelope');
  const encryption = object(source.encryption, 'encryption');
  if (encryption.name !== 'none') {
    return validateVaultEnvelope(value);
  }
  if (source.envelopeVersion !== 1) {
    throw new Error('Unsupported envelopeVersion.');
  }
  validateRevision(source.revision);
  if (Object.hasOwn(source, 'kdf') || Object.hasOwn(source, 'ciphertext')) {
    throw new Error('Plain vault must not contain encrypted fields.');
  }
  if (typeof source.payload !== 'string') {
    throw new Error('payload: expected codec JSON text.');
  }
  if (source.payload.length > MAX_VAULT_CIPHERTEXT_BYTES || new TextEncoder().encode(source.payload).byteLength + 16 > MAX_VAULT_CIPHERTEXT_BYTES) {
    throw new Error('Vault payload exceeds the supported size.');
  }
  decodeVaultPayload(source.payload);
  return { envelopeVersion: 1, revision: source.revision, encryption: { name: 'none' }, payload: source.payload };
}

export function readPlainVaultAssets(value: unknown): Asset[] {
  const envelope = validateStoredVaultEnvelope(value);
  if (!('payload' in envelope)) {
    throw new Error('Encrypted vault requires password unlock.');
  }
  return decodeVaultPayload(envelope.payload);
}

/** Returns a candidate replacement; persistence must compare the stored revision atomically. */
export function savePlainVault(
  value: unknown,
  assets: readonly Asset[],
  customAssetTypes?: readonly CustomAssetType[],
  snapshots?: readonly Snapshot[],
  customInstitutions?: readonly Institution[],
  catalogs?: VaultCatalogs
): PlainVaultEnvelopeV1 {
  const envelope = validateStoredVaultEnvelope(value);
  if (!('payload' in envelope)) {
    throw new Error('Encrypted vault requires password unlock.');
  }
  if (envelope.revision === Number.MAX_SAFE_INTEGER) {
    throw new Error('Vault revision overflow.');
  }
  const previous = decodeVaultDocument(envelope.payload);
  return {
    envelopeVersion: 1,
    revision: envelope.revision + 1,
    encryption: { name: 'none' },
    payload: encodePlainPayload(
      assets,
      customAssetTypes ?? previous.customAssetTypes,
      snapshots ?? previous.snapshots,
      customInstitutions ?? previous.customInstitutions,
      catalogs ?? previous.catalogs
    ),
  };
}

export function encodeBase64(bytes: Uint8Array<ArrayBuffer>): string {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }
  return btoa(binary);
}

export function decodeBase64(value: string): Uint8Array<ArrayBuffer> {
  if (value.length > MAX_BASE64_LENGTH || value.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) {
    throw new Error('Invalid or oversized Base64 data.');
  }
  const binary = atob(value);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  if (encodeBase64(bytes) !== value) {
    throw new Error('Base64 must use canonical encoding.');
  }
  return bytes;
}

function object(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${path}: expected an object.`);
  }
  return value as Record<string, unknown>;
}

function binary(value: unknown, path: string, exactLength?: number): string {
  if (typeof value !== 'string') {
    throw new Error(`${path}: expected Base64 text.`);
  }
  if (exactLength !== undefined && value.length !== 4 * Math.ceil(exactLength / 3)) {
    throw new Error(`${path}: invalid encoded length.`);
  }
  const bytes = decodeBase64(value);
  if (exactLength !== undefined && bytes.length !== exactLength) {
    throw new Error(`${path}: invalid byte length.`);
  }
  if (path === 'ciphertext' && (bytes.length < 16 || bytes.length > MAX_VAULT_CIPHERTEXT_BYTES)) {
    throw new Error('ciphertext: invalid byte length.');
  }
  return value;
}

export function validateVaultEnvelope(value: unknown): VaultEnvelopeV1 {
  const source = object(value, 'envelope');
  const kdf = object(source.kdf, 'kdf');
  const encryption = object(source.encryption, 'encryption');
  if (source.envelopeVersion !== 1) {
    throw new Error('Unsupported envelopeVersion.');
  }
  validateRevision(source.revision);
  if (Object.hasOwn(source, 'payload')) {
    throw new Error('Encrypted vault must not contain a plaintext payload.');
  }
  if (kdf.name !== 'PBKDF2' || kdf.hash !== 'SHA-256') {
    throw new Error('Unsupported KDF algorithm.');
  }
  if (
    typeof kdf.iterations !== 'number' ||
    !Number.isSafeInteger(kdf.iterations) ||
    kdf.iterations < VAULT_KDF_ITERATIONS ||
    kdf.iterations > MAX_VAULT_KDF_ITERATIONS
  ) {
    throw new Error('KDF iterations outside supported bounds.');
  }
  if (encryption.name !== 'AES-GCM') {
    throw new Error('Unsupported encryption algorithm.');
  }
  return {
    envelopeVersion: 1,
    revision: source.revision,
    kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations: kdf.iterations, salt: binary(kdf.salt, 'kdf.salt', 16) },
    encryption: { name: 'AES-GCM', iv: binary(encryption.iv, 'encryption.iv', 12) },
    ciphertext: binary(source.ciphertext, 'ciphertext'),
  };
}

// Fixed field order, independent of the input object's property order.
// AES-GCM authenticates the IV itself; it is generated by encryptPayload.
function authenticatedMetadata(metadata: Metadata): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(
    JSON.stringify([
      'taproot-vault',
      metadata.envelopeVersion,
      metadata.revision,
      metadata.kdf.name,
      metadata.kdf.hash,
      metadata.kdf.iterations,
      metadata.kdf.salt,
      'AES-GCM',
      128,
    ])
  );
}

/** In-memory only. Locking drops references; JavaScript cannot guarantee memory erasure. */
export class VaultSession {
  #key: CryptoKey | undefined;
  #assets: Asset[];
  #snapshots: Snapshot[];
  get snapshots(): Snapshot[] {
    if (!this.#key) {
      throw new Error('Vault is locked.');
    }
    return this.#snapshots.map((item) => ({ ...item }));
  }
  #catalogs: VaultCatalogs;
  get catalogs(): VaultCatalogs {
    if (!this.#key) {
      throw new Error('Vault is locked.');
    }
    return structuredClone(this.#catalogs);
  }
  #customInstitutions: Institution[];
  get customInstitutions(): Institution[] {
    if (!this.#key) {
      throw new Error('Vault is locked.');
    }
    return this.#customInstitutions.map((item) => ({ ...item }));
  }
  #customAssetTypes: CustomAssetType[];
  #metadata: Metadata;

  constructor(
    key: CryptoKey,
    assets: readonly Asset[],
    metadata: Metadata,
    customAssetTypes: readonly CustomAssetType[] = [],
    snapshots: readonly Snapshot[] = [],
    customInstitutions?: readonly Institution[],
    catalogs?: VaultCatalogs
  ) {
    this.#key = key;
    this.#catalogs = structuredClone(catalogs ?? {});
    this.#customInstitutions = (customInstitutions ?? []).map((item) => ({ ...item }));
    this.#snapshots = snapshots.map((item) => ({ ...item }));
    this.#customAssetTypes = customAssetTypes.map((type) => ({ ...type }));
    this.#assets = assets.map((asset) => ({ ...asset, ...(asset.institution ? { institution: { ...asset.institution } } : {}) }));
    this.#metadata = { ...metadata, kdf: { ...metadata.kdf } };
  }

  get assets(): Asset[] {
    if (!this.#key) {
      throw new Error('Vault is locked.');
    }
    return this.#assets.map((asset) => ({ ...asset, ...(asset.institution ? { institution: { ...asset.institution } } : {}) }));
  }

  get customAssetTypes(): CustomAssetType[] {
    if (!this.#key) {
      throw new Error('Vault is locked.');
    }
    return this.#customAssetTypes.map((type) => ({ ...type }));
  }

  get revision(): number {
    return this.#metadata.revision;
  }

  lock(): void {
    this.#key = undefined;
    this.#assets = [];
    this.#catalogs = {};
    this.#customInstitutions = [];
    this.#snapshots = [];
    this.#customAssetTypes = [];
  }

  toJSON(): never {
    throw new Error('Vault sessions must not be serialized.');
  }

  /** Returns a candidate session. Adopt it only after persisting its envelope. */
  async seal(assets: readonly Asset[]): Promise<SealedVault> {
    const key = this.#key;
    if (!key) {
      throw new Error('Vault is locked.');
    }
    if (this.revision === Number.MAX_SAFE_INTEGER) {
      throw new Error('Vault revision overflow.');
    }
    const result = await seal(
      key,
      assets,
      { ...this.#metadata, revision: this.revision + 1 },
      this.#customAssetTypes,
      this.#snapshots,
      this.#customInstitutions,
      this.#catalogs
    );
    if (!this.#key) {
      result.session.lock();
      throw new Error('Vault was locked while saving.');
    }
    return result;
  }
}

export interface SealedVault {
  envelope: VaultEnvelopeV1;
  session: VaultSession;
}

async function seal(
  key: CryptoKey,
  assets: readonly Asset[],
  metadata: Metadata,
  customAssetTypes: readonly CustomAssetType[] = [],
  snapshots: readonly Snapshot[] = [],
  customInstitutions?: readonly Institution[],
  catalogs?: VaultCatalogs
): Promise<SealedVault> {
  const plaintext = encodeVaultPayload(assets, customAssetTypes, snapshots, customInstitutions, catalogs);
  if (new TextEncoder().encode(plaintext).byteLength + 16 > MAX_VAULT_CIPHERTEXT_BYTES) {
    throw new Error('Vault payload exceeds the supported size.');
  }
  const validatedDocument = decodeVaultDocument(plaintext);
  const encrypted = await encryptPayload(plaintext, key, authenticatedMetadata(metadata));
  const envelope: VaultEnvelopeV1 = {
    ...metadata,
    kdf: { ...metadata.kdf },
    encryption: { name: 'AES-GCM', iv: encodeBase64(encrypted.iv) },
    ciphertext: encodeBase64(new Uint8Array(encrypted.ciphertext)),
  };
  return {
    envelope,
    session: new VaultSession(
      key,
      validatedDocument.assets,
      metadata,
      validatedDocument.customAssetTypes,
      validatedDocument.snapshots,
      validatedDocument.customInstitutions,
      validatedDocument.catalogs
    ),
  };
}

export async function createEncryptedVault(
  password: string,
  assets: readonly Asset[] = [],
  customAssetTypes: readonly CustomAssetType[] = [],
  snapshots: readonly Snapshot[] = [],
  customInstitutions?: readonly Institution[],
  catalogs?: VaultCatalogs
): Promise<SealedVault> {
  // Fail on invalid assets before doing expensive key derivation.
  encodeVaultPayload(assets, customAssetTypes, snapshots, customInstitutions, catalogs);
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const metadata: Metadata = {
    envelopeVersion: 1,
    revision: 0,
    kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations: VAULT_KDF_ITERATIONS, salt: encodeBase64(salt) },
  };
  return seal(await deriveVaultKey(password, salt, metadata.kdf.iterations), assets, metadata, customAssetTypes, snapshots, customInstitutions, catalogs);
}

/** Accepts parsed, untrusted envelope data. JSON parsing belongs at the caller boundary. */
export async function unlockVault(password: string, value: unknown): Promise<VaultSession> {
  const envelope = validateVaultEnvelope(value);
  const key = await deriveVaultKey(password, decodeBase64(envelope.kdf.salt), envelope.kdf.iterations);
  const plaintext = await decryptPayload(
    { iv: decodeBase64(envelope.encryption.iv), ciphertext: decodeBase64(envelope.ciphertext).buffer },
    key,
    authenticatedMetadata(envelope)
  );
  const document = decodeVaultDocument(plaintext);
  return new VaultSession(key, document.assets, envelope, document.customAssetTypes, document.snapshots, document.customInstitutions, document.catalogs);
}

export function sealVault(session: VaultSession, assets: readonly Asset[]): Promise<SealedVault> {
  return session.seal(assets);
}
