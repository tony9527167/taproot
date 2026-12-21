# Taproot Vault Format

This document specifies Taproot Vault Format v2 independently of any implementation.
The format has two layers: an envelope (storage and encryption) and a payload
(assets, history, and custom metadata). Supported versions are **envelope 1**
and **payload 2**. Earlier payload versions are rejected; changing a version
number alone does not migrate the data. Loading and importing never convert v0/v1
payloads automatically. Convert older backups with the CLI before importing:

```sh
node scripts/convert-legacy-data.mjs input.tdf output.json
```

The same command accepts legacy `.tdf`, `.csv`, and `.json` inputs. It detects
formats by content and writes a validated v2 JSON backup without overwriting an
existing output file. JSON inputs support raw v0/v1 payloads and earlier v2 identifiers, plain or encrypted
backup envelopes, metadata wrappers, and original account-based v1 exports.
CSV conversion normalizes legacy currency and unit labels while preserving amounts
and history. TDF conversion authenticates the encrypted container and preserves
any embedded web metadata. Fields absent from the input cannot be reconstructed.

For encrypted input, set `TAPROOT_VAULT_PASSWORD` in your environment before
running the command. Encrypted input produces an encrypted v2 backup using the
same password; plain inputs produce plain backups. Passwords are never printed.

## Storage and encoding

- Backup files are UTF-8 JSON containing one envelope object, without a binary header.
- Browser storage uses IndexedDB database `taproot`, database version `1`, object
  store `vaults`, key `primary`. Its value is the envelope object, not JSON text.
- JSON property order and whitespace are insignificant, except for the exact AAD
  serialization specified below. Writers emit the documented fields; readers
  currently ignore unknown fields, which may be lost when saving again.
- `revision` is an integer from `0` to `9007199254740991`. New vaults and exports
  start at `0`. Local updates increment it by one and atomically compare the
  previous revision before replacing storage, rejecting concurrent changes.
- Passwords and derived encryption keys are not stored in the envelope.

## Envelope

An unencrypted envelope contains these fields:

```json
{
  "envelopeVersion": 1,
  "revision": 0,
  "encryption": { "name": "none" },
  "payload": "{\"version\":2,\"assets\":[],\"snapshots\":[],\"metadata\":{\"assetTypes\":[],\"institutions\":[],\"unitTypes\":[],\"cryptocurrencies\":[],\"exchangeRates\":{}}}"
}
```

`payload` is a **JSON string**, not a nested object. Plain envelopes must not
contain `kdf` or `ciphertext`. A blank export password selects this mode.

An encrypted envelope has the following shape. Angle-bracket values below are
placeholders for Base64 strings, not usable ciphertext:

```json
{
  "envelopeVersion": 1,
  "revision": 0,
  "kdf": {
    "name": "PBKDF2",
    "hash": "SHA-256",
    "iterations": 600000,
    "salt": "<16 random bytes, Base64>"
  },
  "encryption": {
    "name": "AES-GCM",
    "iv": "<12 random bytes, Base64>"
  },
  "ciphertext": "<ciphertext followed by 16-byte authentication tag, Base64>"
}
```

Encrypted envelopes must not contain `payload`. Binary fields use canonical,
padded standard Base64 (`A-Z`, `a-z`, `0-9`, `+`, `/`), without whitespace.

### Encryption and decryption

1. Encode the nonempty password as UTF-8 without trimming or Unicode normalization.
2. Generate a cryptographically random 16-byte salt for a new encrypted vault.
   Derive a 32-byte key using PBKDF2-HMAC-SHA-256. Writers use `600000` iterations;
   readers accept integer counts from `600000` through `2000000` inclusive.
3. Encode the payload JSON as UTF-8. Do not compress it.
4. Generate a fresh random 12-byte IV for **every encryption**, including saves
   with the same key and salt. Encrypt with AES-256-GCM and a 128-bit tag.
