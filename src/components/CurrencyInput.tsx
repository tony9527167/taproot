import { builtinCryptocurrencies, cryptocurrencyName, type CustomCryptocurrency } from '../models/cryptocurrency';
import { useLanguage } from '../language';
import type { AssetCurrency } from '../models/assetCurrency';
import { builtinCurrencies, currencySearchNames } from '../models/currency';
import { SearchableSelect } from './SearchableSelect';

export function CurrencyInput({
  value,
  onChange,
  cryptocurrencies = [],
}: {
  value: AssetCurrency;
  onChange: (currency: AssetCurrency) => void;
  cryptocurrencies?: readonly CustomCryptocurrency[];
}) {
  const { t, language } = useLanguage();
  const names = new Intl.DisplayNames([language ?? 'en'], { type: 'currency' });
  const codes: readonly AssetCurrency[] = [...new Set([value, ...builtinCurrencies, ...builtinCryptocurrencies, ...cryptocurrencies.map((item) => item.code)])];
  return (
    <SearchableSelect
      label={t.currency}
      value={value}
      onChange={onChange}
      emptyMessage={t.noCurrenciesFound}
      options={codes.map((code) => ({
        value: code,
        label: code,
        description: cryptocurrencyName(code, language ?? 'en', cryptocurrencies) ?? (code.startsWith('custom:') ? '' : names.of(code)),
        searchText: currencySearchNames(code).join(' '),
      }))}
    />
  );
}
