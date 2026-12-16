import { expect, it } from 'vitest';
import { migrateLegacyStoredEnvelope, normalizeLegacyBackup } from './vaultMigration';
import { importBackupDocument } from './vaultBackup';
import { createEncryptedVault, decodeBase64, encodeBase64 } from './vaultEnvelope';
import { deriveVaultKey, encryptPayload } from './vaultCrypto';

const asset = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  type: 'cash',
  currency: 'USD',
  value: '9007199254740993',
  currencyScale: 2,
  quantity: '1',
  quantityScale: 0,
  unitType: 'unit',
  symbol: '',
  note: 'Savings 💰',
};
const previous = {
  schemaVersion: 1,
  assets: [asset],
  snapshots: [{ at: 123, currency: 'USD', total: '1234.56' }],
  customAssetTypes: [{ id: 'custom:rewards', displayName: 'Rewards', displayDescription: '', displayGroupRawValue: 'other' }],
  customInstitutions: [{ id: 'custom:bank', regionCode: 'US', displayName: 'Bank' }],
  catalogs: { exchangeRates: { EUR: '85.12345678901234567890' } },
};

it('migrates a stored legacy plain envelope to v2 at the next revision', async () => {
  const stored = { envelopeVersion: 1, revision: 7, encryption: { name: 'none' }, payload: JSON.stringify(previous) };
  const migrated = migrateLegacyStoredEnvelope(stored);

  expect(migrated.revision).toBe(8);
  const payload = JSON.parse(migrated.payload);
  expect(payload.schemaVersion).toBe(2);
  expect(payload.assets[0]).toEqual(asset);
  expect((await importBackupDocument(JSON.stringify(migrated))).assets[0].value).toBe(9007199254740993n);
});

it('refuses to migrate stored data that is not a convertible legacy plain vault', () => {
  const legacy = { envelopeVersion: 1, revision: 0, encryption: { name: 'none' }, payload: JSON.stringify(previous) };
  expect(() => migrateLegacyStoredEnvelope(null)).toThrow();
  expect(() => migrateLegacyStoredEnvelope({ ...legacy, encryption: { name: 'AES-GCM' } })).toThrow('Encrypted');
  expect(() => migrateLegacyStoredEnvelope({ ...legacy, payload: '{"schemaVersion":2,"assets":[],"snapshots":[],"metadata":{}}' })).toThrow(
    'legacy vault payload'
  );
});

it('normalizes raw and plain-envelope v1 backups into importable v2 backups', async () => {
  for (const input of [previous, { envelopeVersion: 1, revision: 12, encryption: { name: 'none' }, payload: JSON.stringify(previous) }]) {
    const normalized = await normalizeLegacyBackup(JSON.stringify(input));
    const document = await importBackupDocument(normalized);

    expect(document.assets[0]).toEqual({ ...asset, value: 9007199254740993n, quantity: 1n });
    expect(document.snapshots).toEqual(previous.snapshots);
    expect(document.customAssetTypes[0].defaultUnitType).toBe('unit');
    expect(document.customInstitutions).toEqual(previous.customInstitutions);
    expect(document.catalogs.exchangeRates).toEqual(previous.catalogs.exchangeRates);
  }
});

it('normalizes metadata-only legacy backups and leaves current backups unchanged', async () => {
  const legacyMetadata = {
    format: 'taproot-metadata',
    version: 1,
    envelope: { envelopeVersion: 1, revision: 0, encryption: { name: 'none' }, payload: JSON.stringify({ ...previous, assets: [] }) },
  };
  const converted = await normalizeLegacyBackup(JSON.stringify(legacyMetadata));
  expect((await importBackupDocument(converted)).assets).toEqual([]);

  const current = JSON.stringify({
    envelopeVersion: 1,
    revision: 0,
    encryption: { name: 'none' },
    payload: '{"schemaVersion":2,"assets":[],"snapshots":[],"metadata":{}}',
  });
  expect(await normalizeLegacyBackup(current)).toBe(current);
});

it('normalizes encrypted v1 backups in-app after password entry', async () => {
  const password = 'conversion password';
  const { envelope, session } = await createEncryptedVault(password);
  session.lock();
  const key = await deriveVaultKey(password, decodeBase64(envelope.kdf.salt), envelope.kdf.iterations);
  const aad = new TextEncoder().encode(
    JSON.stringify(['taproot-vault', 1, 0, 'PBKDF2', 'SHA-256', envelope.kdf.iterations, envelope.kdf.salt, 'AES-GCM', 128])
  );
  const encrypted = await encryptPayload(JSON.stringify(previous), key, aad);
  const input = {
    ...envelope,
    encryption: { name: 'AES-GCM', iv: encodeBase64(encrypted.iv) },
    ciphertext: encodeBase64(new Uint8Array(encrypted.ciphertext)),
  };

  // Without a password an encrypted legacy backup is left intact for the password prompt.
  const text = JSON.stringify(input);
  expect(await normalizeLegacyBackup(text)).toBe(text);

  const normalized = await normalizeLegacyBackup(text, password);
  const document = await importBackupDocument(normalized, password);
  expect(document.assets[0].value).toBe(9007199254740993n);
});
