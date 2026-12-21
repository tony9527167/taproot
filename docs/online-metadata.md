# Online metadata

There is no preset service, so no requests are made until you configure a source. Turn on **Settings → Use online metadata** and open **Online metadata** to add one.

Set one **All metadata** URL, individual URLs for **Fiat exchange rates**, **Cryptocurrency exchange rates**, **Fiat currencies**, **Cryptocurrencies**, **Asset types**, **Unit types**, or **Financial institutions**, or combine both. An enabled category uses its own URL first, otherwise the all-metadata URL. Disable a category to exclude it. A failed category URL does not fall back to the all-metadata URL.

**Update now** refreshes all enabled, configured categories; the refresh button beside a category updates only that category. Updates also run on launch, enabling the feature, or saving source settings. There is no background polling. A shared URL is downloaded once per update.

The daily exchange-rates feed published by this repository at `/metadata/rates.json` follows the contract below with `updatedAtUtc`, `fiatCurrencyRates`, and `cryptocurrencyRates`. Use its URL for both **Fiat exchange rates** and **Cryptocurrency exchange rates**.

## JSON contract

The all-metadata URL returns an object with the relevant fields below. All top-level fields are optional. Present category fields must contain valid arrays and valid required item fields. Omitted categories contribute no online records. Errors appear beside the affected category, including categories using the all-metadata URL.

```json
{
  "updatedAtUtc": "2026-12-20 05:36:26",
  "fiatCurrencyRates": [
    { "code": "EUR", "rate": "85.700157" },
    { "code": "_:FIAT", "rate": "250" }
  ],
  "cryptocurrencyRates": [{ "code": "BTC", "rate": "0.0013178351" }],
  "fiatCurrencies": [{ "code": "_:FIAT", "minorUnit": 2, "displayName": { "en": "Example Fiat" } }],
  "cryptocurrencies": [{ "code": "_:EXAMPLE", "decimals": 8, "displayName": { "en": "Example Coin" } }],
  "assetTypes": [
    {
      "id": "LOAN",
      "unit": "unit",
      "description": "Private lending",
      "group": "other",
      "displayName": { "en": "Private loan", "zh-CN": "私人贷款", "zh-TW": "私人貸款" }
    }
  ],
  "unitTypes": [{ "id": "BARREL", "group": "tangible", "displayName": { "en": "Barrel", "zh-CN": "桶", "zh-TW": "桶" } }],
  "institutions": [
    {
      "id": "EXAMPLE_BANK",
      "regionCode": "US",
      "displayName": { "en": "Example Bank", "zh-CN": "示例银行", "zh-TW": "示例銀行" },
      "category": "bank",
      "description": "Example institution"
    }
  ]
}
```

A category URL accepts either the same object containing its category field, or the field's value alone. For example, a fiat rates URL can return `[{"code":"EUR","rate":"85.700157"}]`; an institutions URL can return an array. Use the object wrapper to include `updatedAtUtc`.

