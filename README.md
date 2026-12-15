# Taproot

Taproot is a free browser app for tracking multi-currency assets and net worth. Assets are stored locally in IndexedDB. Local storage is unencrypted by default; backup encryption is optional.

## Data transfer

Web JSON backups preserve assets, custom metadata, manual exchange rates, and history. Leave the password blank for an unencrypted backup.

iOS CSV transfers assets and history, but does not carry custom metadata definitions. Export rejects asset fields that the iOS importer would silently skip.

Encrypted iOS vaults (`.tdf`) transfer assets. The current iOS app discards unknown Web metadata fields when exporting again and does not import history from this format. For a complete round trip:

1. In Export, choose the iOS vault format and enter a password. Download the metadata backup, then export the vault.
2. After editing in iOS, import the returned vault into Web and review the merge or replacement preview.
3. Import the metadata backup using the same password. This import only merges metadata and history; it keeps current assets and amounts.

## Development

Run `npm run dev` for the development server. Validation commands are `npm run test:run`, `npm run build`, `npm run lint`, `npm run format:check`, and `npm run cspell:check`.

To verify encrypted transfers against an independently built Swift core CLI:

```sh
node scripts/verify-ios-vault.mjs /path/to/taproot-core-swift
```

Automatic snapshots run while the page is open and visible. App lock, biometrics, and quick reconciliation are optional features outside the current implementation. Cloud sync, bank connections, live market prices, and subscriptions are outside the current scope.
