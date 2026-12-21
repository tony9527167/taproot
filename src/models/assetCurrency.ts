import type { BuiltinCryptocurrency } from './cryptocurrencyCatalog';
import type { customIdentifierPrefix } from './customType';
import type { BuiltinFiatCurrency } from './fiatCurrencyCatalog';

export type { BuiltinFiatCurrency } from './fiatCurrencyCatalog';
export type AssetCurrency = BuiltinFiatCurrency | BuiltinCryptocurrency | `${typeof customIdentifierPrefix}:${string}`;
