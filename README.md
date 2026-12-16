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

The app reads only v2 payloads. With Node.js 24 and dependencies installed, convert
an exported v1 JSON backup (or raw v1 payload) to a new importable backup:

```sh
node scripts/convert-vault-v1.mjs old-vault.json vault-v2.json
```

For encrypted input, set `TAPROOT_VAULT_PASSWORD` through your shell's secret input
mechanism. The output stays encrypted with the same password and fresh salt/IV.
Plain input stays plain. The converter preserves assets, history, and custom
metadata, supplies missing collections and default units, validates v2 data, and
resets the backup revision to zero. Metadata-only backups are also supported.
It refuses to overwrite an existing output file. Keep the original until you have
successfully imported and checked the result. Conversion runs outside the app;
the app does not migrate browser storage automatically.

## Development

Run `npm run dev` for the development server. Validation commands are `npm run test:run`, `npm run build`, `npm run lint`, `npm run format:check`, and `npm run cspell:check`.

To verify encrypted transfers against an independently built Swift core CLI:

```sh
node scripts/verify-ios-vault.mjs /path/to/taproot-core-swift
```

Automatic snapshots run while the page is open and visible. App lock, biometrics, and quick reconciliation are optional features outside the current implementation. Cloud sync, bank connections, live market prices, and subscriptions are outside the current scope.
