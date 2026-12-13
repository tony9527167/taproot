import type { Asset } from '../models/asset';
import { createEncryptedVault, createPlainVault, readPlainVaultAssets, unlockVault, validateStoredVaultEnvelope } from './vaultEnvelope';

export const MAX_BACKUP_BYTES = 32 * 1024 * 1024;

export async function exportBackup(assets: readonly Asset[], password = ''): Promise<string> {
  if (!password) return JSON.stringify(createPlainVault(assets));
  const { envelope, session } = await createEncryptedVault(password, assets);
  session.lock();
  return JSON.stringify(envelope);
}

export function parseBackup(text: string) {
  if (text.length > MAX_BACKUP_BYTES || new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) {
    throw new Error('Backup exceeds the supported size.');
  }
  return validateStoredVaultEnvelope(JSON.parse(text));
}

export async function importBackup(text: string, password = ''): Promise<Asset[]> {
  const envelope = parseBackup(text);
  if ('payload' in envelope) return readPlainVaultAssets(envelope);
  if (!password) throw new Error('A backup password is required.');
  const session = await unlockVault(password, envelope);
  try {
    return session.assets;
  } finally {
    session.lock();
  }
}
