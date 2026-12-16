import { describe, expect, it } from 'vitest';
import { exportBackup, importBackupDocument, importBackup, MAX_BACKUP_BYTES } from './vaultBackup';
import { createPlainVault, savePlainVault } from './vaultEnvelope';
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

it.each(['', 'backup password'])('round trips custom asset types with optional encryption %j', async (password) => {
  const { importBackupDocument } = await import('./vaultBackup');
  const type = {
    id: 'custom:private-loan' as const,
    displayGroupRawValue: 'other' as const,
    displayName: 'Private loan',
    displayDescription: 'Family loan',
    defaultUnitType: 'percent' as const,
  };
  const customAsset = { ...asset, type: type.id };

  const text = await exportBackup([customAsset], password, [type]);
  const restored = await importBackupDocument(text, password);

  expect(restored).toEqual({
    assets: [customAsset],
    snapshots: [],
    customAssetTypes: [type],
    customInstitutions: [],
    catalogs: { unitTypes: [], cryptocurrencies: [], exchangeRates: {} },
  });
  if (password) expect(text).not.toContain('Family loan');
});

it('preserves custom definitions when an encrypted session is resealed and hides them after locking', async () => {
  const { createEncryptedVault, unlockVault, sealVault } = await import('./vaultEnvelope');
  const type = {
    id: 'custom:loan' as const,
    displayGroupRawValue: 'other' as const,
    displayName: 'Private loan',
    displayDescription: '',
    defaultUnitType: 'unit' as const,
  };
  const created = await createEncryptedVault('password', [asset], [type]);
  const saved = await sealVault(created.session, []);
  const restored = await unlockVault('password', saved.envelope);

  expect(restored.assets).toEqual([]);
  expect(restored.customAssetTypes).toEqual([type]);

  restored.lock();
  created.session.lock();
  saved.session.lock();

  expect(() => restored.customAssetTypes).toThrow('locked');
});

it.each(['', 'secret'])('preserves snapshot decimals through edits and backup with password "%s"', async (password) => {
  const snapshots = [{ at: 1234, total: '9007199254740993.01', currency: 'USD' as const }];
  const edited = savePlainVault(createPlainVault([], [], snapshots), [asset]);

  const restored = await importBackupDocument(await exportBackup([asset], password, [], snapshots), password);

  expect(JSON.parse(edited.payload).snapshots).toEqual(snapshots);
  expect(restored.snapshots).toEqual(snapshots);
});

it('rejects malformed snapshot totals', () => {
  expect(() => createPlainVault([], [], [{ at: 1, currency: 'USD', total: '1e9' }])).toThrow('Invalid snapshot');
});

it.each(['', 'backup password'])('preserves institutions and account names through backups %j', async (password) => {
  const institution = { id: 'custom:credit-union', regionCode: 'US', displayName: 'Community credit union', category: 'bank' as const };
  const linked = { ...asset, institution, accountName: 'Joint savings' };

  const backup = await exportBackup([linked], password, [], [], [institution]);
  const restored = await importBackupDocument(backup, password);

  expect(restored.assets).toEqual([linked]);
  expect(restored.customInstitutions).toEqual([institution]);

  const envelope = createPlainVault([linked], [], [], [institution]);
  const updated = savePlainVault(envelope, [{ ...linked, note: 'Updated note' }]);
  const { decodeVaultDocument } = await import('./vaultCodec');

  expect(decodeVaultDocument(updated.payload).customInstitutions).toEqual([institution]);
});

it.each(['', 'backup password'])('preserves custom units and defaults through backups %j', async (password) => {
  const unit = { id: 'custom:barrel' as const, displayName: 'Barrel', displayDescription: 'Volume', displayGroupRawValue: 'tangible' as const };
  const type = { id: 'custom:oil' as const, displayName: 'Oil', displayDescription: '', displayGroupRawValue: 'tangible' as const, defaultUnitType: unit.id };
  const linked = { ...asset, unitType: unit.id };
  const catalogs = { unitTypes: [unit] };

  const restored = await importBackupDocument(await exportBackup([linked], password, [type], [], [], catalogs), password);

  expect(restored.catalogs).toEqual(Object.assign({ unitTypes: [], cryptocurrencies: [], exchangeRates: {} }, catalogs));
  expect(restored.assets).toEqual([linked]);
  expect(restored.customAssetTypes).toEqual([type]);

  const envelope = createPlainVault([linked], [type], [], [], catalogs);
  const { decodeVaultDocument } = await import('./vaultCodec');

  expect(decodeVaultDocument(savePlainVault(envelope, [linked]).payload).catalogs).toEqual(
    Object.assign({ unitTypes: [], cryptocurrencies: [], exchangeRates: {} }, catalogs)
  );
});

it.each(['', 'backup password'])('preserves custom cryptocurrency precision and rates %j', async (password) => {
  const currency = { code: 'custom:TEST' as const, name: 'Test currency', minorUnit: 8, rate: '0.001234567890123456789' };
  const catalogs = { cryptocurrencies: [currency] };
  const linked = { ...asset, currency: currency.code, currencyScale: 8 };

  const restored = await importBackupDocument(await exportBackup([linked], password, [], [], [], catalogs), password);

  expect(restored.catalogs).toEqual(Object.assign({ unitTypes: [], cryptocurrencies: [], exchangeRates: {} }, catalogs));
  expect(restored.assets).toEqual([linked]);
});

it.each(['', 'backup password'])('preserves exact manual exchange rates through backups %j', async (password) => {
  const catalogs = { exchangeRates: { EUR: '85.12345678901234567890', BTC: '0.00012345678901234567890' } };

  const restored = await importBackupDocument(await exportBackup([asset], password, [], [], [], catalogs), password);

  expect(restored.catalogs).toEqual(Object.assign({ unitTypes: [], cryptocurrencies: [], exchangeRates: {} }, catalogs));
});

it.each(['', 'backup password'])('restores companion metadata without restoring stale asset amounts %j', async (password) => {
  const { exportMetadataBackup, isMetadataBackup } = await import('./vaultBackup');
  const { mergeVaultDocuments } = await import('./mergeImport');
  const catalogs = { exchangeRates: { EUR: '85.12345678901234567890' } };
  const before = {
    customInstitutions: [],
    assets: [asset],
    customAssetTypes: [],
    snapshots: [{ at: 1700000000000, currency: 'USD' as const, total: '100.00' }],
    catalogs,
  };

  const backup = await exportMetadataBackup(before, password);
  const metadata = await importBackupDocument(backup, password);
  const returned = { customInstitutions: [], catalogs: {}, assets: [{ ...asset, value: 123n }], customAssetTypes: [], snapshots: [] };
  const restored = mergeVaultDocuments(returned, metadata);

  expect(isMetadataBackup(backup)).toBe(true);
  expect(metadata.assets).toEqual([]);
  expect(restored.assets[0].value).toBe(123n);
  expect(restored.catalogs?.exchangeRates).toEqual(catalogs.exchangeRates);
  expect(restored.snapshots).toEqual(before.snapshots);
});

it('rejects metadata wrappers that contain asset records', async () => {
  const envelope = JSON.parse(await exportBackup([asset]));

  await expect(importBackupDocument(JSON.stringify({ format: 'taproot-metadata', version: 1, envelope }))).rejects.toThrow('must not contain assets');
});
