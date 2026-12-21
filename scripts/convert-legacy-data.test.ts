/// <reference types="node" />
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';

import type { Asset } from '../src/models/asset';
import { exportAssetCsv } from '../src/storage/assetCsv';
import { importBackupDocument } from '../src/storage/vaultBackup';
import { deriveVaultKey, encryptPayload } from '../src/storage/vaultCrypto';
import { createEncryptedVault, decodeBase64, encodeBase64 } from '../src/storage/vaultEnvelope';
import { convertLegacyData, convertLegacyJson } from './convert-legacy-data.ts';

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
} as const;
const previous = {
  version: 1,
  assets: [asset],
  snapshots: [{ at: 123, currency: 'USD' as const, total: '1234.56' }],
  customAssetTypes: [{ id: 'custom:rewards', displayName: 'Rewards', displayDescription: '', displayGroupRawValue: 'other' }],
  customInstitutions: [{ id: 'custom:bank', regionCode: 'US', displayName: 'Bank' }],
  catalogs: { exchangeRates: { EUR: '85.12345678901234567890' } },
};

it.each([0, 1])('converts raw and plain v%s data without losing precision, history or metadata', async (version) => {
  const previousPayload = { ...previous, version };
  for (const input of [previousPayload, { envelopeVersion: 1, revision: 12, encryption: { name: 'none' }, payload: JSON.stringify(previousPayload) }]) {
    await expect(importBackupDocument(JSON.stringify(input))).rejects.toThrow();
    const output = await convertLegacyJson(input);
    const document = await importBackupDocument(JSON.stringify(output));

    expect(document.assets[0]).toEqual({ ...asset, type: 'CASH', unitType: 'UNIT', value: 9007199254740993n, quantity: 1n });
    expect(document.snapshots).toEqual(previous.snapshots);
    expect(document.customAssetTypes[0].unit).toBe('UNIT');
    expect(document.customInstitutions).toEqual([{ ...previous.customInstitutions[0], id: 'IBANK' }]);
    expect(document.catalogs.exchangeRates).toEqual(previous.catalogs.exchangeRates);
    expect(output).toHaveProperty('revision', 0);
  }
});

it.each([0, 1])('authenticates encrypted v%s input and re-encrypts the converted document', async (version) => {
  const password = 'conversion password';
  const { envelope, session } = await createEncryptedVault(password);
  session.lock();
  const key = await deriveVaultKey(password, decodeBase64(envelope.kdf.salt), envelope.kdf.iterations);
  const aad = new TextEncoder().encode(
    JSON.stringify(['taproot-vault', 1, 0, 'PBKDF2', 'SHA-256', envelope.kdf.iterations, envelope.kdf.salt, 'AES-GCM', 128])
  );
  const encrypted = await encryptPayload(JSON.stringify({ ...previous, version }), key, aad);
  const input = {
    ...envelope,
    encryption: { name: 'AES-GCM', iv: encodeBase64(encrypted.iv) },
    ciphertext: encodeBase64(new Uint8Array(encrypted.ciphertext)),
  };

  await expect(importBackupDocument(JSON.stringify(input), password)).rejects.toThrow('unsupported vault payload version.');

  const output = await convertLegacyJson(input, password);
  const document = await importBackupDocument(JSON.stringify(output), password);

  expect(document.assets[0].value).toBe(9007199254740993n);
  expect(output).not.toHaveProperty('payload');
  expect(output).not.toHaveProperty('kdf.salt', input.kdf.salt);
  await expect(convertLegacyJson(input, 'wrong password')).rejects.toThrow();
  await expect(convertLegacyJson({ ...input, revision: 1 }, password)).rejects.toThrow();
});

it('converts metadata-only backups and rejects invalid or already converted payloads', async () => {
  const envelope = { envelopeVersion: 1, revision: 0, encryption: { name: 'none' }, payload: JSON.stringify({ ...previous, assets: [] }) };
  await expect(importBackupDocument(JSON.stringify({ format: 'taproot-metadata', version: 1, envelope }))).rejects.toThrow();

  const output = await convertLegacyJson({ format: 'taproot-metadata', version: 1, envelope });

  expect((await importBackupDocument(JSON.stringify(output))).assets).toEqual([]);
  await expect(
    convertLegacyJson({ version: 2, assets: [], metadata: { assetTypes: [], institutions: [], unitTypes: [], cryptocurrencies: [], exchangeRates: {} } })
  ).rejects.toThrow('version');
  await expect(convertLegacyJson({ ...previous, assets: [{ ...asset, value: '-1' }] })).rejects.toThrow('value');
});

