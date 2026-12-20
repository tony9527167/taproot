import { isCustomIdentifier } from '../models/customType';
import { builtinCryptocurrencies } from '../models/cryptocurrency';
import { builtinCurrencies } from '../models/currency';

export type CustomExchangeRates = Readonly<Record<string, string>>;

export interface ExchangeRateEntry {
  code: string;
  rate: string;
}

// Match the conversion boundary without rounding or coercing decimal input.
export function validExchangeRate(value: string): boolean {
  return value.length <= 100 && /^\d+(?:\.\d+)?$/.test(value) && /[1-9]/.test(value);
}

/** Validates metadata rate lists as unique `{ code, rate }` entries. */
export function decodeExchangeRateEntries(value: unknown, label: string, isAllowedCode: (code: string) => boolean): ExchangeRateEntry[] {
  if (!Array.isArray(value)) {
    throw new Error(`Expected ${label} rates array.`);
  }
  const seen = new Set<string>();
  return value.map((item): ExchangeRateEntry => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`Invalid ${label} rate.`);
    }
    const { code, rate } = item as Record<string, unknown>;
    if (typeof code !== 'string' || !isAllowedCode(code) || seen.has(code)) {
      throw new Error(`Invalid or duplicate ${label} rate code.`);
    }
    if (typeof rate !== 'string' || !validExchangeRate(rate)) {
      throw new Error(`Invalid ${label} exchange rate.`);
    }
    seen.add(code);
    return { code, rate };
  });
}

export function exchangeRateMap(entries: readonly ExchangeRateEntry[] = []): Record<string, string> {
  return Object.fromEntries(entries.map(({ code, rate }) => [code, rate]));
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
