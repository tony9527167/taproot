# Metadata IDs (v2)

All custom asset type IDs, unit IDs, institution IDs, and cryptocurrency codes
start with `_:`. IDs contain 1–14 uppercase ASCII letters or digits after the
prefix, with a maximum total length of 16 characters. Keep IDs unchanged when
names or other metadata change. IDs are unique ignoring case within each catalog;
custom institution IDs must also be unique across regions.

Use recognizable abbreviations when assigning IDs manually. Institution IDs
follow the additional country and headquarters rules in
[institution-ids.md](institution-ids.md). Other metadata has no geographic suffix.
Built-in IDs retain their existing domain formats.

The app reads and writes v2 only. Legacy prefix conversion belongs exclusively to
`scripts/convert-legacy-data.ts`, which rewrites definitions, references, and rate
keys together. Arbitrary legacy IDs receive deterministic uppercase IDs; names,
notes, amounts, and asset UUIDs remain unchanged. Duplicate converted metadata
is rejected by v2 validation rather than silently merged.
