import { Search } from 'lucide-preact';
import { useState } from 'preact/hooks';
import { primaryCurrencyCodes } from '../../primaryCurrency';
import { useLanguage } from '../../language';
import { currencyDisplayName, currencySearchNames } from '../../models/currency';
import type { BuiltinAssetCurrency } from '../../models/assetCurrency';
import { currencyFlagCode } from '../../homeRegion';
import { Flag } from '../icons/Flag';
import { SettingsRow } from './SettingsRow';

export function PrimaryCurrencyPicker({ value, onChange }: { value: BuiltinAssetCurrency; onChange: (currency: BuiltinAssetCurrency) => void }) {
  const { t, language } = useLanguage();
  const [query, setQuery] = useState('');
  const names = new Intl.DisplayNames([language ?? 'en'], { type: 'currency' });
  const aliases = ['en', 'zh-CN'].map((locale) => new Intl.DisplayNames([locale], { type: 'currency' }));
  const currencies = primaryCurrencyCodes.filter((code) =>
    [code, names.of(code), ...aliases.map((alias) => alias.of(code)), ...currencySearchNames(code)].join(' ').toLowerCase().includes(query.trim().toLowerCase())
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
              label={currencyDisplayName(code, names)}
              leadingContent={<Flag code={currencyFlagCode(code)} class="h-full w-full" />}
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