const encode = (text: string) => new TextEncoder().encode(text);

it.each(['json', 'tdf'])('converts the original %s fixture without losing integer precision', async (extension) => {
  const bytes = new Uint8Array(await readFile(new URL(`./fixtures/legacy-vault-v1.${extension}`, import.meta.url)));
  const password = extension === 'tdf' ? 'test-password' : '';

  const output = await convertLegacyData(bytes, password);
  const document = await importBackupDocument(JSON.stringify(output), password);

  expect(document.assets[0]).toMatchObject({ value: 9007199254740993n, quantity: 1234567890123456789n, accountName: 'Joint savings' });
  if (extension === 'tdf') {
    expect(output).not.toHaveProperty('payload');
    await expect(convertLegacyData(bytes, 'wrong password')).rejects.toThrow();
    await expect(convertLegacyData(bytes)).rejects.toThrow('password');
    const corrupted = bytes.slice();
    corrupted[corrupted.length - 1] ^= 1;
    await expect(convertLegacyData(corrupted, password)).rejects.toThrow();
    await expect(convertLegacyData(bytes.slice(0, 20), password)).rejects.toThrow('header');
  }
});

it('converts CSV aliases, quoted text, zero quantities and history without rounding', async () => {
  const source: Asset = {
    ...asset,
    type: 'CASH',
    accountName: '',
    unitType: 'SQ_FOOT' as const,
    value: 9007199254740993n,
    quantity: 0n,
    note: 'A "quote", and\nnewline',
  };
  const csv = '\uFEFF' + exportAssetCsv([source], previous.snapshots).replace('SQ_FOOT', 'Sq. Foot');

  const output = await convertLegacyData(encode(csv));
  const document = await importBackupDocument(JSON.stringify(output));

  expect(document.assets).toEqual([source]);
  expect(document.snapshots).toEqual(previous.snapshots);
  await expect(convertLegacyData(encode('invalid input'))).rejects.toThrow();
});

it('routes v0/v1 JSON through the unified converter and rejects unsupported versions', async () => {
  for (const version of [0, 1]) {
    const output = await convertLegacyData(encode(JSON.stringify({ ...previous, version })));
    expect((await importBackupDocument(JSON.stringify(output))).assets[0].value).toBe(9007199254740993n);
  }
  await expect(convertLegacyData(encode(JSON.stringify({ ...previous, version: 9 })))).rejects.toThrow();
  await expect(convertLegacyData(encode('{"version":2,"accounts":[]}'))).rejects.toThrow();
});

it('preserves embedded custom metadata and multi-currency history from account-based exports', async () => {
  const original = await readFile(new URL('./fixtures/legacy-vault-v1.json', import.meta.url), 'utf8');
  const extension = {
    snapshots: previous.snapshots,
    metadata: { assetTypes: [], institutions: [], unitTypes: [], cryptocurrencies: [], exchangeRates: previous.catalogs.exchangeRates },
  };
  const text = original.replace(/}\s*$/, `,"taprootWeb":${JSON.stringify(extension)}}`);

  const output = await convertLegacyData(encode(text));
  const document = await importBackupDocument(JSON.stringify(output));

  expect(document.assets[0].value).toBe(9007199254740993n);
  expect(document.snapshots).toEqual(previous.snapshots);
  expect(document.catalogs.exchangeRates).toEqual(previous.catalogs.exchangeRates);
});

