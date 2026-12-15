import type { VaultCatalogs } from '../models/customUnitType';
import type { Institution } from '../models/institution';
import type { Snapshot } from '../models/snapshot';
import type { CustomAssetType } from '../models/customAssetType';
import { decodeVaultDocument } from './vaultCodec';
import type { Asset } from '../models/asset';
import { createEncryptedVault, createPlainVault, unlockVault, validateStoredVaultEnvelope } from './vaultEnvelope';

export const MAX_BACKUP_BYTES = 32 * 1024 * 1024;

export async function exportBackup(
  assets: readonly Asset[],
  password = '',
  customAssetTypes: readonly CustomAssetType[] = [],
  snapshots: readonly Snapshot[] = [],
  customInstitutions?: readonly Institution[],
  catalogs?: VaultCatalogs
): Promise<string> {
  if (!password) return JSON.stringify(createPlainVault(assets, customAssetTypes, snapshots, customInstitutions, catalogs));
  const { envelope, session } = await createEncryptedVault(password, assets, customAssetTypes, snapshots, customInstitutions, catalogs);
  session.lock();
  return JSON.stringify(envelope);
}

export function parseBackup(text: string) {
  if (text.length > MAX_BACKUP_BYTES || new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) {
    throw new Error('Backup exceeds the supported size.');
  }
  const parsed = JSON.parse(text);
  if (parsed && typeof parsed === 'object' && parsed.format === 'taproot-metadata') {
    if (parsed.version !== 1) throw new Error('Unsupported metadata backup version.');
    return validateStoredVaultEnvelope(parsed.envelope);
  }
  return validateStoredVaultEnvelope(parsed);
}

export async function importBackupDocument(
  text: string,
  password = ''
): Promise<{ assets: Asset[]; customAssetTypes: CustomAssetType[]; snapshots: Snapshot[]; customInstitutions?: Institution[]; catalogs?: VaultCatalogs }> {
  const metadataOnly = isMetadataBackup(text);
  const envelope = parseBackup(text);
  const validate = (document: ReturnType<typeof decodeVaultDocument>) => {
    if (metadataOnly && document.assets.length) throw new Error('Metadata backups must not contain assets.');
    return document;
  };
  if ('payload' in envelope) return validate(decodeVaultDocument(envelope.payload));
  if (!password) throw new Error('A backup password is required.');
  const session = await unlockVault(password, envelope);
  try {
    return validate({
      ...(session.catalogs ? { catalogs: session.catalogs } : {}),
      assets: session.assets,
      customAssetTypes: session.customAssetTypes,
      snapshots: session.snapshots,
      ...(session.customInstitutions ? { customInstitutions: session.customInstitutions } : {}),
    });
  } finally {
    session.lock();
  }
}

export async function importBackup(text: string, password = ''): Promise<Asset[]> {
  return (await importBackupDocument(text, password)).assets;
}

/** A separate file survives iOS apps that discard unknown vault fields. */
export async function exportMetadataBackup(document: ReturnType<typeof decodeVaultDocument>, password = ''): Promise<string> {
  const envelope = JSON.parse(await exportBackup([], password, document.customAssetTypes, document.snapshots, document.customInstitutions, document.catalogs));
  return JSON.stringify({ format: 'taproot-metadata', version: 1, envelope });
}

export function isMetadataBackup(text: string): boolean {
  if (text.length > MAX_BACKUP_BYTES) throw new Error('Backup exceeds the supported size.');
  const value: unknown = JSON.parse(text);
  return !!value && typeof value === 'object' && 'format' in value && value.format === 'taproot-metadata';
}
