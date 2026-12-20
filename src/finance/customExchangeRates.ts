import { isCustomIdentifier } from '../models/customType';
import { builtinCryptocurrencies } from '../models/cryptocurrency';
import { builtinCurrencies } from '../models/currency';

export type CustomExchangeRates = Readonly<Record<string, string>>;

// Match the conversion boundary without rounding or coercing decimal input.
export function validExchangeRate(value: string): boolean {
  return value.length <= 100 && /^\d+(?:\.\d+)?$/.test(value) && /[1-9]/.test(value);
}

export function validateCustomRates(value: unknown): CustomExchangeRates {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid exchange rates.');
  }
  const rates: Record<string, string> = {};
  for (const [code, rate] of Object.entries(value)) {
    // USD is the fixed base and cannot be overridden.
    if (
      code === 'USD' ||
      !([...builtinCurrencies, ...builtinCryptocurrencies].some((currency) => currency === code) || isCustomIdentifier(code)) ||
      typeof rate !== 'string' ||
      !validExchangeRate(rate)
    ) {
      throw new Error('Invalid exchange rate.');
    }
    rates[code] = rate;
  }
  return rates;
}
