# Metadata IDs (v2)

Application metadata IDs and groups use uppercase ASCII letters, digits, and
underscores; camel case becomes upper snake case (`bankAccount` → `BANK_ACCOUNT`).
Custom IDs match `[A-Z][A-Z0-9_]{0,15}`. The `_:` and `custom:` prefixes are invalid.
Currency codes cannot reuse any built-in fiat or cryptocurrency code and must be
unique across both currency catalogs.

Custom asset-type, unit-type, institution, fiat-currency, and cryptocurrency IDs
are generated automatically when opening the add modal and displayed as read-only
text. Generation avoids existing custom, online, and built-in IDs. Keep IDs stable
when changing names or other metadata. Institution IDs are unique across regions.

Built-in institution IDs follow [institution-ids.md](institution-ids.md); external
BICs, icon names, locale tags, and other external identifiers retain their formats.
The default institution ID is `DEFAULT`.

The app reads and writes clean v2 data only. Run `scripts/convert-legacy-data.ts`
for previous payloads, including earlier v2 files. It rewrites definitions,
references, groups, categories, and exchange-rate keys together, preserving asset
UUIDs, amounts, names, and notes. Converted collisions are rejected.

A currency is selectable only when its definition and an effective positive
exchange rate both exist. USD is the fixed base (100). Missing rates appear as
disabled currency options with a warning; existing assets remain editable.
