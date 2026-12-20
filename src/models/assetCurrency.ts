import type { BuiltinCryptocurrency } from './cryptocurrencyCatalog';
import type { customIdentifierPrefix } from './customType';

// Based on 2026 economic forecasts and global trade data,
// here is a list of the top N countries and currencies we support.
export const AssetCurrencyUSD = 'USD';
export const AssetCurrencyEUR = 'EUR';
export const AssetCurrencyJPY = 'JPY';
export const AssetCurrencyGBP = 'GBP';
export const AssetCurrencyCNY = 'CNY';

export const AssetCurrencyHKD = 'HKD';
export const AssetCurrencyAUD = 'AUD';
export const AssetCurrencyCAD = 'CAD';
export const AssetCurrencyCHF = 'CHF';
export const AssetCurrencySGD = 'SGD';

export const AssetCurrencyNZD = 'NZD';
export const AssetCurrencyKRW = 'KRW';
export const AssetCurrencyTHB = 'THB';
export const AssetCurrencyPHP = 'PHP';
export const AssetCurrencyINR = 'INR';

export const AssetCurrencyIDR = 'IDR';
export const AssetCurrencySAR = 'SAR';
export const AssetCurrencyAED = 'AED';
export const AssetCurrencyKWD = 'KWD';
export const AssetCurrencySEK = 'SEK';

export const AssetCurrencyNOK = 'NOK';
export const AssetCurrencyDKK = 'DKK';
export const AssetCurrencyPLN = 'PLN';
export const AssetCurrencyHUF = 'HUF';
export const AssetCurrencyCZK = 'CZK';

export const AssetCurrencyILS = 'ILS';
export const AssetCurrencyTRY = 'TRY';
export const AssetCurrencyZAR = 'ZAR';
export const AssetCurrencyBRL = 'BRL';
export const AssetCurrencyMXN = 'MXN';

export const AssetCurrencyRUB = 'RUB';
export const AssetCurrencyMOP = 'MOP';
export const AssetCurrencyTWD = 'TWD';
export const AssetCurrencyCNH = 'CNH';

export type BuiltinAssetCurrency =
  | typeof AssetCurrencyUSD
  | typeof AssetCurrencyEUR
  | typeof AssetCurrencyJPY
  | typeof AssetCurrencyGBP
  | typeof AssetCurrencyCNY
  //
  | typeof AssetCurrencyHKD
  | typeof AssetCurrencyAUD
  | typeof AssetCurrencyCAD
  | typeof AssetCurrencyCHF
  | typeof AssetCurrencySGD
  //
  | typeof AssetCurrencyNZD
  | typeof AssetCurrencyKRW
  | typeof AssetCurrencyTHB
  | typeof AssetCurrencyPHP
  | typeof AssetCurrencyINR
  //
  | typeof AssetCurrencyIDR
  | typeof AssetCurrencySAR
  | typeof AssetCurrencyAED
  | typeof AssetCurrencyKWD
  | typeof AssetCurrencySEK
  //
  | typeof AssetCurrencyNOK
  | typeof AssetCurrencyDKK
  | typeof AssetCurrencyPLN
  | typeof AssetCurrencyHUF
  | typeof AssetCurrencyCZK
  //
  | typeof AssetCurrencyILS
  | typeof AssetCurrencyTRY
  | typeof AssetCurrencyZAR
  | typeof AssetCurrencyBRL
  | typeof AssetCurrencyMXN
  //
  | typeof AssetCurrencyRUB
  | typeof AssetCurrencyMOP
  | typeof AssetCurrencyTWD
  | typeof AssetCurrencyCNH;

export type AssetCurrency = BuiltinAssetCurrency | BuiltinCryptocurrency | `${typeof customIdentifierPrefix}:${string}`;
