import { decodeVaultDocument, isLegacySchemaVersion, type VaultDocument } from './vaultCodec';
import { createEncryptedVault, createPlainVault, decodeBase64, validateVaultEnvelope, type PlainVaultEnvelopeV1 } from './vaultEnvelope';
import { decryptPayload, deriveVaultKey } from './vaultCrypto';

function asRecord(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${path}: expected an object.`);
  }
  return value as Record<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Convert a raw legacy (v0/v1) payload object into the current v2 document. */
export function convertLegacyPayload(value: unknown): VaultDocument {
  const payload = asRecord(value, 'vault');
  if (!isLegacySchemaVersion(payload.schemaVersion)) {
    throw new Error('schemaVersion: expected a legacy vault payload.');
  }

  const catalogs = payload.catalogs === undefined ? {} : asRecord(payload.catalogs, 'catalogs');
  const assetTypes = payload.customAssetTypes === undefined ? [] : payload.customAssetTypes;
  if (!Array.isArray(assetTypes)) {
    throw new Error('customAssetTypes: expected an array.');
  }

  return decodeVaultDocument(
    JSON.stringify({
      schemaVersion: 2,
      assets: payload.assets,
      snapshots: payload.snapshots === undefined ? [] : payload.snapshots,
      metadata: {
        assetTypes: assetTypes.map((entry: unknown) => {
          const type = asRecord(entry, 'customAssetType');
          return { ...type, defaultUnitType: type.defaultUnitType === undefined ? 'unit' : type.defaultUnitType };
        }),
        institutions: payload.customInstitutions === undefined ? [] : payload.customInstitutions,
        unitTypes: catalogs.unitTypes === undefined ? [] : catalogs.unitTypes,
        cryptocurrencies: catalogs.cryptocurrencies === undefined ? [] : catalogs.cryptocurrencies,
        exchangeRates: catalogs.exchangeRates === undefined ? {} : catalogs.exchangeRates,
      },
    })
  );
}

/**
 * Convert a locally stored legacy (v0/v1) plain vault into a current v2
 * envelope, advancing the revision by one so it can be saved atomically.
 */
export function migrateLegacyStoredEnvelope(value: unknown): PlainVaultEnvelopeV1 {
  const source = asRecord(value, 'envelope');
  const encryption = asRecord(source.encryption, 'encryption');
  if (encryption.name !== 'none') throw new Error('Encrypted vaults cannot be converted on load.');
  if (source.envelopeVersion !== 1) throw new Error('Unsupported envelopeVersion.');
  if (typeof source.revision !== 'number' || !Number.isSafeInteger(source.revision) || source.revision < 0) throw new Error('Invalid revision.');
  if (source.revision === Number.MAX_SAFE_INTEGER) throw new Error('Vault revision overflow.');
  if (typeof source.payload !== 'string') throw new Error('payload: expected codec JSON text.');

  let payload: unknown;
  try {
    payload = JSON.parse(source.payload);
  } catch {
    throw new Error('Invalid vault payload.');
  }
  const document = convertLegacyPayload(payload);
  const migrated = createPlainVault(document.assets, document.customAssetTypes, document.snapshots, document.customInstitutions, document.catalogs);
  return { ...migrated, revision: source.revision + 1 };
}

function makePlainEnvelope(document: VaultDocument): string {
  return JSON.stringify(createPlainVault(document.assets, document.customAssetTypes, document.snapshots, document.customInstitutions, document.catalogs));
}

async function makeEncryptedEnvelope(document: VaultDocument, password: string): Promise<string> {
  const { envelope, session } = await createEncryptedVault(
    password,
    document.assets,
    document.customAssetTypes,
    document.snapshots,
    document.customInstitutions,
    document.catalogs
  );
  session.lock();
  return JSON.stringify(envelope);
}

/** Convert one backup value to v2, or return null when it is already current. */
async function convertValue(value: unknown, password: string): Promise<string | null> {
  if (!isRecord(value)) return null;

  if (value.format === 'taproot-metadata') {
    if (value.version !== 1) throw new Error('Unsupported metadata backup version.');
    const envelope = await convertValue(value.envelope, password);
    if (envelope === null) return null;
    return JSON.stringify({ ...value, envelope: JSON.parse(envelope) });
  }

  let payload: unknown;
  let encrypted = false;
  if (value.envelopeVersion !== undefined) {
    if (value.envelopeVersion !== 1 || !Number.isSafeInteger(value.revision) || Number(value.revision) < 0) return null;
    const encryption = asRecord(value.encryption, 'encryption');
    encrypted = encryption.name !== 'none';
    if (encrypted) {
      // Encrypted payloads can only be inspected after the user supplies a password.
      if (!password) return null;
      const envelope = validateVaultEnvelope(value);
      const key = await deriveVaultKey(password, decodeBase64(envelope.kdf.salt), envelope.kdf.iterations);
      const additionalData = new TextEncoder().encode(
        JSON.stringify(['taproot-vault', 1, envelope.revision, 'PBKDF2', 'SHA-256', envelope.kdf.iterations, envelope.kdf.salt, 'AES-GCM', 128])
      );
      payload = JSON.parse(
        await decryptPayload({ iv: decodeBase64(envelope.encryption.iv), ciphertext: decodeBase64(envelope.ciphertext).buffer }, key, additionalData)
      );
    } else {
      if (typeof value.payload !== 'string' || 'kdf' in value || 'ciphertext' in value) return null;
      payload = JSON.parse(value.payload);
    }
  } else {
    payload = value;
  }

  if (!isRecord(payload) || !isLegacySchemaVersion(payload.schemaVersion)) return null;

  const document = convertLegacyPayload(payload);
  return encrypted ? makeEncryptedEnvelope(document, password) : makePlainEnvelope(document);
}

/**
 * Rewrite a legacy (v0/v1) backup as a current v2 backup. Returns the original text
 * unchanged when the data is already current, so the caller can normalize both
 * plain and encrypted backups before validation.
 */
export async function normalizeLegacyBackup(text: string, password = ''): Promise<string> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return text;
  }

  const converted = await convertValue(value, password);
  return converted ?? text;
}

/** Shared entry point used by the standalone CLI converter. */
export async function convertVaultV1(value: unknown, password = ''): Promise<unknown> {
  const source = asRecord(value, 'vault');
  const converted = await convertValue(source, password);
  if (converted === null) {
    throw new Error('schemaVersion: expected a legacy vault payload.');
  }
  return JSON.parse(converted);
}
