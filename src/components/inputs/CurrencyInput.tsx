import { currencies } from '../../models/metadata';
import { cryptocurrencyName, type CustomCryptocurrency } from '../../models/cryptocurrency';
import { useLanguage } from '../../language';
import type { AssetCurrency } from '../../models/assetCurrency';
import { currencySearchNames } from '../../models/currency';
import { CurrencyIcon } from '../icons/CurrencyIcon';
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
  const codes: readonly AssetCurrency[] = [...new Set([value, ...currencies(cryptocurrencies)])];
  return (
    <SearchableSelect
      label={t.currency}
      value={value}
      onChange={onChange}
      emptyMessage={t.noCurrenciesFound}
      options={codes.map((code) => ({
        value: code,
        label: code,
        description: cryptocurrencyName(code, language ?? 'en', cryptocurrencies) ?? (code.startsWith('_:') ? '' : names.of(code)),
        searchText: currencySearchNames(code).join(' '),
        leadingContent: <CurrencyIcon code={code} class="h-full w-full" />,
      }))}
    />
  );
}
