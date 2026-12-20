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
| `scripts/`                        | Icon synchronization and legacy conversion tools               |
| `samples/`                        | Fictional JSON backups and import testing instructions         |
| `docs/`                           | Design, implementation, development, and format specifications |
| `.husky/`                         | Version-controlled Git hooks                                   |
| `package.json`, `vite.config.ts`  | Commands, dependencies, build and test configuration           |

Tests live beside the modules they cover as `*.test.ts` or `*.test.tsx`.

Institution, fiat currency, and cryptocurrency metadata are maintained in `metadata/`.
The catalog modules in `src/models/` import and validate these JSON files directly.

Built-in metadata uses separate JSON lists in `metadata/`: `asset-types.json`, `asset-groups.json`, `unit-types.json`, `regions.json`, `fiat-currencies.json`, `cryptocurrencies.json`, `rates-fiat-currencies.json`, `rates-cryptocurrencies.json`, and `institutions.json`. Each entry contains an explicit `id` or `code`; institutions contain both `id` and `regionCode`. Each rate catalog contains `updatedAtUtc` (`YYYY-MM-DD HH:MM:SS`) and a `fiatCurrenciesRates` or `cryptocurrenciesRates` array of `{ code, rate }` entries, with each rate a decimal string quoted as currency units per 100 USD; `USD` is omitted from the fiat list. Regions always define `defaultCurrency`; an optional `currencies` list declares multiple supported currencies and must include the default. Asset types reference group and default unit identifiers and store localized names and icon identifiers.

Built-in names use `displayName: { "en": "…", "zh-CN": "…", "zh-TW": "…" }`. Unavailable translations are empty strings; display falls back to English. Search includes the currency code and every `displayName` value across supported languages. Currency and region translations are checked-in snapshots from Node.js `Intl.DisplayNames`; existing catalog names are preserved. Custom and online currency definitions use the same `displayName` object shape with optional `zh-CN` and `zh-TW` translations.
