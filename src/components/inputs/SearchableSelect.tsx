import type { ComponentChildren } from 'preact';
import { useEffect, useId, useState } from 'preact/hooks';
interface SelectOption<Value extends string> {
  value: Value;
  label: string;
  description?: string;
  searchText?: string;
  leadingContent?: ComponentChildren;
}

interface SearchableSelectProps<Value extends string> {
  label: string;
  value: Value;
  options: readonly SelectOption<Value>[];
  onChange: (value: Value) => void;
  emptyMessage: string;
  displayValue?: string;
}

export function SearchableSelect<Value extends string>({
  label,
  value,
  options: allOptions,
  onChange,
  emptyMessage,
  displayValue = value,
}: SearchableSelectProps<Value>) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const options = allOptions.filter((option) =>
    `${option.value} ${option.label} ${option.description ?? ''} ${option.searchText ?? ''}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  useEffect(() => {
    if (open) document.getElementById(`${id}-option-${active}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [open, active, query, id]);

  function select(code: Value) {
    onChange(code);
    setOpen(false);
    setQuery('');
  }

  return (
    <div class="relative">
      <label class="fieldset" for={id}>
        <span class="fieldset-label text-base-content">{label}</span>
        <input
          id={id}
          class="input w-full"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={`${id}-options`}
          aria-activedescendant={open && options[active] ? `${id}-option-${active}` : undefined}
          value={open ? query : displayValue}
          placeholder={displayValue}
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
            // Let the input method handle candidate confirmation and navigation.
            if (event.isComposing || event.keyCode === 229) return;
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              setOpen(true);
              setActive(open ? Math.max(0, Math.min(options.length - 1, active + (event.key === 'ArrowDown' ? 1 : -1))) : 0);
            } else if (event.key === 'Enter' && open) {
              event.preventDefault();
              if (options[active]) select(options[active].value);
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
          aria-label={label}
          class="absolute z-20 max-h-48 w-full overflow-y-auto rounded-box border border-base-300 bg-base-100 shadow-lg"
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={option.value === value}
              class={`flex cursor-pointer items-center gap-2 px-3 py-2 ${index === active ? 'bg-base-300' : 'hover:bg-base-200'}`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(option.value)}
            >
              {option.leadingContent != null && (
                <span class="flex h-5 w-5 shrink-0 items-center justify-center" aria-hidden="true">
                  {option.leadingContent}
                </span>
              )}
              <span class="min-w-0 flex-1">
                <span class="font-medium">{option.label}</span> {option.description && <span class="text-base-content/65">{option.description}</span>}
              </span>
            </li>
          ))}
          {options.length === 0 && (
            <li class="px-3 py-2 text-base-content/65" role="status">
              {emptyMessage}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
