import { CurrencyIcon } from '@/components/icons/CurrencyIcon';
import { isCurrencyAvailable } from '@/finance/currencyAvailability';
import { exchangeRates } from '@/finance/exchange-rates';
import { useLanguage } from '@/i18n/language';
import type { AssetCurrency } from '@/models/assetCurrency';
import { cryptocurrencyName, type CustomCryptocurrency } from '@/models/cryptocurrency';
import { builtinCurrencies, currencyDisplayName, currencySearchNames, fiatCurrencyName } from '@/models/currency';
import type { CustomFiatCurrency } from '@/models/fiatCurrency';
import { currencies } from '@/models/metadata';
import { metadataDisplayNameValues } from '@/models/metadataDisplayName';
import type { SelectOption } from './SearchableSelect';

export interface CurrencyOptionsProps {
  fiatCurrencies?: readonly CustomFiatCurrency[];
  cryptocurrencies?: readonly CustomCryptocurrency[];
  rates?: Readonly<Record<string, string>>;
}

export function useCurrencyOptions(
  { fiatCurrencies = [], cryptocurrencies = [], rates = exchangeRates }: CurrencyOptionsProps,
  value = ''
): SelectOption<AssetCurrency>[] {
  const { t, language } = useLanguage();
  const codes = [...new Set([...currencies(fiatCurrencies, cryptocurrencies), ...(value ? [value] : [])])];

  return codes.map((code) => {
    const fiatCurrency = builtinCurrencies.find((currency) => currency === code);
    const fiatName = fiatCurrencyName(code, language ?? 'en', fiatCurrencies);
    const cryptoName = cryptocurrencyName(code, language ?? 'en', cryptocurrencies);
    const customNames = [
      ...fiatCurrencies.filter((item) => item.code === code).flatMap((item) => metadataDisplayNameValues(item.displayName)),
      ...cryptocurrencies.filter((item) => item.code === code).flatMap((item) => metadataDisplayNameValues(item.displayName)),
    ];

    return {
      value: code,
      label: code,
      description: cryptoName ?? fiatName ?? (fiatCurrency ? currencyDisplayName(fiatCurrency, language ?? 'en') : ''),
      searchText: [...currencySearchNames(code), cryptoName, fiatName, ...customNames].filter(Boolean).join(' '),
      disabledReason: isCurrencyAvailable(code, rates, fiatCurrencies, cryptocurrencies)
        ? undefined
        : fiatName || cryptoName
          ? t.currencyRateMissing
          : t.currencyDefinitionMissing,
      leadingContent: <CurrencyIcon code={code} class="h-full w-full" />,
    };
  });
}
