import { Search } from 'lucide-preact';
import { useState } from 'preact/hooks';

import { UnavailableCurrencyHint } from '@/components/inputs/UnavailableCurrencyHint';
import { useCurrencyOptions, type CurrencyOptionsProps } from '@/components/inputs/useCurrencyOptions';
import { SettingsRow } from '@/components/settings/SettingsRow';
import { useLanguage } from '@/i18n/language';
import type { AssetCurrency } from '@/models/assetCurrency';
import { fiatCurrencies } from '@/models/metadata';

export function PrimaryCurrencyPicker({
  value,
  onChange,
  ...catalogs
}: CurrencyOptionsProps & { value: AssetCurrency; onChange: (currency: AssetCurrency) => void }) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const fiatCodes = new Set(fiatCurrencies(catalogs.fiatCurrencies));
  const options = useCurrencyOptions(catalogs).filter((option) => fiatCodes.has(option.value));
  const currencies = options.filter((option) =>
    [option.value, option.description, option.searchText].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <>
      <label class="input mb-4 flex w-full items-center gap-2">
        <Search size={18} aria-hidden="true" />
        <input
          autoFocus
          class="grow min-w-0"
          type="search"
          aria-label={t.searchCurrencies}
          placeholder={t.searchCurrencies}
          value={query}
          onInput={(event) => setQuery(event.currentTarget.value)}
        />
      </label>
      <ul class="max-h-[50dvh] divide-y divide-base-300 overflow-y-auto rounded-box border border-base-300" aria-label={t.primaryCurrency}>
        {currencies.map((option) => (
          <li key={option.value} title={option.disabledReason}>
            <SettingsRow
              label={option.description || option.value}
              leadingContent={option.leadingContent}
              disabled={!!option.disabledReason}
              value={option.disabledReason ? <UnavailableCurrencyHint reason={option.disabledReason} /> : undefined}
              selected={option.value === value}
              onClick={() => {
                if (!option.disabledReason) {
                  onChange(option.value);
                }
              }}
            />
          </li>
        ))}
      </ul>
      {currencies.length === 0 && (
        <p role="status" class="py-4 text-center text-base-content/65">
          {t.noCurrenciesFound}
        </p>
      )}
    </>
  );
}
