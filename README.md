# Taproot

Taproot is a free browser app for tracking multi-currency assets and net worth. Assets are stored locally in IndexedDB. Local storage is unencrypted by default; backup encryption is optional.

## Data transfer

See [Taproot Vault Format v2](docs/vault-format.md) for storage, encryption, and data interpretation rules.

Web JSON backups use payload schema version 2 and store custom asset types, institutions, units, cryptocurrencies, and exchange rates together under `metadata`. They preserve assets and history. Earlier web payload schemas are not supported. Leave the password blank for an unencrypted backup.

iOS CSV transfers assets and history, but does not carry custom metadata definitions. Export rejects asset fields that the iOS importer would silently skip.

Encrypted iOS vaults (`.tdf`) transfer assets. The current iOS app discards unknown Web metadata fields when exporting again and does not import history from this format. For a complete round trip:

1. In Export, choose the iOS vault format and enter a password. Download the metadata backup, then export the vault.
2. After editing in iOS, import the returned vault into Web and review the merge or replacement preview.
3. Import the metadata backup using the same password. This import only merges metadata and history; it keeps current assets and amounts.

## Convert an earlier vault

The app reads only v2 payloads. Earlier backup formats are not supported.

## Development

Run `npm run dev` for the development server. Validation commands are `npm run test:run`, `npm run build`, `npm run lint`, `npm run format:check`, and `npm run cspell:check`.

To verify encrypted transfers against an independently built Swift core CLI:

```sh
node scripts/verify-ios-vault.mjs /path/to/taproot-core-swift
```

Automatic snapshots run while the page is open and visible. App lock, biometrics, and quick reconciliation are optional features outside the current implementation. Cloud sync, bank connections, live market prices, and subscriptions are outside the current scope.

## Assets

Country flags in `public/flags/` come from [circle-flags](https://github.com/HatScripts/circle-flags) (MIT license). They are vendored locally so flag rendering stays consistent across platforms and works offline, instead of relying on operating-system emoji fonts.

<!-- cspell:ignore cryptofonts cryptoicons -->

Cryptocurrency icons in `public/crypto-icons/` come from [cryptoicons](https://github.com/Cryptofonts/cryptoicons) (GNU license). They are vendored locally for the same reasons. Run `node scripts/sync-crypto-icons.mjs` to refresh the icons for all built-in cryptocurrencies.

## Navigation

Views use hash routes, so direct links and refreshes work on static hosting without server rewrite rules. For example, `https://<domain>/#/settings/cryptocurrencies` opens Settings → Metadata → Cryptocurrencies after the local vault loads. Mixed-case links such as `/#/Settings/Cryptocurrencies` are normalized to lowercase.

Main routes are `/#/`, `/#/assets`, and `/#/settings`. Settings pages use `/settings/` followed by `snapshots`, `asset-types`, `institutions`, `metadata`, `unit-types`, `fiat-currencies`, `cryptocurrencies`, `exchange-rates`, or `data`. Unknown routes return to Overview. Browser Back/Forward follows navigation history; subpage Back buttons return to their parent view.
