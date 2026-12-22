// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SearchableSelect, shouldDropUp } from './SearchableSelect';

let container: HTMLDivElement;
const onChange = vi.fn();

beforeEach(() => {
  onChange.mockReset();

  container = document.createElement('div');
  document.body.append(container);

  act(() =>
    render(
      <SearchableSelect
        label="Currency"
        value="USD"
        onChange={onChange}
        emptyMessage="No matches"
        options={[
          { value: 'USD', label: 'US dollar' },
          { value: 'JPY', label: 'Japanese yen' },
        ]}
      />,
      container
    )
  );
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
  vi.restoreAllMocks();
});

function input() {
  return container.querySelector('input')!;
}

function search(query: string) {
  act(() => {
    input().value = query;
    input().dispatchEvent(new Event('input', { bubbles: true }));
  });
}

function key(key: string, isComposing = false) {
  act(() => {
    input().dispatchEvent(new KeyboardEvent('keydown', { key, isComposing, bubbles: true, cancelable: true }));
  });
}

it('does not select or dismiss while the input method is composing', () => {
  search('JPY');
  key('Enter', true);

  expect(onChange).not.toHaveBeenCalled();
  expect(input().getAttribute('aria-expanded')).toBe('true');

  key('Escape', true);

  expect(input().getAttribute('aria-expanded')).toBe('true');

  key('Enter');

  expect(onChange).toHaveBeenCalledWith('JPY');
});

it('supports arrow selection without changing the value until Enter', () => {
  search('');
  key('ArrowDown');

  expect(onChange).not.toHaveBeenCalled();

  const active = document.getElementById(input().getAttribute('aria-activedescendant')!);

  expect(active?.textContent).toContain('Japanese yen');

  key('Enter');

  expect(onChange).toHaveBeenCalledWith('JPY');
  expect(input().getAttribute('aria-expanded')).toBe('false');
});

function rect(top: number, bottom: number): DOMRect {
  return { top, bottom } as DOMRect;
}

describe('shouldDropUp', () => {
  const bounds = { top: 40, bottom: 335 };

  it('opens upward when the field is near the bottom and there is more room above', () => {
    expect(shouldDropUp(rect(291, 331), bounds)).toBe(true);
  });

  it('opens downward when there is enough room below', () => {
    expect(shouldDropUp(rect(60, 100), bounds)).toBe(false);
  });

  it('opens downward when there is little room below but no more room above', () => {
    expect(shouldDropUp(rect(45, 85), { top: 40, bottom: 100 })).toBe(false);
  });

  it('subtracts the gap from the available space below the anchor', () => {
    // Below space is 192px without the gap (no drop up) but 188px with it (drop up).
    expect(shouldDropUp(rect(240, 348), { top: 40, bottom: 540 }, 4)).toBe(true);
    expect(shouldDropUp(rect(240, 348), { top: 40, bottom: 540 }, 0)).toBe(false);
  });
});

it('measures the wrapper as the menu anchor, not the input', () => {
  const wrapper = container.querySelector<HTMLElement>('.relative')!;
  const combobox = input();
  // The wrapper includes the label above the input, so its top is higher.
  const wrapperRect = rect(160, 200);
  const inputRect = rect(190, 200);
  vi.spyOn(wrapper, 'getBoundingClientRect').mockReturnValue(wrapperRect);
  vi.spyOn(combobox, 'getBoundingClientRect').mockReturnValue(inputRect);
  // Make the container the scrollable ancestor so visibleBounds reports bounds {top: 40, bottom: 335}.
  vi.spyOn(window, 'getComputedStyle').mockImplementation(((node: Element) => {
    if (node === container) {
      return { overflowY: 'auto' };
    }
    return { overflowY: 'visible' };
  }) as typeof window.getComputedStyle);
  vi.spyOn(container, 'getBoundingClientRect').mockReturnValue(rect(40, 335));

  act(() => {
    combobox.dispatchEvent(new FocusEvent('focus'));
  });

  const listbox = container.querySelector('[role="listbox"]')!;
  // Wrapper-based space: below = 335-200-4 = 131, above = 160-40-4 = 116 → opens downward.
  // If the input were measured instead: below = 335-200-4 = 131, above = 190-40-4 = 146 → would open upward.
  expect(listbox.className).toContain('top-full');
  expect(listbox.className).not.toContain('bottom-full');
});

it('preserves selection on Escape or blur and never selects an empty result', () => {
  search('JPY');
  key('Escape');

  expect(input().value).toBe('USD');

  search('not found');
  key('Enter');

  expect(container.querySelector('[role="status"]')!.textContent).toBe('No matches');
  expect(input().hasAttribute('aria-activedescendant')).toBe(false);

  act(() => {
    input().dispatchEvent(new FocusEvent('blur'));
  });

  expect(input().value).toBe('USD');
  expect(onChange).not.toHaveBeenCalled();
});
