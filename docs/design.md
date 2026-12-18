# Design

Taproot keeps asset tracking in the browser without requiring an account or backend. It supports multi-currency holdings, built-in and custom metadata, net worth summaries, and historical snapshots.

Offline use is the default. Optional [online metadata](online-metadata.md) downloads public metadata from configured URLs while assets and balances remain local.

Data stays in local IndexedDB. Local storage is unencrypted by default; backup encryption is optional. Exchange rates are bundled with the app and can be supplemented online or overridden manually.

The interface adapts to desktop and mobile. Settings group related actions and open editors or searchable pickers when needed. Imports show a preview before replacement or merging; failed operations preserve existing data.

Automatic snapshots run while the page is open and visible. App lock, biometrics, and quick reconciliation are outside the current implementation. Cloud sync, bank connections, and subscriptions are outside the current scope.
