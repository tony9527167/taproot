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
  return validateStoredVaultEnvelope(JSON.parse(text));
}

export async function importBackupDocument(
  text: string,
  password = ''
): Promise<{ assets: Asset[]; customAssetTypes: CustomAssetType[]; snapshots: Snapshot[]; customInstitutions?: Institution[]; catalogs?: VaultCatalogs }> {
  const envelope = parseBackup(text);
  if ('payload' in envelope) return decodeVaultDocument(envelope.payload);
  if (!password) throw new Error('A backup password is required.');
  const session = await unlockVault(password, envelope);
  try {
    return {
      ...(session.catalogs ? { catalogs: session.catalogs } : {}),
      assets: session.assets,
      customAssetTypes: session.customAssetTypes,
      snapshots: session.snapshots,
      ...(session.customInstitutions ? { customInstitutions: session.customInstitutions } : {}),
    };
  } finally {
    session.lock();
  }
}

export async function importBackup(text: string, password = ''): Promise<Asset[]> {
  return (await importBackupDocument(text, password)).assets;
}
