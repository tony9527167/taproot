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
  const { importIosVault, exportIosVault, parseCoreJson } = await server.ssrLoadModule('/src/storage/iosVault.ts');
  const fixture = new Uint8Array(await readFile(new URL('../src/storage/fixtures/ios-vault.tdf', import.meta.url)));
  const document = await importIosVault(fixture, 'test-password');
  const filename = join(directory, 'web-export.tdf');
  await writeFile(filename, await exportIosVault(document, 'test-password'));
  await promisify(execFile)(cli, ['-a', 'test-password', '-d', directory, filename]);
  const output = (await readdir(directory)).find((name) => name.endsWith('.json'));
  const decoded = parseCoreJson(await readFile(join(directory, output), 'utf8'));
  assert.equal(decoded.accounts[0].assets[0].value, '9007199254740993');
  assert.equal(decoded.accounts[0].assets[0].quantity, '1234567890123456789');
  assert.equal(decoded.accounts[0].displayName, 'Joint savings');
  process.stdout.write('Swift core validated the web .tdf export and preserved both Int64 values.\n');
} finally {
  await server.close();
  await rm(directory, { recursive: true, force: true });
}
