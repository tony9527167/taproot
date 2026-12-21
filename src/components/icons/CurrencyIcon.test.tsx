// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it } from 'vitest';

import { CurrencyIcon } from './CurrencyIcon';

const container = document.createElement('div');

const iconSource = (code: string): string | null => {
  act(() => render(<CurrencyIcon code={code} />, container));
  return container.querySelector('img')?.getAttribute('src') ?? null;
};

afterEach(() => {
  act(() => render(null, container));
});

it('renders a region flag for fiat currencies', () => {
  expect(iconSource('USD')).toBe('/flags/us.svg');
  expect(iconSource('_:MYR')).toBe('/flags/my.svg');
});

it('renders a token icon for cryptocurrencies and unknown codes', () => {
  expect(iconSource('BTC')).toBe('/crypto-icons/btc.svg');
  expect(iconSource('_:FOO')).toBe('/crypto-icons/foo.svg');
});