5. Supply these exact additional authenticated data (AAD) bytes: UTF-8 encoding
   of the compact JSON array below, with no spaces or newline. Substitute the
   actual numeric versions, revision, iteration count, and Base64 salt:

   ```text
   ["taproot-vault",1,0,"PBKDF2","SHA-256",600000,"<salt>","AES-GCM",128]
   ```

6. Store `ciphertext || tag` in `ciphertext`; store the IV separately. The salt
   and IV are public. Envelope metadata is visible, but included in authentication
   through AAD or the GCM operation itself.

To read, validate the envelope, decode Base64, derive the key, reconstruct AAD,
and authenticate/decrypt. Decode the result as strict UTF-8, parse JSON, then
validate payload version and fields. Authentication failure must fail the read;
never reinterpret failed encrypted data as plaintext. Changing the revision or
other AAD fields requires encrypting again with a fresh IV.

The decoded `ciphertext` including tag must be 16–16777216 bytes. Plain payload
UTF-8 length plus 16 must also be at most 16777216 bytes. Backup import accepts
at most 33554432 UTF-8 bytes for the complete file.

## Payload

```json
{
  "version": 2,
  "assets": [],
  "snapshots": [],
  "metadata": {
    "assetTypes": [],
    "institutions": [],
    "unitTypes": [],
    "cryptocurrencies": [],
    "exchangeRates": {}
  }
}
```

All shown fields are written even when empty. Readers accept omitted `snapshots`
as `[]`; `assets`, `metadata`, and all five metadata collections are required.
Metadata contains user definitions and overrides, not copies of built-in catalogs.
Labels are descriptive; stable identifiers carry identity.

### Assets

| Field               | Meaning and encoding                                                                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                | UUID string in `8-4-4-4-12` hexadecimal form; unique ignoring case within assets.                                                                                         |
| `type`              | `CASH`, `BANK_ACCOUNT`, `SECURITIES`, `CRYPTO`, `REAL_ESTATE`, `VEHICLES`, `PRECIOUS_METALS_AND_JEWELRY`, `ELECTRONICS`, `COLLECTIBLES`, `OTHER`, or a custom identifier. |
| `value`             | Total asset value, a nonnegative integer encoded as a decimal string. It is not a unit price.                                                                             |
| `currency`          | Built-in currency or cryptocurrency code, or a custom identifier.                                                                                                         |
| `currencyScale`     | Integer from 0 through 9; value in currency units is `value / 10^currencyScale`.                                                                                          |
| `quantity`          | Nonnegative integer encoded as a decimal string.                                                                                                                          |
| `quantityScale`     | Integer from 0 through 18; quantity in measurement units is `quantity / 10^quantityScale`.                                                                                |
| `unitType`          | `UNIT`, `SHARE`, `GRAM`, `PING`, `SQ_FOOT`, `SQ_METER`, `ACRE`, `HECTARE`, `PERCENT`, `OTHER`, or a custom identifier.                                                    |
| `symbol`            | String, possibly empty; for example `AAPL`.                                                                                                                               |
| `note`              | String, possibly empty.                                                                                                                                                   |
| `valuationAtUnixMs` | Optional nonnegative safe integer, Unix milliseconds; required for `SECURITIES` and `CRYPTO`.                                                                             |
| `institution`       | Optional institution object, described below; built-in or custom.                                                                                                         |
| `accountName`       | Optional string.                                                                                                                                                          |

Unless marked optional, fields are required. Integer strings match
`0|[1-9][0-9]*` and must not exceed `9223372036854775807`. Use integer/decimal
arithmetic, not floating-point conversion. For example, `"123456"` at scale `2`
means `1234.56`; quantity `"52310000"` at scale `6` means `52.31`. Stored scales
are authoritative for interpreting amounts, independently of display precision.

Custom currency codes match `[A-Z][A-Z0-9_]{0,15}`; namespaced prefixes are invalid. Custom references should have matching metadata
definitions so a reader can display their names and units. Current payload
validation does not enforce reference completeness. Built-in currency codes are
uppercase stable currency identifiers (for example `USD`, `CNY`, `BTC`, `ETH`);
the supported catalog is application-version dependent. An independent reader
can retain codes and interpret stored amounts without knowing their labels.

