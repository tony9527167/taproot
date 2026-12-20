# Taproot

A free browser app for tracking multi-currency assets and net worth, with locally stored data and optional backup encryption.

- Manage assets, custom metadata, and exchange rates.
- Track net worth and snapshots across currencies.
- Import and export backups.

Online metadata has no preset service, so the app works offline until you configure a source; once configured, it downloads exchange rates, financial institutions, and cryptocurrencies from your URLs while assets and balances stay on your device. First-launch defaults for user preferences are controlled by `globalOptions` in `src/configs.ts`.

Cloud sync, bank connections, and subscriptions are outside the current scope.

This web app is refactored from a previous closed-source iOS app that originally supported TDF/data format v1.

## Documentation

- [Online metadata](docs/online-metadata.md)
- [Design](docs/design.md)
- [Implementation](docs/implementation.md)
- [Development](docs/development.md)
- [Source layout](docs/source-layout.md)
