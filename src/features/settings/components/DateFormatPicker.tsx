import { Check, Search } from 'lucide-preact';
import { useState } from 'preact/hooks';
import { dateFormats, localDateTime, defaultDateFormat, type DateFormat } from '../../../preferences/dateFormat';
import { useLanguage } from '../../../i18n/language';

export function DateFormatPicker({ onChange }: { onChange: (format: DateFormat) => void }) {
  const { t, language, dateFormat = defaultDateFormat } = useLanguage();
  const [query, setQuery] = useState('');
  const now = Date.now();
  const search = query.trim().toLowerCase();
  const options = dateFormats
    .map((item) => ({ ...item, preview: localDateTime(now, item.pattern).split(' ')[0] }))
    .filter(({ pattern, en, zh, zhTW, preview }) => [pattern, en, zh, zhTW, preview].join(' ').toLowerCase().includes(search));
  return (
    <>
      <label class="input mb-4 flex w-full items-center gap-2">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          autoFocus
          class="min-w-0 grow"
          aria-label={t.searchDates}
          placeholder={t.searchDates}
          value={query}
          onInput={(event) => setQuery(event.currentTarget.value)}
        />
      </label>
      <ul class="max-h-[50dvh] divide-y divide-base-300 overflow-y-auto rounded-box border border-base-300" aria-label={t.dateFormat}>
        {options.map(({ pattern, en, zh, zhTW, preview }) => (
          <li key={pattern}>
            <button
              class="flex w-full items-center gap-3 p-3 text-left hover:bg-base-300 focus-visible:bg-base-300"
              type="button"
              aria-pressed={pattern === dateFormat}
              onClick={() => onChange(pattern)}
            >
              <span class="flex-1">
                {pattern}
                <span class="block text-xs text-base-content/65">{language === 'en' ? en : language === 'zh-TW' ? zhTW : zh}</span>
              </span>
              <span class="text-sm tabular-nums">{preview}</span>
              <span class="w-4">{pattern === dateFormat && <Check size={16} aria-hidden="true" />}</span>
            </button>
          </li>
        ))}
      </ul>
      {!options.length && <p role="status">{t.noDates}</p>}
    </>
  );
}
