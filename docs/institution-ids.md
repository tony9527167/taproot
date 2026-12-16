# Institution IDs

<!-- cspell:ignore BKCH BKCHCNBJXXX -->

Institution IDs are persistent identifiers, separate from display names. Keep an
existing ID when changing an institution's name, description, or category: saved
assets and backups contain institution IDs.

## Built-in catalog

The source is [`scripts/data/institutions.json`](../scripts/data/institutions.json),
copied from the iOS app's `Taproot/Resources/Data/institutions.json`. IDs are
assigned in that data file; the catalog sync script does not generate them.

Many existing IDs follow an 11-character BIC/SWIFT-style structure:

```text
BKCH CN BJ XXX
|    |  |  +-- Branch identifier
|    |  +----- Location identifier
|    +-------- Country code
+------------- Institution identifier
```

For example, the catalog stores `BKCHCNBJXXX` for Bank of China. This describes the
stored value's structure; neither the JSON nor the sync script verifies that it
is an officially assigned BIC/SWIFT code. Do not infer official registration from
the shape of an ID or generate a supposed official code from an institution name.

When adding a built-in institution:

1. Reuse its existing ID if it is already represented in the source catalog.
2. Prefer a verified official institution identifier when one is available. Record
   the source in the change description so reviewers can verify it.
3. Otherwise, assign a stable, descriptive internal ID. The implementation does
   not require a BIC-shaped value. Reserve the `custom:` prefix for user metadata.
4. Supply a two-letter `regionCode`, a `displayName`, and the appropriate category.
   Add a description when it helps users recognize the institution.
5. Check for duplicates using the case-insensitive combination of region and ID.
   The same ID may appear in different regions; the catalog identity is
   `${regionCode}:${id}` converted to uppercase.
6. Keep the iOS source and this repository's JSON aligned, then regenerate:

   ```sh
   node scripts/sync-institution-catalog.mjs
   ```

The script filters comment and incomplete records and keeps the first entry for
each catalog identity. Review the JSON for duplicates before running it; duplicate
records are silently omitted from the generated output. Do not edit
[`src/models/institutionCatalog.ts`](../src/models/institutionCatalog.ts) directly.

## Custom institutions

The web editor generates an ID when a new custom institution draft is created:

```ts
const id = `custom:${globalThis.crypto.randomUUID()}`;
```

See [`InstitutionSettings.tsx`](../src/components/InstitutionSettings.tsx). Editing
an existing institution retains its ID. Web imports require a lowercase `custom:`
prefix, a nonempty suffix, and unique custom IDs ignoring case, even across regions.

The iOS institution editor instead accepts a user-entered ID and normalizes it
through `CustomMetadataID.normalizedTokenStorageID`: uppercase letters and digits
are retained, spaces and punctuation become separators, repeated separators are
collapsed, and the `custom:` prefix is added. For example, `my bank` becomes
`custom:MY_BANK`. Its source files are
`Taproot/Sources/Views/Institution/InstitutionEditorView.swift` and
`Taproot/Sources/Models/CustomMetadataID.swift` in the iOS repository.

Treat imported custom IDs as opaque identifiers. Preserve them rather than
regenerating them from display names or converting them to the other platform's
creation format.
