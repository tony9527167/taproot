import { describe, expect, it } from 'vitest';
import { exportBackup, importBackup, MAX_BACKUP_BYTES } from './vaultBackup';
import { createPlainVault } from './vaultEnvelope';
import type { Asset } from '../models/asset';

const asset: Asset = {
  id: '11111111-1111-4111-8111-111111111111',
  type: 'cash',
  value: 9007199254740993n,
  currency: 'USD',
  currencyScale: 2,
  quantity: 1n,
  quantityScale: 0,
  unitType: 'unit',
  symbol: '',
  note: 'Private savings',
};

describe('backups', () => {
  it('round trips exact asset values without exposing plaintext', async () => {
    const text = await exportBackup([asset], 'backup password');
    expect(text).not.toContain('Private savings');
    expect(await importBackup(text, 'backup password')).toEqual([asset]);
    await expect(importBackup(text, 'wrong password')).rejects.toThrow();
    const envelope = JSON.parse(text);
    envelope.revision += 1;
    await expect(importBackup(JSON.stringify(envelope), 'backup password')).rejects.toThrow();
  });

  it('supports empty backups', async () => {
    expect(await importBackup(await exportBackup([], 'password'), 'password')).toEqual([]);
  });

  it('round trips unencrypted backups without a password', async () => {
    const text = await exportBackup([asset]);
    expect(text).toContain('Private savings');
    expect(await importBackup(text)).toEqual([asset]);
  });

  it('rejects malformed files and oversized backups', async () => {
    await expect(importBackup('{}', '')).rejects.toThrow();
    await expect(importBackup('invalid JSON', 'password')).rejects.toThrow();
    expect(await importBackup(JSON.stringify(createPlainVault([asset])))).toEqual([asset]);
    await expect(importBackup(' '.repeat(MAX_BACKUP_BYTES + 1), 'password')).rejects.toThrow();
  });
});
