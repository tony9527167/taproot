# Source layout

| Path                                        | Responsibility                                                 |
| ------------------------------------------- | -------------------------------------------------------------- |
| `src/main.tsx`                              | Browser entry point                                            |
| `src/app/App.tsx`                           | Application composition and shared state wiring                |
| `src/app/routing/routing.ts`                | Hash routes and navigation                                     |
| `src/features/`                             | Feature views, components, and page-specific hooks             |
| `src/components/`                           | Reusable interface components                                  |
| `src/models/`                               | Domain contracts and metadata catalogs                         |
| `src/onlineMetadata/`                       | Online source contracts, client, cache, and shared provider    |
| `src/finance/`                              | Financial calculations, rates, and validation                  |
| `src/storage/`                              | Vault codecs, encryption, persistence, CSV transfers           |
| `scripts/fixtures/`                         | Legacy conversion test fixtures                                |
| `src/vault/useVault.ts`                     | Vault lifecycle and state coordination                         |
| `src/preferences/automaticSnapshots.ts`     | Snapshot scheduling                                            |
| `src/i18n/i18n.ts`, `src/i18n/language.tsx` | Translations and language context                              |
| `src/index.css`, `src/app/app.css`          | Global styles and application layout                           |
| `public/`                                   | Static assets, flags, and cryptocurrency icons                 |
| `scripts/`                                  | Icon synchronization and legacy conversion tools               |
| `samples/`                                  | Fictional JSON backups and import testing instructions         |
| `docs/`                                     | Design, implementation, development, and format specifications |
| `.husky/`                                   | Version-controlled Git hooks                                   |
| `package.json`, `vite.config.ts`            | Commands, dependencies, build and test configuration           |

`src/app/` owns application composition, document metadata, and routing. Shared first-launch defaults and application constants live in `src/configs.ts`.
`src/preferences/` owns persisted preferences and snapshot scheduling.
Feature-specific UI lives under `src/features/`; shared inputs, icons, settings rows, and dialogs remain in `src/components/`.
Shared financial and storage constraints live in `src/models/limitsV1.ts`.

Tests live beside the modules they cover as `*.test.ts` or `*.test.tsx`.

Institution, fiat currency, and cryptocurrency metadata are maintained in `metadata/`.
The catalog modules in `src/models/` import and validate these JSON files directly.

Built-in metadata uses separate JSON lists in `metadata/`: `asset-types.json`, `asset-groups.json`, `unit-types.json`, `regions.json`, `fiat-currencies.json`, `cryptocurrencies.json`, `rates-fiat-currencies.json`, `rates-cryptocurrencies.json`, and `institutions.json`. Each entry contains an explicit `id` or `code`; institutions contain both `id` and `regionCode`. Each rate catalog contains `updatedAtUtc` (`YYYY-MM-DD HH:MM:SS`) and a `fiatCurrencyRates` or `cryptocurrencyRates` array of `{ code, rate }` entries, with each rate a decimal string quoted as currency units per 100 USD; `USD` is omitted from the fiat list. Regions always define `defaultCurrency`; an optional `currencies` list declares multiple supported currencies and must include the default. Asset types reference group and default unit identifiers and store localized names and icon identifiers.

Built-in names use `displayName: { "en": "…", "zh-CN": "…", "zh-TW": "…" }`. Unavailable translations are empty strings; display falls back to English. Search includes the currency code and every `displayName` value across supported languages. Currency and region translations are checked-in snapshots from Node.js `Intl.DisplayNames`; existing catalog names are preserved. Custom and online currency definitions use the same `displayName` object shape with optional `zh-CN` and `zh-TW` translations.
