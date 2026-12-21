# Implementation

The app uses Preact, TypeScript, Vite, Tailwind CSS, and daisyUI. Domain models and financial calculations are separate from views and persistence. Amounts and quantities use scaled integers to preserve precision.

`useVault` coordinates loading, saving, and snapshots. The storage layer validates documents, handles encryption, and persists vault envelopes in IndexedDB. See [Vault Format v2](vault-format.md) for the data contract.

## Data transfer

See [Taproot Vault Format v2](vault-format.md) for storage, encryption, and data interpretation rules.

Web JSON backups use payload schema version 2 and store custom asset types, institutions, units, cryptocurrencies, and exchange rates together under `metadata`. They preserve assets and history. Legacy backups are normalized during import where supported. Leave the password blank for an unencrypted backup.

## Navigation

Views use hash routes, so direct links and refreshes work on static hosting without server rewrite rules. For example, `https://<domain>/#/settings/cryptocurrencies` opens Settings → Metadata → Cryptocurrencies after the local vault loads. Mixed-case links such as `/#/Settings/Cryptocurrencies` are normalized to lowercase.

Main routes are `/#/`, `/#/assets`, and `/#/settings`. Settings pages use `/settings/` followed by `snapshots`, `asset-types`, `institutions`, `metadata`, `unit-types`, `fiat-currencies`, `cryptocurrencies`, `exchange-rates`, `online-metadata`, or `data`. Unknown routes return to Overview. Browser Back/Forward follows navigation history; subpage Back buttons return to their parent view.

## Metadata and search indexing

`index.html` contains static title, description, Open Graph/Twitter, theme-color, and `WebApplication` JSON-LD metadata, plus a no-JavaScript summary, and `public/robots.txt` allows crawling. At runtime, `src/app/documentMetadata.ts` updates the title, description, social fields, and Open Graph locale from the active route and language; `<html lang>` follows the language provider. Hash routes remain client-side UI states, so the root document is the indexable page. Canonical links, social preview images, and a sitemap need the production origin and are added once that URL is configured.

## Assets

Country flags in `public/flags/` come from [circle-flags](https://github.com/HatScripts/circle-flags) (MIT license). They are vendored locally so flag rendering stays consistent across platforms and works offline, instead of relying on operating-system emoji fonts.

<!-- cspell:ignore cryptofonts cryptoicons -->

Cryptocurrency icons in `public/crypto-icons/` come from [cryptoicons](https://github.com/Cryptofonts/cryptoicons) (GNU license). They are vendored locally for the same reasons. Run `node scripts/sync-cryptocurrency-icons.mjs` from the repository root to refresh the icons for all built-in cryptocurrencies.

## Metadata

- [Online metadata and JSON fields](./online-metadata.md)
- [Institution IDs](./institution-ids.md)
