import type { VaultCatalogs } from '../models/vaultCatalogs';
import type { Institution } from '../models/institution';
import type { Snapshot } from '../models/snapshot';
import type { CustomAssetType } from '../models/customAssetType';
import { decodeVaultDocument, LegacyVaultVersionError, type VaultDocument } from './vaultCodec';
import { normalizeLegacyBackup } from './vaultMigration';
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

export async function importBackupDocument(text: string, password = ''): Promise<VaultDocument> {
  // Convert pre-v2 payloads in-app; already-current backups pass through unchanged.
  // Without a password only plain backups can be inspected, so encrypted legacy
  // backups are converted after the password is supplied below.
  const normalized = await normalizeLegacyBackup(text);
  const metadataOnly = isMetadataBackup(normalized);
  const envelope = parseBackup(normalized);
  const validate = (document: ReturnType<typeof decodeVaultDocument>) => {
    if (metadataOnly && document.assets.length) throw new Error('Metadata backups must not contain assets.');
    return document;
  };
  if ('payload' in envelope) return validate(decodeVaultDocument(envelope.payload));
  if (!password) throw new Error('A backup password is required.');

  let session;
  try {
    session = await unlockVault(password, envelope);
  } catch (error) {
    if (!(error instanceof LegacyVaultVersionError)) throw error;
    // Encrypted legacy payload: convert with the password, then import the v2 backup.
    const converted = await normalizeLegacyBackup(text, password);
    return validate(await importBackupDocument(converted, password));
  }
  try {
    return validate({
      catalogs: session.catalogs,
      assets: session.assets,
      customAssetTypes: session.customAssetTypes,
      snapshots: session.snapshots,
      customInstitutions: session.customInstitutions,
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
