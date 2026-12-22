# Development

## Getting started

```sh
npm ci
npm run dev
```

`npm ci` runs the prepare script to activate the version-controlled Husky hooks. If lifecycle scripts were disabled, run `npm run prepare` after installing dependencies.

## Sample data

Use the JSON backups in [`samples/`](../samples/README.md) to test imports and explore three fictional user profiles. In the running app, open Settings → Data → Import and select a sample file. No password is required. Review the preview before confirming replacement of existing data.

See the [sample guide](../samples/README.md) for profile details, currency settings, and valuation assumptions. When adding samples, follow the [vault format](vault-format.md) and keep all data fictional.

## Checks

```sh
npm run type:check
npm run lint
npm run format:check
npm run cspell:check
npm run test:run
npm run build
```

Use `npm run preview` to serve the production build locally. Tests use Vitest; run affected tests while developing. Verify changed forms, navigation, and responsive behavior in the browser. Follow [AGENTS.md](../AGENTS.md) for coding and interaction conventions.

## Exchange rates feed

`.github/workflows/rates.yml` runs daily at 01:17 UTC (09:17 UTC+8). It writes `rates.json` to the orphan `rates` branch, which holds only that file, then dispatches the Pages deploy; `master` never receives daily data commits. Before deploying, `deploy.yml` copies `rates.json` from the `rates` branch into `dist/metadata/`, so the app serves it same-origin at `/metadata/rates.json` (for example `https://taproot-web-app.pages.dev/metadata/rates.json`). Enter that URL for both the **Fiat exchange rates** and **Cryptocurrency exchange rates** sources in Online metadata.

The file follows the [online metadata contract](online-metadata.md) with `updatedAtUtc`, `fiatCurrencyRates`, and `cryptocurrencyRates` quoted per 100 USD for every fiat and crypto code in `metadata/rates-fiat-currencies.json` and `metadata/rates-cryptocurrencies.json`, except the fixed `USD` base. The `rates` branch contains only `rates.json`; never merge it into `master`.

```sh
node scripts/fetch-exchange-rates.mjs
```

- The script writes the gitignored `public/metadata/rates.json` for local builds and for the workflow output.
- The script loads the latest dated `@fawazahmed0/currency-api` v1 USD snapshot from jsDelivr, falling back to the `currency-api.pages.dev` mirror and then to the previous two UTC dates.
- Any missing or malformed code fails the run, so the last published file stays online.

## Source imports

Use `@/` for imports across source folders, such as `@/configs` or `@/models/asset`. Keep relative imports for neighboring files. The alias is defined in `tsconfig.app.json`; Vite and Vitest use Vite's built-in `resolve.tsconfigPaths` support to read that mapping. Keep Vite configuration imports and standalone Node.js scripts relative to their files.

## Extending the app

- Add domain contracts in `src/models/` and reusable calculations in `src/finance/`.
- Compose pages in `src/features/`; reuse controls from `src/components/` and translations from `src/i18n/i18n.ts`.
- Register navigation in `src/app/routing/routing.ts` and connect views through `src/app/App.tsx`.
- Update codecs, validation, migration, and import/export tests together when changing stored data. Keep the [vault specification](vault-format.md) aligned.
- Regenerate bundled catalogs with the matching `scripts/sync-*-catalog.mjs` script. Check each script's source and options before running it; do not edit generated data manually.
- `metadata/institutions.json` contains banks, brokerages, payment tools, and cryptocurrency exchanges that provide savings or investment services to individuals. Because the full list is vast, default additions focus on representative entities in CN, HK, SG, US, and the UK (region code `GB`). Edit this local catalog directly; no sync script is required.
- Follow the [institution ID rules](institution-ids.md) when adding or updating financial institutions.

See [implementation](implementation.md) for backup behavior and asset attribution.
