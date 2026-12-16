import { Check, Search } from 'lucide-preact';
import { useState } from 'preact/hooks';
import { useLanguage } from '../language';
import { regionCurrencies, type HomeRegion } from '../homeRegion';
import { Flag } from './Flag';

export function RegionPicker({ value, onChange }: { value: HomeRegion; onChange: (region: HomeRegion) => void }) {
  const { t, language } = useLanguage();
  const [query, setQuery] = useState('');
  const names = new Intl.DisplayNames([language ?? 'en'], { type: 'region' });
  const aliases = ['en', 'zh-CN'].map((locale) => new Intl.DisplayNames([locale], { type: 'region' }));
  const regions = (Object.keys(regionCurrencies) as HomeRegion[]).filter((code) =>
    [code, regionCurrencies[code], names.of(code), ...aliases.map((alias) => alias.of(code))].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <>
      <label class="input mb-4 flex w-full items-center gap-2">
        <Search size={18} aria-hidden="true" />
        <input
          autoFocus
          class="grow min-w-0"
          type="search"
          aria-label={t.searchRegions}
          placeholder={t.searchRegions}
          value={query}
          onInput={(event) => setQuery(event.currentTarget.value)}
        />
      </label>
      <ul class="max-h-[50dvh] divide-y divide-base-300 overflow-y-auto rounded-box border border-base-300" aria-label={t.homeRegion}>
        {regions.map((code) => (
          <li key={code}>
            <button
              type="button"
              class="flex w-full items-center gap-3 p-3 text-left hover:bg-base-300 focus-visible:bg-base-300"
              aria-pressed={code === value}
              onClick={() => onChange(code)}
            >
              <span class="w-10 shrink-0 text-center" aria-hidden="true">
                <Flag code={code} class="h-7 w-7 align-middle" />
              </span>
              <span class="min-w-0 flex-1 break-words">{names.of(code)}</span>
              <span class="badge badge-ghost badge-sm shrink-0">{code}</span>
              <span class="w-10 shrink-0 text-right text-sm font-semibold text-base-content/65">{regionCurrencies[code]}</span>
              <span class="w-4 shrink-0">{code === value && <Check size={16} aria-hidden="true" />}</span>
            </button>
          </li>
        ))}
      </ul>
      {regions.length === 0 && (
        <p role="status" class="py-4 text-center text-base-content/65">
          {t.noRegionsFound}
        </p>
      )}
    </>
  );
}
