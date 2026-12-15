import { builtinCryptocurrencies } from '../models/cryptocurrency';
import { builtinCurrencies } from '../models/currency';

export type CustomExchangeRates = Readonly<Record<string, string>>;
const storageKey = 'taproot.customExchangeRates.v1';

// Match the conversion boundary without rounding or coercing decimal input.
export function validExchangeRate(value: string): boolean {
  return value.length <= 100 && /^\d+(?:\.\d+)?$/.test(value) && /[1-9]/.test(value);
}

export function validateCustomRates(value: unknown): CustomExchangeRates {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid exchange rates.');
  const rates: Record<string, string> = {};
  for (const [code, rate] of Object.entries(value)) {
    // USD is the fixed base and cannot be overridden.
    if (
      code === 'USD' ||
      !([...builtinCurrencies, ...builtinCryptocurrencies].some((currency) => currency === code) || /^custom:[A-Z0-9]{1,10}$/.test(code)) ||
      typeof rate !== 'string' ||
      !validExchangeRate(rate)
    ) {
      throw new Error('Invalid exchange rate.');
    }
    rates[code] = rate;
  }
  return rates;
}

export function readCustomRates(): CustomExchangeRates {
  try {
    return validateCustomRates(JSON.parse(localStorage.getItem(storageKey) ?? '{}'));
  } catch {
    return {};
  }
}

/** Throw on persistence failure so callers retain the saved rates and retryable draft. */
export function saveCustomRates(rates: CustomExchangeRates): void {
  localStorage.setItem(storageKey, JSON.stringify(validateCustomRates(rates)));
}

/** Remove the legacy copy only after the vault transaction has succeeded. */
export function removeLegacyCustomRates(): void {
  try {
    localStorage.removeItem(storageKey);
  } catch {
    /* The vault remains authoritative. */
  }
}
