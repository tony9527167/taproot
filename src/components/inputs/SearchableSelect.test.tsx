// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SearchableSelect } from './SearchableSelect';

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
