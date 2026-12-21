# Metadata IDs (v2)

Custom fiat and cryptocurrency codes
start with `_:`. IDs contain 1–14 uppercase ASCII letters or digits after the
prefix, with a maximum total length of 16 characters. Keep IDs unchanged when
names or other metadata change. IDs are unique ignoring case within each catalog.

Use recognizable abbreviations when assigning IDs manually. Built-in institution IDs
follow the country and headquarters rules in [institution-ids.md](institution-ids.md).
Other metadata has no geographic suffix.
Built-in IDs retain their existing domain formats.

The app reads and writes v2 only. Legacy prefix conversion belongs exclusively to
`scripts/convert-legacy-data.ts`, which rewrites definitions, references, and rate
keys together. Arbitrary legacy IDs receive deterministic uppercase IDs; names,
notes, amounts, and asset UUIDs remain unchanged. Duplicate converted metadata
is rejected by v2 validation rather than silently merged.

Custom asset-type, unit-type, and institution IDs are generated automatically when opening the add modal and
are displayed as read-only text, without an ID input. New IDs match `[A-Z][A-Z0-9_]{0,15}` (at most 16
characters). Generation avoids existing custom, online, and built-in IDs within each category,
ignoring case. Custom and online definitions cannot replace built-in entries.
Custom institution IDs must also be unique across regions.
Online institutions use the same ID format and cannot reuse
any built-in institution ID, including the default institution.
