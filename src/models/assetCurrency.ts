import type { BuiltinAssetCurrency } from './fiatCurrencyCatalog';
import type { BuiltinCryptocurrency } from './cryptocurrencyCatalog';
import type { customIdentifierPrefix } from './customType';

export type { BuiltinAssetCurrency } from './fiatCurrencyCatalog';
export type AssetCurrency = BuiltinAssetCurrency | BuiltinCryptocurrency | `${typeof customIdentifierPrefix}:${string}`;
