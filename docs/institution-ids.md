# Institution IDs (v2)

Institution IDs are uppercase and at most 16 characters, including prefixes.
Keep IDs unchanged when names or other metadata change.

Special case: records whose `id` starts with `__COMMENT_` are comments, not
institutions. Skip them before ID classification and validation; they are exempt
from institution field and length requirements and never appear in the app.

Shared custom metadata rules: [metadata-ids.md](metadata-ids.md).

## Formats

| Type               | Format                                                        | Example                                       |
| ------------------ | ------------------------------------------------------------- | --------------------------------------------- |
| Official BIC/SWIFT | Verified 11-character BIC; append `XXX` to an 8-character BIC | `CHASUS33XXX`                                 |
| Built-in internal  | `_` + entity (1–6) + country (2) + location (2)               | `_USMARTHKHK` a Hong Kong broker uSMART       |
| Custom             | `_:` + entity (1–10) + country (2) + location (2)             | `_:TENCENTHKHK` a payment provider WeChat Pay |

Check `_:` before `_` when identifying the type. Unprefixed IDs require BIC
verification; matching the format alone is insufficient.

- Entity: recognizable abbreviation using `A–Z` and `0–9`.
- Country/region: uppercase **ISO 3166-1 alpha-2** code, such as `CN`, `HK`, or `US`.
- Location: common two-letter uppercase headquarters abbreviation, such as `BJ`
  for Beijing, `NY` for New York, `HK` for Hong Kong, or `SG` for Singapore.
- Use the specific legal entity's registered country and actual headquarters.
  Keep abbreviations consistent. Internal and custom IDs have no branch suffix.
- For official BICs, preserve the verified country, location, and branch fields.

The custom example illustrates the format, not a verified Tencent entity location.

## Choosing IDs

1. Prefer the institution's verified head-office BIC.
2. Otherwise, use a verified associated parent or subsidiary BIC, recording the
   legal entity, relationship, and source.
3. If neither is available, or associated-code reuse causes a regional identity
   collision, assign a built-in internal ID. Keep the BIC for its owning entry.
4. For account-defined institutions, assign a custom ID. Resolve collisions with
   a different recognizable entity abbreviation within the length limit.

Catalog identity is `regionCode:id`, compared without case. Distinct entries in
one region must not share it. Custom IDs must also be unique across regions on
creation and import. The BIC country may differ from the catalog region when an
associated entity is abroad.

## Looking up and verifying BIC/SWIFT codes

1. Find the exact legal entity in [GLEIF Search](https://search.gleif.org/#/record/213800U4GNTXRFYZKG18), checking its name, country, and address.
2. Open its [GLEIF API record](https://api.gleif.org/api/v1/lei-records/213800U4GNTXRFYZKG18) and inspect `data.attributes.bic` for associated codes. An LEI is not a BIC; missing codes do not prove that none exists.
3. Cross-check the code, entity, country, and branch with the institution's official website or a directory such as [Wise](https://wise.com/us/swift-codes/TRWIGB2BXXX). These links illustrate different institutions, not a matching pair.

Normalize verified 8-character codes by appending `XXX`. A valid format alone does not verify ownership; if no code can be verified, use an internal ID.

## Catalog maintenance

Edit [scripts/data/institutions.json](../scripts/data/institutions.json) directly.
The app reads and validates this local catalog; no synchronization or generation
step is required. Each list entry contains `id`, `regionCode`, `displayName`, and `category`;
add a legal entity description when helpful. Check regional identity uniqueness before saving.
