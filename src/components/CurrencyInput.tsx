import { useLanguage } from '../language';
import type { AssetCurrency } from '../models/assetCurrency';
import { builtinCurrencies, currencySearchNames } from '../models/currency';
import { SearchableSelect } from './SearchableSelect';

export function CurrencyInput({ value, onChange }: { value: AssetCurrency; onChange: (currency: AssetCurrency) => void }) {
  const { t, language } = useLanguage();
  const names = new Intl.DisplayNames([language ?? 'en'], { type: 'currency' });
  const codes: readonly AssetCurrency[] = builtinCurrencies.includes(value as (typeof builtinCurrencies)[number])
    ? builtinCurrencies
    : [value, ...builtinCurrencies];
  return (
    <SearchableSelect
      label={t.currency}
      value={value}
      onChange={onChange}
      emptyMessage={t.noCurrenciesFound}
      options={codes.map((code) => ({
        value: code,
        label: code,
        description: code.startsWith('custom:') ? '' : names.of(code),
        searchText: currencySearchNames(code).join(' '),
      }))}
    />
  );
}
