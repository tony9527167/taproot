import { useLanguage } from '@/i18n/language';
import type { AssetCurrency } from '@/models/assetCurrency';
import { SearchableSelect } from './SearchableSelect';
import { useCurrencyOptions, type CurrencyOptionsProps } from './useCurrencyOptions';

export function CurrencyInput({
  value,
  onChange,
  ...catalogs
}: CurrencyOptionsProps & {
  value: AssetCurrency;
  onChange: (currency: AssetCurrency) => void;
}) {
  const { t } = useLanguage();
  const options = useCurrencyOptions(catalogs, value);

  return <SearchableSelect label={t.currency} value={value} onChange={onChange} emptyMessage={t.noCurrenciesFound} options={options} />;
}
