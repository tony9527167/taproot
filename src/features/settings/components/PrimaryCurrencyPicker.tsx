import { Search } from 'lucide-preact';
import { useState } from 'preact/hooks';
import { primaryCurrencyCodes } from '../../../preferences/primaryCurrency';
import { useLanguage } from '../../../i18n/language';
import { currencyDisplayName, currencySearchNames } from '../../../models/currency';
import type { BuiltinFiatCurrency } from '../../../models/assetCurrency';
import { fiatCurrencyCodeToRegionCode } from '../../../preferences/homeRegion';
import { Flag } from '../../../components/icons/Flag';
import { SettingsRow } from '../../../components/settings/SettingsRow';

export function PrimaryCurrencyPicker({ value, onChange }: { value: BuiltinFiatCurrency; onChange: (currency: BuiltinFiatCurrency) => void }) {
  const { t, language } = useLanguage();
  const [query, setQuery] = useState('');
  const currencies = primaryCurrencyCodes.filter((code) =>
    [code, currencyDisplayName(code, language ?? 'en'), ...currencySearchNames(code)].join(' ').toLowerCase().includes(query.trim().toLowerCase())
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
        {currencies.map((code) => (
          <li key={code}>
            <SettingsRow
              label={currencyDisplayName(code, language ?? 'en')}
              leadingContent={<Flag code={fiatCurrencyCodeToRegionCode(code) ?? '🏳️'} class="h-full w-full" />}
              selected={code === value}
              onClick={() => onChange(code)}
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
