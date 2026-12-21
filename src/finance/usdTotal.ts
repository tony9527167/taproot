import type { Asset } from '@/models/asset';
import { formatCurrencyTotal } from './currencyTotal';
import { exchangeRates } from './exchange-rates';

/** Total net worth in USD. Kept as the fixed-base entry point for existing callers. */
export function formatUsdTotal(assets: readonly Asset[], rates: Readonly<Record<string, string>> = exchangeRates): string | null {
  return formatCurrencyTotal(assets, rates, 'USD');
}
