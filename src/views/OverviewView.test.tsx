// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { OverviewView } from './OverviewView';
import { messages } from '../i18n';
import type { Asset } from '../models/asset';

vi.mock('../language', () => ({ useLanguage: () => ({ t: messages.en }) }));

let container: HTMLDivElement;

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
});

it('shows separate currency summaries while keeping the USD total unavailable', () => {
  const asset: Asset = {
    id: 'usd',
    type: 'cash',
    value: 12345n,
    currency: 'USD',
    currencyScale: 2,
    quantity: 1n,
    quantityScale: 0,
    unitType: 'unit',
    symbol: '',
    note: '',
  };

  act(() =>
    render(<OverviewView assets={[asset, { ...asset, id: 'yen', currency: 'JPY', currencyScale: 0, value: 100n }]} onAddAsset={() => {}} />, container)
  );

  expect(container.textContent).toContain(messages.en.totalUnavailable);
  expect(container.querySelectorAll('tbody tr')).toHaveLength(2);
  expect(container.querySelector('tbody tr')!.textContent).toContain('JPY');
  expect(container.querySelector('tbody tr')!.textContent).toContain('100');
  expect(container.querySelector('tbody tr:last-child')!.textContent).toContain('123.45');
});

it('omits currency summaries for an empty portfolio', () => {
  act(() => render(<OverviewView assets={[]} onAddAsset={() => {}} />, container));

  expect(container.querySelector('table')).toBeNull();
  expect(container.textContent).toContain('0.00');
});
