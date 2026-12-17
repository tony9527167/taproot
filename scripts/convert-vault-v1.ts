import { decodeVaultDocument, isLegacySchemaVersion, type VaultDocument } from '../src/storage/vaultCodec';
import { createEncryptedVault, createPlainVault, decodeBase64, validateVaultEnvelope } from '../src/storage/vaultEnvelope';
import { decryptPayload, deriveVaultKey } from '../src/storage/vaultCrypto';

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

export async function convertVaultV1(value: unknown, password = ''): Promise<unknown> {
  const source = asRecord(value, 'vault');
  const converted = await convertValue(source, password);
  if (converted === null) {
    throw new Error('schemaVersion: expected a legacy vault payload.');
  }
  return JSON.parse(converted);
}