| Field                               | Meaning                                                                                                                                                                                                         |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `updatedAtUtc`                      | Optional actual update timestamp, `YYYY-MM-DD HH:MM:SS` in UTC; separate from the local download time. Displayed as **Updated (UTC)**. An invalid timestamp rejects the category.                               |
| `fiatCurrencyRates[].code`          | Built-in fiat code or custom `_:CODE` identifier; unique within the array. USD is fixed at 100 and must be omitted. Update built-in fiat quotes here.                                                           |
| `fiatCurrencyRates[].rate`          | Positive decimal **string** (at most 100 characters), quoted as currency units per **100 USD**.                                                                                                                 |
| `cryptocurrencyRates[].code`        | Built-in cryptocurrency code or custom `_:CODE` identifier; unique within the array. Update built-in crypto quotes here.                                                                                        |
| `cryptocurrencyRates[].rate`        | Positive decimal **string** (at most 100 characters), quoted as currency units per **100 USD**; `"250"` means 250 coins = USD 100.                                                                              |
| `fiatCurrencies[].code`             | Required. Unique custom identifier: `_:`, followed by 1–14 uppercase ASCII letters or digits. Must not duplicate a built-in fiat or crypto symbol. Update built-in fiat quotes through `fiatCurrencyRates`.     |
| `fiatCurrencies[].minorUnit`        | Optional integer decimal precision, 0–9; defaults to `2`. Keep the code and precision stable.                                                                                                                   |
| `fiatCurrencies[].displayName.en`   | Required nonempty English display name.                                                                                                                                                                         |
| `fiatCurrencies[].displayName.*`    | Optional `zh-CN` and `zh-TW` display names; omitted or blank locales fall back to English.                                                                                                                      |
| `cryptocurrencies[].code`           | Required. Unique custom identifier: `_:`, followed by 1–14 uppercase ASCII letters or digits. Must not duplicate a built-in fiat or crypto symbol. Update built-in crypto quotes through `cryptocurrencyRates`. |
| `cryptocurrencies[].decimals`       | Optional integer decimal precision, 0–9; defaults to `8`. Keep the code and precision stable.                                                                                                                   |
| `cryptocurrencies[].displayName.en` | Required nonempty English display name.                                                                                                                                                                         |
| `cryptocurrencies[].displayName.*`  | Optional `zh-CN` and `zh-TW` display names; omitted or blank locales fall back to English.                                                                                                                      |
| `assetTypes[].id`                   | Required. Unique asset-type identifier matching `[A-Z][A-Z0-9_]{0,15}` (at most 16 characters). Must not duplicate a built-in asset type, ignoring case.                                                        |
| `assetTypes[].group`                | Optional `liquid`, `market`, `tangible`, or `other`; defaults to `other`.                                                                                                                                       |
| `assetTypes[].unit`                 | Optional default unit for newly created assets; defaults to `unit`. Use a built-in unit ID from `metadata/unit-types.json` or a custom unit ID defined in `unitTypes`. Existing assets keep their unit.         |
| `assetTypes[].description`          | Optional description string; defaults to an empty string.                                                                                                                                                       |
| `assetTypes[].displayName.en`       | Required nonempty English display name.                                                                                                                                                                         |
| `assetTypes[].displayName.*`        | Optional `zh-CN` and `zh-TW` display names; omitted or blank locales fall back to English.                                                                                                                      |
| `unitTypes[].id`                    | Required. Unique unit identifier matching `[A-Z][A-Z0-9_]{0,15}` (at most 16 characters). Must not duplicate a built-in unit type, ignoring case.                                                               |
| `unitTypes[].group`                 | Optional `liquid`, `market`, `tangible`, or `other`; defaults to `other`.                                                                                                                                       |
| `unitTypes[].description`           | Optional description string; defaults to an empty string.                                                                                                                                                       |
| `unitTypes[].displayName.en`        | Required nonempty English display name.                                                                                                                                                                         |
| `unitTypes[].displayName.*`         | Optional `zh-CN` and `zh-TW` display names; omitted or blank locales fall back to English.                                                                                                                      |
| `institutions[].id`                 | Required. Stable ID matching `[A-Z][A-Z0-9_]{0,15}`. Unique together with `regionCode`, ignoring case. Built-in institution IDs are reserved across all regions.                                                |
| `institutions[].regionCode`         | Required. Two ASCII letters, normalized to uppercase.                                                                                                                                                           |
| `institutions[].displayName.en`     | Required nonempty English display name.                                                                                                                                                                         |
| `institutions[].displayName.*`      | Optional `zh-CN` and `zh-TW` display names; omitted or blank locales fall back to English.                                                                                                                      |
| `institutions[].description`        | Optional description string.                                                                                                                                                                                    |
| `institutions[].category`           | Optional `bank`, `brokerage`, `cryptoExchange`, `paymentProvider`, `wallet`, or `other`; defaults to `other`.                                                                                                   |

Asset types use `group`, `description`, and `unit` consistently with the internal model and built-in catalog. Online `displayName` is a localized object; the custom model stores the resolved English name as a string. Built-in `icon` is not currently supported by online asset types. The UI labels `unit` as **Default unit**.

Empty arrays clear that category's online records. Each successful update replaces its category atomically; malformed categories keep their previous cache while valid categories can update. Records are merged by currency code, asset type or unit type ID, or institution `(regionCode, id)`, with priority **manual custom → online → built-in**. A manual quote overrides an online quote. Metadata lists show online records as read-only, with source, download time, and `updatedAtUtc` when present.

Institution definitions cannot replace built-ins. Their settings list groups custom,
online, and built-in entries in that order. Custom entries take priority over online
entries with the same `(regionCode, id)`; removing a custom entry reveals the online entry.

## Storage and requests

Sources and validated caches are stored in this browser's local storage, separately from vault custom metadata and backups. Cache data is used only for its matching current source URL. Failed downloads retain that cache; changing a URL stops using the old source immediately. Disabling online metadata stops requests and excludes online data without deleting the cache.

Assets embed their selected institution. When saving assets, referenced online cryptocurrency definitions (code, `displayName`, and `decimals`) are retained in vault metadata, without pinning live quotes. Existing amounts and their stored precision are unchanged. These definitions survive disabling online metadata and backup export; unused online definitions remain cache-only.

URLs must use HTTPS (HTTP is allowed for localhost development), without credentials or fragments. Serve JSON directly without redirects, allow browser CORS access, and keep each response below 2 MiB. Requests time out after 20 seconds and omit cookies and referrers. No vault, asset, or balance data is sent. The remote server still sees normal connection information such as the client's IP address.
