import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';

import { UnavailableCurrencyHint } from './UnavailableCurrencyHint';

// Approximates the dropdown's max height (max-h-48 = 12rem) for placement decisions.
const dropdownMaxHeight = 192;

// Gap between the menu and its anchor: Tailwind mt-1/mb-1 = 0.25rem at a 16px root.
const dropdownGap = 4;

// Pure placement decision, exported for testing. The anchor is the wrapper element,
// because top-full/bottom-full position the menu relative to the positioned wrapper,
// not the input. The gap is subtracted from both sides so it matches the rendered menu.
export function shouldDropUp(anchorRect: DOMRect, bounds: { top: number; bottom: number }, gap = dropdownGap): boolean {
  const spaceBelow = bounds.bottom - anchorRect.bottom - gap;
  const spaceAbove = anchorRect.top - bounds.top - gap;
  return spaceBelow < dropdownMaxHeight && spaceAbove > spaceBelow;
}

// Returns the visible vertical bounds of the nearest scrollable ancestor, or the viewport.
function visibleBounds(element: HTMLElement): { top: number; bottom: number } {
  let top = 0;
  let bottom = window.innerHeight;
  for (let node = element.parentElement; node; node = node.parentElement) {
    const overflowY = window.getComputedStyle(node).overflowY;
    if (overflowY === 'auto' || overflowY === 'scroll') {
      const rect = node.getBoundingClientRect();
      top = Math.max(top, rect.top);
      bottom = Math.min(bottom, rect.bottom);
      break;
    }
  }
  return { top, bottom };
}

export interface SelectOption<Value extends string> {
  value: Value;
  label: string;
  description?: string;
  searchText?: string;
  leadingContent?: ComponentChildren;
  disabledReason?: string;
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
  const [dropUp, setDropUp] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const options = allOptions.filter((option) =>
    `${option.value} ${option.label} ${option.description ?? ''} ${option.searchText ?? ''}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  useEffect(() => {
    if (open) {
      document.getElementById(`${id}-option-${active}`)?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [open, active, query, id]);

  function select(code: Value) {
    if (allOptions.find((option) => option.value === code)?.disabledReason) {
      return;
    }
    onChange(code);
    setOpen(false);
    setQuery('');
  }

  function updatePlacement() {
    const anchor = wrapper.current;
    if (!anchor) {
      return;
    }
    setDropUp(shouldDropUp(anchor.getBoundingClientRect(), visibleBounds(anchor)));
  }

  function openDropdown() {
    updatePlacement();
    setQuery('');
    setActive(0);
    setOpen(true);
  }

  return (
    <div class="relative" ref={wrapper}>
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
          onFocus={openDropdown}
          onClick={() => {
            if (!open) {
              openDropdown();
            }
          }}
          onInput={(event) => {
            setQuery(event.currentTarget.value);
            setActive(0);
            updatePlacement();
            if (!open) {
              setOpen(true);
            }
          }}
          onBlur={() => {
            setOpen(false);
            setQuery('');
          }}
          onKeyDown={(event) => {
            // Let the input method handle candidate confirmation and navigation.
            if (event.isComposing || event.keyCode === 229) {
              return;
            }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              setOpen(true);
              setActive(open ? Math.max(0, Math.min(options.length - 1, active + (event.key === 'ArrowDown' ? 1 : -1))) : 0);
            } else if (event.key === 'Enter' && open) {
              event.preventDefault();
              if (options[active]) {
                select(options[active].value);
              }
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
          class={`absolute z-20 max-h-48 w-full overflow-y-auto rounded-box border border-base-300 bg-base-100 shadow-lg ${dropUp ? 'bottom-full mb-1' : 'top-full mt-1'}`}
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={option.value === value}
              aria-disabled={!!option.disabledReason}
              title={option.disabledReason}
              class={`flex items-center gap-2 px-3 py-2 ${option.disabledReason ? 'cursor-not-allowed text-base-content/65' : 'cursor-pointer'} ${index === active ? 'bg-base-300' : 'hover:bg-base-200'}`}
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
              {option.disabledReason && <UnavailableCurrencyHint reason={option.disabledReason} />}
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
