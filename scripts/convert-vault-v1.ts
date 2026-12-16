import { decodeVaultDocument } from '../src/storage/vaultCodec';
import { decodeBase64, validateVaultEnvelope, createEncryptedVault, createPlainVault } from '../src/storage/vaultEnvelope';
import { importBackupDocument } from '../src/storage/vaultBackup';
import { decryptPayload, deriveVaultKey } from '../src/storage/vaultCrypto';

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Expected a vault object.');
  }

  return value as Record<string, unknown>;
}

function convertPayload(value: unknown): ReturnType<typeof decodeVaultDocument> {
  const payload = record(value);
  if (payload.schemaVersion !== 1) {
    throw new Error('Expected payload schemaVersion 1.');
  }

  const catalogs = payload.catalogs === undefined ? {} : record(payload.catalogs);
  const assetTypes = payload.customAssetTypes === undefined ? [] : payload.customAssetTypes;
  if (!Array.isArray(assetTypes)) {
    throw new Error('Expected customAssetTypes array.');
  }

  return decodeVaultDocument(
    JSON.stringify({
      schemaVersion: 2,
      assets: payload.assets,
      snapshots: payload.snapshots === undefined ? [] : payload.snapshots,
      metadata: {
        assetTypes: assetTypes.map((value: unknown) => {
          const type = record(value);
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

export async function convertVaultV1(value: unknown, password = ''): Promise<unknown> {
  const source = record(value);
  if (source.format === 'taproot-metadata') {
    if (source.version !== 1) {
      throw new Error('Unsupported metadata backup version.');
    }

    const envelope = await convertVaultV1(source.envelope, password);
    const backup = { format: 'taproot-metadata', version: 1, envelope };
    await importBackupDocument(JSON.stringify(backup), password);

    return backup;
  }

  let payload: unknown = source;
  let encrypted = false;
  if (source.envelopeVersion !== undefined) {
    if (source.envelopeVersion !== 1 || !Number.isSafeInteger(source.revision) || Number(source.revision) < 0) {
      throw new Error('Invalid envelope version or revision.');
    }

    const encryption = record(source.encryption);
    encrypted = encryption.name !== 'none';
    if (encrypted) {
      const envelope = validateVaultEnvelope(source);
      const key = await deriveVaultKey(password, decodeBase64(envelope.kdf.salt), envelope.kdf.iterations);
      const aad = new TextEncoder().encode(
        JSON.stringify(['taproot-vault', 1, envelope.revision, 'PBKDF2', 'SHA-256', envelope.kdf.iterations, envelope.kdf.salt, 'AES-GCM', 128])
      );
      payload = JSON.parse(
        await decryptPayload(
          {
            iv: decodeBase64(envelope.encryption.iv),
            ciphertext: decodeBase64(envelope.ciphertext).buffer,
          },
          key,
          aad
        )
      );
    } else {
      if (typeof source.payload !== 'string' || 'kdf' in source || 'ciphertext' in source) {
        throw new Error('Invalid plain envelope.');
      }

      payload = JSON.parse(source.payload);
    }
  }

  const document = convertPayload(payload);
  const { assets, customAssetTypes, snapshots, customInstitutions, catalogs } = document;
  if (!encrypted) {
    return createPlainVault(assets, customAssetTypes, snapshots, customInstitutions, catalogs);
  }

  const { envelope, session } = await createEncryptedVault(password, assets, customAssetTypes, snapshots, customInstitutions, catalogs);
  session.lock();
  return envelope;
}
