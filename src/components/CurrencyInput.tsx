import { useEffect, useId, useState } from 'preact/hooks';
import { useLanguage } from '../language';
import type { AssetCurrency } from '../models/assetCurrency';
import { builtinCurrencies } from '../models/currency';

export function CurrencyInput({ value, onChange }: { value: AssetCurrency; onChange: (currency: AssetCurrency) => void }) {
  const { t, language } = useLanguage();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const names = new Intl.DisplayNames([language ?? 'en'], { type: 'currency' });
  const codes: readonly AssetCurrency[] = builtinCurrencies.includes(value as (typeof builtinCurrencies)[number])
    ? builtinCurrencies
    : [value, ...builtinCurrencies];
  const options = codes.filter((code) =>
    `${code} ${code.startsWith('custom:') ? '' : (names.of(code) ?? '')}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  useEffect(() => {
    if (open) document.getElementById(`${id}-option-${active}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [open, active, query, id]);

  function select(code: AssetCurrency) {
    onChange(code);
    setOpen(false);
    setQuery('');
  }

  return (
    <div class="relative">
      <label class="fieldset" for={id}>
        <span class="fieldset-label text-base-content">{t.currency}</span>
        <input
          id={id}
          class="input w-full"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={`${id}-options`}
          aria-activedescendant={open && options[active] ? `${id}-option-${active}` : undefined}
          value={open ? query : value}
          placeholder={value}
          onFocus={() => {
            setQuery('');
            setActive(0);
            setOpen(true);
          }}
          onClick={() => {
            if (!open) {
              setQuery('');
              setActive(0);
              setOpen(true);
            }
          }}
          onInput={(event) => {
            setQuery(event.currentTarget.value);
            setActive(0);
            setOpen(true);
          }}
          onBlur={() => {
            setOpen(false);
            setQuery('');
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              setOpen(true);
              setActive(open ? Math.max(0, Math.min(options.length - 1, active + (event.key === 'ArrowDown' ? 1 : -1))) : 0);
            } else if (event.key === 'Enter' && open) {
              event.preventDefault();
              if (options[active]) select(options[active]);
            } else if (event.key === 'Escape' && open) {
              event.preventDefault();
              event.stopPropagation();
              setOpen(false);
              setQuery('');
            }
          }}
        />
      </label>
      {open && (
        <ul
          id={`${id}-options`}
          role="listbox"
          aria-label={t.currency}
          class="absolute z-20 max-h-48 w-full overflow-y-auto rounded-box border border-base-300 bg-base-100 shadow-lg"
        >
          {options.map((code, index) => (
            <li
              key={code}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={code === value}
              class={`cursor-pointer px-3 py-2 ${index === active ? 'bg-base-300' : 'hover:bg-base-200'}`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(code)}
            >
              <span class="font-medium">{code}</span> <span class="text-base-content/65">{code.startsWith('custom:') ? '' : names.of(code)}</span>
            </li>
          ))}
          {options.length === 0 && (
            <li class="px-3 py-2 text-base-content/65" role="status">
              {t.noCurrenciesFound}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
