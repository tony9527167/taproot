import type { BuiltinFiatCurrency } from './fiatCurrencyCatalog';
import type { BuiltinCryptocurrency } from './cryptocurrencyCatalog';
import type { customIdentifierPrefix } from './customType';

export type { BuiltinFiatCurrency } from './fiatCurrencyCatalog';
export type AssetCurrency = BuiltinFiatCurrency | BuiltinCryptocurrency | `${typeof customIdentifierPrefix}:${string}`;
