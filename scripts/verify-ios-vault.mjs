import { createServer } from 'vite';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

// node scripts/verify-ios-vault.mjs /path/to/taproot-core-swift
// The fixture was generated with Swift CryptoKit AES.GCM and CommonCrypto
// PBKDF2-SHA256, 100000 iterations, password "test-password", then validated by
// the Swift core CLI. Verify web exports with that independent decoder too.
const cli = process.argv[2];
if (!cli) throw new Error('Provide the Swift core CLI path.');
const directory = await mkdtemp(join(tmpdir(), 'taproot-interop-'));
const server = await createServer({ server: { middlewareMode: true } });
try {
  const { importIosVault, exportIosVault, parseCoreJson, decodeCoreVault } = await server.ssrLoadModule('/src/storage/iosVault.ts');
  const fixture = new Uint8Array(await readFile(new URL('../src/storage/fixtures/ios-vault.tdf', import.meta.url)));
  const document = await importIosVault(fixture, 'test-password');
  const { exportMetadataBackup, importBackupDocument } = await server.ssrLoadModule('/src/storage/vaultBackup.ts');
  const { mergeVaultDocuments } = await server.ssrLoadModule('/src/storage/mergeImport.ts');
  document.customAssetTypes = [
    { id: 'custom:holding', displayName: 'Private holding', displayDescription: '', displayGroupRawValue: 'other', defaultUnitType: 'custom:crate' },
  ];
  document.catalogs = {
    unitTypes: [{ id: 'custom:crate', displayName: 'Crate', displayDescription: '', displayGroupRawValue: 'tangible' }],
    exchangeRates: { EUR: '85.12345678901234567890' },
  };
  document.assets[0].type = 'custom:holding';
  document.assets[0].unitType = 'custom:crate';
  const companion = await exportMetadataBackup(document, 'test-password');
  const filename = join(directory, 'web-export.tdf');
  await writeFile(filename, await exportIosVault(document, 'test-password'));
  await promisify(execFile)(cli, ['-a', 'test-password', '-d', directory, filename]);
  const output = (await readdir(directory)).find((name) => name.endsWith('.json'));
  const returnedJson = await readFile(join(directory, output), 'utf8');
  const decoded = parseCoreJson(returnedJson);
  assert.equal(decoded.accounts[0].assets[0].value, '9007199254740993');
  assert.equal(decoded.accounts[0].assets[0].quantity, '1234567890123456789');
  assert.equal(decoded.accounts[0].displayName, 'Joint savings');
  assert.equal(decoded.taprootWeb, undefined);
  const returned = decodeCoreVault(returnedJson);
  returned.assets[0].value = 123n;
  const restored = mergeVaultDocuments(returned, await importBackupDocument(companion, 'test-password'));
  assert.equal(restored.assets[0].value, 123n);
  assert.deepEqual(restored.customAssetTypes, document.customAssetTypes);
  assert.deepEqual(restored.catalogs.unitTypes, document.catalogs.unitTypes);
  assert.deepEqual(restored.catalogs.exchangeRates, document.catalogs.exchangeRates);
  process.stdout.write('Swift core validated the .tdf export; companion restore preserved metadata and retained changed asset amounts.\n');
} finally {
  await server.close();
  await rm(directory, { recursive: true, force: true });
}
