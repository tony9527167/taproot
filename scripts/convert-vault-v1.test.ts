import { expect, it } from 'vitest';
import { convertVaultV1 } from './convert-vault-v1.ts';
import { importBackupDocument } from '../src/storage/vaultBackup';
import { createEncryptedVault, decodeBase64, encodeBase64 } from '../src/storage/vaultEnvelope';
import { deriveVaultKey, encryptPayload } from '../src/storage/vaultCrypto';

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

it.each([0, 1])('converts raw and plain v%s data without losing precision, history or metadata', async (schemaVersion) => {
  const previousPayload = { ...previous, schemaVersion };
  for (const input of [previousPayload, { envelopeVersion: 1, revision: 12, encryption: { name: 'none' }, payload: JSON.stringify(previousPayload) }]) {
    await expect(importBackupDocument(JSON.stringify(input))).rejects.toThrow();
    const output = await convertVaultV1(input);
    const document = await importBackupDocument(JSON.stringify(output));

    expect(document.assets[0]).toEqual({ ...asset, value: 9007199254740993n, quantity: 1n });
    expect(document.snapshots).toEqual(previous.snapshots);
    expect(document.customAssetTypes[0].defaultUnitType).toBe('unit');
    expect(document.customInstitutions).toEqual(previous.customInstitutions);
    expect(document.catalogs.exchangeRates).toEqual(previous.catalogs.exchangeRates);
    expect(output).toHaveProperty('revision', 0);
  }
});

it.each([0, 1])('authenticates encrypted v%s input and re-encrypts the converted document', async (schemaVersion) => {
  const password = 'conversion password';
  const { envelope, session } = await createEncryptedVault(password);
  session.lock();
  const key = await deriveVaultKey(password, decodeBase64(envelope.kdf.salt), envelope.kdf.iterations);
  const aad = new TextEncoder().encode(
    JSON.stringify(['taproot-vault', 1, 0, 'PBKDF2', 'SHA-256', envelope.kdf.iterations, envelope.kdf.salt, 'AES-GCM', 128])
  );
  const encrypted = await encryptPayload(JSON.stringify({ ...previous, schemaVersion }), key, aad);
  const input = {
    ...envelope,
    encryption: { name: 'AES-GCM', iv: encodeBase64(encrypted.iv) },
    ciphertext: encodeBase64(new Uint8Array(encrypted.ciphertext)),
  };

  await expect(importBackupDocument(JSON.stringify(input), password)).rejects.toThrow('unsupported vault payload version.');

  const output = await convertVaultV1(input, password);
  const document = await importBackupDocument(JSON.stringify(output), password);

  expect(document.assets[0].value).toBe(9007199254740993n);
  expect(output).not.toHaveProperty('payload');
  expect(output).not.toHaveProperty('kdf.salt', input.kdf.salt);
  await expect(convertVaultV1(input, 'wrong password')).rejects.toThrow();
  await expect(convertVaultV1({ ...input, revision: 1 }, password)).rejects.toThrow();
});

it('converts metadata-only backups and rejects invalid or already converted payloads', async () => {
  const envelope = { envelopeVersion: 1, revision: 0, encryption: { name: 'none' }, payload: JSON.stringify({ ...previous, assets: [] }) };
  await expect(importBackupDocument(JSON.stringify({ format: 'taproot-metadata', version: 1, envelope }))).rejects.toThrow();

  const output = await convertVaultV1({ format: 'taproot-metadata', version: 1, envelope });

  expect((await importBackupDocument(JSON.stringify(output))).assets).toEqual([]);
  await expect(convertVaultV1({ ...previous, schemaVersion: 2 })).rejects.toThrow('schemaVersion');
  await expect(convertVaultV1({ ...previous, assets: [{ ...asset, value: '-1' }] })).rejects.toThrow('value');
});
