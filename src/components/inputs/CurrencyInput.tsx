import { builtinCurrencies } from '../../models/currency';
import { currencies } from '../../models/metadata';
import { cryptocurrencyName, type CustomCryptocurrency } from '../../models/cryptocurrency';
import type { CustomFiatCurrency } from '../../models/fiatCurrency';
import { useLanguage } from '../../i18n/language';
import type { AssetCurrency } from '../../models/assetCurrency';
import { currencySearchNames, currencyDisplayName, fiatCurrencyName } from '../../models/currency';
import { metadataDisplayNameValues } from '../../models/metadataDisplayName';
import { CurrencyIcon } from '../icons/CurrencyIcon';
import { SearchableSelect } from './SearchableSelect';

export function CurrencyInput({
  value,
  onChange,
  fiatCurrencies = [],
  cryptocurrencies = [],
}: {
  value: AssetCurrency;
  onChange: (currency: AssetCurrency) => void;
  fiatCurrencies?: readonly CustomFiatCurrency[];
  cryptocurrencies?: readonly CustomCryptocurrency[];
}) {
  const { t, language } = useLanguage();
  const codes: readonly AssetCurrency[] = [...new Set([value, ...currencies(fiatCurrencies, cryptocurrencies)])];
  return (
    <SearchableSelect
      label={t.currency}
      value={value}
      onChange={onChange}
      emptyMessage={t.noCurrenciesFound}
      options={codes.map((code) => {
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
          leadingContent: <CurrencyIcon code={code} class="h-full w-full" />,
        };
      })}
    />
  );
}
