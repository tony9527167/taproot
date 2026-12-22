import type { BuiltinCryptocurrency } from './cryptocurrencyCatalog';
import type { CustomIdentifier } from './customType';
import type { BuiltinFiatCurrency } from './fiatCurrencyCatalog';

export type { BuiltinFiatCurrency } from './fiatCurrencyCatalog';
export type AssetCurrency = BuiltinFiatCurrency | BuiltinCryptocurrency | CustomIdentifier;
