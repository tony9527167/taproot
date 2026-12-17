# Import samples

Import one JSON file through Settings → Data → Import. These are unencrypted
Vault v2 backups; no password is required. Review the import preview before
confirming replacement of existing data.

| File                               | Fictional profile                                                                                         | Assets |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------- | ------ |
| `cn-public-official.json`          | Mainland China senior public official with substantial gray income, cash, property, gold and collectibles | 9      |
| `hk-finance-professional.json`     | Hong Kong securities professional with HKD/USD investments and retirement savings                         | 8      |
| `us-diversified-middle-class.json` | US middle-class investor with diversified funds, retirement savings and digital assets                    | 11     |

All people, holdings, income descriptions and valuations are fictional. The
mainland profile is a test scenario, not a claim about any real individual.
Amounts and exchange rates are fixed test values, not current market quotes.
Market valuations are dated December 17, 2026 UTC. Rates use currency units per
100 USD, including BTC and ETH. Crypto quantities exercise eight decimal places.
Property values are gross assets: these samples do not model mortgages or debts.
History is empty so importing does not invent historical performance. Set the
primary currency to CNY, HKD or USD respectively when reviewing each profile;
backups do not change application preferences.

The structure follows the original asset model (scaled integer amounts, quantities and
market valuation timestamps) and the shared [Vault format](../docs/vault-format.md).
Each file contains the complete unencrypted envelope, with a JSON-string payload.