### Snapshots

Each entry has `at` (Unix milliseconds, integer from `0` through
`8640000000000000`), `currency` (a built-in or custom currency code), and
`total` (an unscaled nonnegative decimal string, up to 256 integer digits and
optionally 1–9 fractional digits). `"1234.56"` means exactly 1234.56 currency units.
This freezes the historical total; do not recalculate it using current rates.

Optional `trigger` is one of `appLaunch`, `appForeground`, `assetsChanged`,
`netWorthViewAppeared`, `primaryCurrencyChanged`, or `manual`.

Optional `rate` records the currency units per 100 USD for `currency` at capture
time, using the same decimal-string format as `exchangeRates`. It documents the
rate in effect when the frozen total was saved.

### Metadata

| Collection         | Entry fields                                                              |
| ------------------ | ------------------------------------------------------------------------- |
| `assetTypes`       | `id`, `displayName`, `description`, `group`, `unit`.                      |
| `unitTypes`        | `id`, `displayName`, `description`, `group`.                              |
| `institutions`     | `id`, `regionCode`, `displayName`; optional `description` and `category`. |
| `cryptocurrencies` | `code`, `displayName`, `decimals`; optional `rate`.                       |
| `exchangeRates`    | Object mapping currency codes to positive decimal rate strings.           |

Custom asset type and unit IDs match `[A-Z][A-Z0-9_]{0,15}`; names must not be blank, descriptions are
strings (empty allowed), and groups are `LIQUID`, `MARKET`, `TANGIBLE`, or `OTHER`.
`unit` uses the same identifiers as asset `unitType`. IDs are unique
ignoring case within each collection. Only `group`, `description`, and `unit` are accepted; previous field names must be converted with `scripts/convert-legacy-data.ts`.

Institutions require nonempty `id` and `displayName` (whitespace alone is invalid), plus a two-letter ASCII
`regionCode`, normalized to uppercase. In metadata, IDs match `[A-Z][A-Z0-9_]{0,15}` and
must be unique ignoring case across regions, without reusing built-in IDs.
Embedded asset institutions can also use built-in IDs.
Optional `category` is `BANK`, `BROKERAGE`, `CRYPTO_EXCHANGE`, `PAYMENT_PROVIDER`,
`WALLET`, or `OTHER`; optional `description` is a string.

Custom cryptocurrency codes match `[A-Z][A-Z0-9_]{0,15}` and are unique; their
code must not collide with a built-in currency or cryptocurrency code.
`displayName` is an object with a nonempty required `en` string; `zh-CN` and
`zh-TW` are optional strings, with omitted or blank locales falling back to
English. `decimals` is an optional integer from 0 through 9 (default `8`)
specifying display precision. It does not replace an asset's stored
`currencyScale`.

Rates express **currency units per 100 USD**: `CNY: "720"` means 100 USD = 720 CNY.
To convert amount `A` from currency X to Y, use `A × rate(Y) / rate(X)`; USD's
rate is fixed at `100` and cannot be overridden. Rate strings match
`[0-9]+(\.[0-9]+)?`, contain a nonzero digit, and have at most 100 characters.
No sign, exponent, or separators are accepted. `exchangeRates` keys are supported
built-in currency/cryptocurrency codes or custom cryptocurrency codes. Overrides
take precedence over a custom cryptocurrency's optional `rate`. Missing rates
leave conversion unavailable; they do not imply zero or parity.

## Metadata-only backup

A metadata backup wraps the same envelope as
`{"format":"taproot-metadata","version":1,"envelope":{...}}`. Its payload must
have `assets: []`; metadata and snapshots are retained. The encryption rules are
unchanged. This file supplies metadata/history for merging, rather than replacing
the current asset balances.

Shared metadata identity rules are documented in [metadata-ids.md](metadata-ids.md).
