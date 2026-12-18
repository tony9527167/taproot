# Source layout

| Path                              | Responsibility                                                 |
| --------------------------------- | -------------------------------------------------------------- |
| `src/main.tsx`                    | Browser entry point                                            |
| `src/app.tsx`                     | Application composition and shared state wiring                |
| `src/routing.ts`                  | Hash routes and navigation                                     |
| `src/views/`                      | Pages and page-specific hooks                                  |
| `src/components/`                 | Reusable interface components                                  |
| `src/models/`                     | Domain contracts and metadata catalogs                         |
| `src/onlineMetadata/`             | Online source contracts, client, cache, and shared provider    |
| `src/finance/`                    | Financial calculations, rates, and validation                  |
| `src/storage/`                    | Vault codecs, encryption, persistence, CSV transfers           |
| `scripts/fixtures/`               | Legacy conversion test fixtures                                |
| `src/useVault.ts`                 | Vault lifecycle and state coordination                         |
| `src/automaticSnapshots.ts`       | Snapshot scheduling                                            |
| `src/i18n.ts`, `src/language.tsx` | Translations and language context                              |
| `src/*.css`                       | Global styles and application layout                           |
| `public/`                         | Static assets, flags, and cryptocurrency icons                 |
| `scripts/`                        | Catalog generation and legacy conversion tools                 |
| `samples/`                        | Fictional JSON backups and import testing instructions         |
| `docs/`                           | Design, implementation, development, and format specifications |
| `.husky/`                         | Version-controlled Git hooks                                   |
| `package.json`, `vite.config.ts`  | Commands, dependencies, build and test configuration           |

Tests live beside the modules they cover as `*.test.ts` or `*.test.tsx`.

Currency precision and searchable names are maintained in `scripts/data/currency-catalog.json`.
Run `node scripts/sync-currency-catalog.mjs` to regenerate `src/models/currencyCatalog.ts`
using the project formatter.
