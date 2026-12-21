import { exchangeRates } from '../finance/exchange-rates';
import { defaultCurrency } from '../configs';
import type { BuiltinFiatCurrency } from '../models/assetCurrency';
import { builtinCurrencies } from '../models/currency';

const STORAGE_KEY = 'taproot.primaryCurrency';

/** Currencies that can be used for the net worth total. All built-ins have a bundled rate. */
export const primaryCurrencyCodes = builtinCurrencies.filter((code) => exchangeRates[code] !== undefined);

export function isPrimaryCurrency(value: unknown): value is BuiltinFiatCurrency {
  return typeof value === 'string' && primaryCurrencyCodes.some((code) => code === value);
}

export function readPrimaryCurrency(): BuiltinFiatCurrency {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isPrimaryCurrency(saved)) {
      return saved;
    }
  } catch {
    // Fall back to USD when storage is unavailable.
  }
  return defaultCurrency;
}

export function savePrimaryCurrency(currency: BuiltinFiatCurrency): void {
  if (!isPrimaryCurrency(currency)) {
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEY, currency);
  } catch {
    // The preference remains usable in memory for this session.
  }
}
