import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const [input, output] = process.argv.slice(2);
if (!input || !output || process.argv.length !== 4) {
  throw new Error('Usage: node scripts/convert-vault-v1.mjs <input.json> <output.json>');
}

const text = await readFile(input, 'utf8');
if (Buffer.byteLength(text) > 32 * 1024 * 1024) {
  throw new Error('Input exceeds 32 MiB.');
}

const server = await createServer({
  root: fileURLToPath(new URL('../', import.meta.url)),
  server: { middlewareMode: true },
});
try {
  const { convertVaultV1 } = await server.ssrLoadModule('/scripts/convert-vault-v1.ts');
  const envelope = await convertVaultV1(JSON.parse(text), process.env.TAPROOT_VAULT_PASSWORD ?? '');
  await writeFile(output, `${JSON.stringify(envelope, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
  process.stdout.write('Converted vault to v2.\n');
} finally {
  await server.close();
}
