# Design

Taproot keeps asset tracking in the browser without requiring an account or backend. It supports multi-currency holdings, built-in and custom metadata, net worth summaries, and historical snapshots.

[Online metadata](online-metadata.md) has no preset service, so the app works offline until you configure a source. Public metadata is downloaded only from URLs you configure, while assets and balances remain local.

Data stays in local IndexedDB. Local storage is unencrypted by default; backup encryption is optional. Exchange rates are bundled with the app and can be supplemented online or overridden manually.

First-launch defaults for user preferences are controlled by `globalOptions` in `src/configs.ts`. Preferences saved by the user always override these defaults. **Settings → Data → More → Reset all settings** clears everything in local storage and reloads with first-launch defaults; assets, snapshots, and custom metadata kept in IndexedDB are unaffected.

The interface adapts to desktop and mobile. Settings group related actions and open editors or searchable pickers when needed. Imports show a preview before replacement or merging; failed operations preserve existing data.

Automatic snapshots run while the page is open and visible. App lock, biometrics, and quick reconciliation are outside the current implementation. Cloud sync, bank connections, and subscriptions are outside the current scope.
