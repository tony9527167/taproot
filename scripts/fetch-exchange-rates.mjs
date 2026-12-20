// Usage: node scripts/fetch-exchange-rates.mjs
// Refresh public/metadata/rates.json from the latest dated currency-api USD snapshot.
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const server = await createServer({
  root: fileURLToPath(new URL('../', import.meta.url)),
  server: { middlewareMode: true },
});
try {
  const { fetchExchangeRatesDocument, formatExchangeRatesFile } = await server.ssrLoadModule('/scripts/fetch-exchange-rates.ts');
  const { document, sourceUrl, failures } = await fetchExchangeRatesDocument();
  for (const failure of failures) {
    console.warn(`Skipped source: ${failure}`);
  }

  const target = new URL('../public/metadata/', import.meta.url);
  await mkdir(target, { recursive: true });
  await writeFile(new URL('rates.json', target), formatExchangeRatesFile(document));
  const fiatCount = document.fiatCurrenciesRates.length;
  const cryptoCount = document.cryptocurrenciesRates.length;
  console.log(`Wrote ${fiatCount} fiat and ${cryptoCount} crypto rates updated at ${document.updatedAtUtc} UTC from ${sourceUrl}`);
} finally {
  await server.close();
}
