import { readFile, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const [input, output] = process.argv.slice(2);
if (!input || !output || process.argv.length !== 4) {
  throw new Error('Usage: node scripts/convert-legacy-data.mjs <input.tdf|input.csv|input.json> <output.json>');
}

const server = await createServer({
  root: fileURLToPath(new URL('../', import.meta.url)),
  server: { middlewareMode: true },
});
try {
  const { convertLegacyData, MAX_BACKUP_BYTES } = await server.ssrLoadModule('/scripts/convert-legacy-data.ts');
  if ((await stat(input)).size > MAX_BACKUP_BYTES) {
    throw new Error('Input exceeds 32 MiB.');
  }
  const data = await readFile(input);
  const envelope = await convertLegacyData(new Uint8Array(data), process.env.TAPROOT_VAULT_PASSWORD ?? '');
  await writeFile(output, `${JSON.stringify(envelope, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
  process.stdout.write('Converted vault to v2.\n');
} finally {
  await server.close();
}
