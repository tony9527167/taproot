import type { Asset } from '../models/asset';
import { exchangeRates } from './exchange-rates';
import { formatCurrencyTotal } from './currencyTotal';

/** Total net worth in USD. Kept as the fixed-base entry point for existing callers. */
export function formatUsdTotal(assets: readonly Asset[], rates: Readonly<Record<string, string>> = exchangeRates): string | null {
  return formatCurrencyTotal(assets, rates, 'USD');
}
