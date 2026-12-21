import { builtinCryptocurrencies, type CustomCryptocurrency } from '@/models/cryptocurrency';
import { builtinCurrencies } from '@/models/currency';
import type { CustomFiatCurrency } from '@/models/fiatCurrency';
import { validExchangeRate } from './customExchangeRates';
import { exchangeRates } from './exchange-rates';

export function isCurrencyAvailable(
  code: string,
  rates: Readonly<Record<string, string>> = exchangeRates,
  fiatCurrencies: readonly CustomFiatCurrency[] = [],
  cryptocurrencies: readonly CustomCryptocurrency[] = []
): boolean {
  const defined =
    [...builtinCurrencies, ...builtinCryptocurrencies].some((currency) => currency === code) ||
    [...fiatCurrencies, ...cryptocurrencies].some((currency) => currency.code === code);

  return defined && (code === 'USD' || (Object.hasOwn(rates, code) && validExchangeRate(rates[code])));
}