it('converts metadata, asset references, and rate keys together without rewriting user text', async () => {
  const typeId = 'custom:private-loan-with-a-long-identifier';
  const output = await convertLegacyJson({
    ...previous,
    assets: [{ ...asset, type: typeId, currency: 'custom:POINTS', unitType: 'custom:lot', note: typeId, institution: previous.customInstitutions[0] }],
    customAssetTypes: [{ ...previous.customAssetTypes[0], id: typeId, defaultUnitType: 'custom:lot' }],
    catalogs: {
      unitTypes: [{ id: 'custom:lot', displayName: 'Lot', displayDescription: '', displayGroupRawValue: 'market' }],
      cryptocurrencies: [{ code: 'custom:POINTS', name: 'Points', minorUnit: 2 }],
      exchangeRates: { 'custom:POINTS': '100' },
    },
  });

  const document = await importBackupDocument(JSON.stringify(output));

  expect(document.assets[0].type).toBe(document.customAssetTypes[0].id);
  expect(document.customAssetTypes[0].id).toMatch(/^[A-Z][A-Z0-9_]{0,15}$/);
  expect(document.assets[0].unitType).toBe('ULOT');
  expect(document.customAssetTypes[0].unit).toBe('ULOT');
  expect(document.catalogs.unitTypes?.[0].id).toBe('ULOT');
  expect(document.assets[0].currency).toBe('CPOINTS');
  expect(document.catalogs.cryptocurrencies?.[0].code).toBe('CPOINTS');
  expect(document.catalogs.cryptocurrencies?.[0].displayName).toEqual({ en: 'Points' });
  expect(document.catalogs.cryptocurrencies?.[0].decimals).toBe(2);
  expect(document.catalogs.exchangeRates).toEqual({ CPOINTS: '100' });
  expect(document.assets[0].institution?.id).toBe(document.customInstitutions[0].id);
  expect(document.assets[0].note).toBe(typeId);
  expect(document.assets[0].id).toBe(asset.id);
});

it('converts previous v2 identifiers, references, aliases and rate keys without changing amounts or prose', async () => {
  const previousV2 = {
    version: 2,
    assets: [{ ...asset, type: 'bankAccount', unitType: 'sqMeter', currency: '_:POINTS', note: 'bankAccount _:POINTS' }],
    snapshots: [{ at: 123, currency: '_:POINTS', total: '1234.567', rate: '25' }],
    metadata: {
      assetTypes: [{ id: 'PRIVATE_LOAN', displayName: 'Loan', displayGroupRawValue: 'market', displayDescription: '', defaultUnitType: 'unit' }],
      institutions: [{ id: 'LOCAL_BANK', regionCode: 'US', displayName: 'Local bank', category: 'paymentProvider' }],
      unitTypes: [],
      fiatCurrencies: [{ code: '_:LOCAL', displayName: { en: 'Local currency' }, minorUnit: 2 }],
      cryptocurrencies: [{ code: '_:POINTS', displayName: { en: 'Points' }, decimals: 3 }],
      exchangeRates: { '_:POINTS': '25', '_:LOCAL': '80' },
    },
  };

  const converted = await convertLegacyJson(previousV2);
  const document = await importBackupDocument(JSON.stringify(converted));

  expect(document.assets[0]).toMatchObject({
    id: asset.id,
    type: 'BANK_ACCOUNT',
    unitType: 'SQ_METER',
    currency: 'CPOINTS',
    value: 9007199254740993n,
    note: 'bankAccount _:POINTS',
  });
  expect(document.snapshots[0]).toMatchObject({ currency: 'CPOINTS', total: '1234.567', rate: '25' });
  expect(document.customAssetTypes[0]).toMatchObject({ group: 'MARKET', unit: 'UNIT' });
  expect(document.customInstitutions[0].category).toBe('PAYMENT_PROVIDER');
  expect(document.catalogs.fiatCurrencies?.[0].code).toBe('CLOCAL');
  expect(document.catalogs.cryptocurrencies?.[0].code).toBe('CPOINTS');
  expect(document.catalogs.exchangeRates).toEqual({ CPOINTS: '25', CLOCAL: '80' });
});

it('rejects collisions introduced by converting rate keys', async () => {
  await expect(
    convertLegacyJson({
      ...previous,
      catalogs: { exchangeRates: { '_:POINTS': '25', 'custom:POINTS': '50' } },
    })
  ).rejects.toThrow('Duplicate converted exchange rate code');
});
