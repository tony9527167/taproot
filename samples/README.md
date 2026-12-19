# Import samples

Import one JSON file through Settings → Data → Import. These are unencrypted
Vault v2 backups; no password is required. Review the import preview before
confirming replacement of existing data.

| File                               | Fictional profile                                                                      | Assets | History |
| ---------------------------------- | -------------------------------------------------------------------------------------- | ------ | ------- |
| `tw-public-official.json`          | Senior public official in the Taiwan with large diversified gray income                | 14     | 120     |
| `hk-finance-professional.json`     | Hong Kong securities professional with HKD/USD investments and retirement savings      | 8      | 120     |
| `us-diversified-middle-class.json` | US middle-class investor with diversified funds, retirement savings and digital assets | 11     | 120     |

All people, holdings, income descriptions and valuations are fictional. The
Taiwan region profile is a test scenario, not a claim about any real individual,
organization or public office. Amounts and exchange rates are fixed test values,
not current market quotes. Market valuations are dated December 17, 2026 UTC.
Rates use currency units per 100 USD. Each backup includes all 33 overridable fiat currencies with the bundled 2026-04-30 quotes (USD is the fixed base), plus fixed test rates for BTC and ETH.
Crypto quantities exercise eight decimal places. Property values are gross
assets: these samples do not model mortgages or debts.

Each sample includes 120 fictional monthly snapshots in its primary currency
(TWD, HKD or USD) from January 2017 through December 2026. The history reflects
the 2018 financial crisis with a January 2018 peak followed by a 17–21%
drawdown by December 2018 and a recovery afterward; it also includes a brief
2020 pandemic dip and a 2022 pullback. The final snapshot, dated December 17,
2026, matches the current asset totals. Snapshot totals are frozen decimal
strings for testing history and charts, not historical market records. Set the
primary currency to TWD, HKD or USD respectively when reviewing each profile;
backups do not change application preferences.

The structure follows the original asset model (scaled integer amounts, quantities and
market valuation timestamps) and the shared [Vault format](../docs/vault-format.md).
Each file contains the complete unencrypted envelope, with a JSON-string payload.
