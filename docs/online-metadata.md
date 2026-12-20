# Online metadata

There is no preset service, so no requests are made until you configure a source. Turn on **Settings → Use online metadata** and open **Online metadata** to add one.

Set one **All metadata** URL, individual URLs for **Exchange rates**, **Financial institutions**, or **Cryptocurrencies**, or combine both. An enabled category uses its own URL first, otherwise the all-metadata URL. Disable a category to exclude it. A failed category URL does not fall back to the all-metadata URL.

**Update now** refreshes all enabled, configured categories; the refresh button beside a category updates only that category. Updates also run on launch, enabling the feature, or saving source settings. There is no background polling. A shared URL is downloaded once per update.

## JSON contract

The all-metadata URL returns an object with the relevant fields below. Each enabled category using that URL must have its field present. Omit categories that are disabled or use their own URL.

```json
{
  "rateDate": "2026-12-17",
  "exchangeRates": { "EUR": "85.700157", "BTC": "0.0013178351", "_:EXAMPLE": "250" },
  "institutions": [{ "id": "example-bank", "regionCode": "US", "displayName": "Example Bank", "category": "bank", "description": "Example institution" }],
  "cryptocurrencies": [{ "code": "_:EXAMPLE", "name": "Example Coin", "minorUnit": 8, "rate": "250" }]
}
```

A category URL accepts either the same object containing its category field, or the field's value alone. For example, a rates URL can return `{"EUR":"85.700157"}`; an institutions URL can return an array. Use the object wrapper to include `rateDate`.

| Field                          | Meaning                                                                                                                                                                                                                                                                      |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `exchangeRates`                | Object mapping supported fiat/crypto codes or custom `_:CODE` identifiers to positive decimal **strings** (at most 100 characters). Quotes are currency units per **100 USD**, including crypto; `"250"` means 250 coins = USD 100. USD is fixed at 100 and must be omitted. |
| `rateDate`                     | Optional actual quote date, `YYYY-MM-DD`; separate from the local download timestamp.                                                                                                                                                                                        |
| `institutions[].id`            | Stable institution ID; unique together with `regionCode`, ignoring case. IDs containing `:` must follow the custom `_:CODE` format.                                                                                                                                          |
| `institutions[].regionCode`    | Two ASCII letters, normalized to uppercase.                                                                                                                                                                                                                                  |
| `institutions[].displayName`   | Nonempty display name.                                                                                                                                                                                                                                                       |
| `institutions[].description`   | Optional description string.                                                                                                                                                                                                                                                 |
| `institutions[].category`      | Optional `bank`, `brokerage`, `cryptoExchange`, `paymentProvider`, `wallet`, or `other`.                                                                                                                                                                                     |
| `cryptocurrencies[].code`      | Unique custom identifier: `_:`, followed by 1–14 uppercase ASCII letters or digits. Must not duplicate a built-in fiat or crypto symbol. Update built-in crypto quotes through `exchangeRates`.                                                                              |
| `cryptocurrencies[].name`      | Nonempty display name.                                                                                                                                                                                                                                                       |
| `cryptocurrencies[].minorUnit` | Integer decimal precision, 0–9. Keep the code and precision stable.                                                                                                                                                                                                          |
| `cryptocurrencies[].rate`      | Optional quote with the same string format and units as `exchangeRates`. An explicit `exchangeRates` entry takes precedence.                                                                                                                                                 |

Empty arrays/objects clear that category's online records. Each successful update replaces its category atomically; malformed categories keep their previous cache while valid categories can update. Records are merged by currency code or institution `(regionCode, id)`, with priority **manual custom → online → built-in**. A manual cryptocurrency quote also overrides an online quote. Metadata lists show online records as read-only, with source and download time.

## Storage and requests

Sources and validated caches are stored in this browser's local storage, separately from vault custom metadata and backups. Cache data is used only for its matching current source URL. Failed downloads retain that cache; changing a URL stops using the old source immediately. Disabling online metadata stops requests and excludes online data without deleting the cache.

Assets embed their selected institution. When saving assets, referenced online cryptocurrency definitions (code, name, precision) are retained in vault metadata, without pinning live quotes. Existing amounts and their stored precision are unchanged. These definitions survive disabling online metadata and backup export; unused online definitions remain cache-only.

URLs must use HTTPS (HTTP is allowed for localhost development), without credentials or fragments. Serve JSON directly without redirects, allow browser CORS access, and keep each response below 2 MiB. Requests time out after 20 seconds and omit cookies and referrers. No vault, asset, or balance data is sent. The remote server still sees normal connection information such as the client's IP address.
