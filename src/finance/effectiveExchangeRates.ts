import { cryptocurrencyRates } from '@/models/cryptocurrency';
import { fiatCurrencyRates } from '@/models/fiatCurrency';
import type { VaultCatalogs } from '@/models/vaultCatalogs';
import { exchangeRates } from './exchange-rates';

export function effectiveExchangeRates(catalogs: VaultCatalogs = {}, onlineRates: Readonly<Record<string, string>> = {}): Readonly<Record<string, string>> {
  return {
    ...exchangeRates,
    ...onlineRates,
    ...fiatCurrencyRates(catalogs.fiatCurrencies),
    ...cryptocurrencyRates(catalogs.cryptocurrencies),
    ...catalogs.exchangeRates,
    USD: exchangeRates.USD,
  };
}
