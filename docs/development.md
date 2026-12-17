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

## Extending the app

- Add domain contracts in `src/models/` and reusable calculations in `src/finance/`.
- Compose pages in `src/views/`; reuse controls from `src/components/` and translations from `src/i18n.ts`.
- Register navigation in `src/routing.ts` and connect views through `src/app.tsx`.
- Update codecs, validation, migration, and import/export tests together when changing stored data. Keep the [vault specification](vault-format.md) aligned.
- Regenerate bundled catalogs with the matching `scripts/sync-*-catalog.mjs` script. Check each script's source and options before running it; do not edit generated data manually.
- Edit the financial institution catalog in `scripts/data/institutions.json` directly; the app reads this local data without a sync script.
- Follow the [institution ID rules](institution-ids.md) when adding or updating financial institutions.
- See the [institution ID audit](institution-id-audit.md) for catalog-wide classification, sources, and legal entity matches.

See [implementation](implementation.md) for backup behavior and asset attribution.
