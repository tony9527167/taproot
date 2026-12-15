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

it('shows currency summaries and a converted USD total with the rate date', () => {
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

  expect(container.textContent).not.toContain(messages.en.totalUnavailable);
  expect(container.querySelector('.net-worth-value')!.textContent).toContain('124.07');
  expect(container.querySelector('time')!.dateTime).toBe('2026-04-30');
  const currencyRows = container.querySelectorAll('section[aria-labelledby="currency-summary-title"] tbody tr');

  expect(currencyRows).toHaveLength(2);
  expect(currencyRows[0].textContent).toContain('JPY');
  expect(currencyRows[0].textContent).toContain('100');
  expect(currencyRows[1].textContent).toContain('123.45');
});

it('shows the total in the selected primary currency', () => {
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

  act(() => render(<OverviewView assets={[asset]} rates={{ EUR: '80' }} customRateCodes={['EUR']} primaryCurrency="EUR" onAddAsset={() => {}} />, container));

  expect(container.querySelector('.net-worth-value')!.textContent).toContain('98.76');
  expect(container.querySelector('.net-worth-value')!.textContent).toContain('EUR');
  expect(container.textContent).toContain(messages.en.customRatesApplied);
  expect(container.querySelector('section[aria-labelledby="currency-summary-title"] tbody tr')!.textContent).toContain('USD');
});

it('shows a primary-currency asset type breakdown with shares', () => {
  const cash: Asset = {
    id: 'cash',
    type: 'cash',
    value: 300n,
    currency: 'USD',
    currencyScale: 2,
    quantity: 1n,
    quantityScale: 0,
    unitType: 'unit',
    symbol: '',
    note: '',
  };

  act(() =>
    render(
      <OverviewView
        assets={[cash, { ...cash, id: 'stock', type: 'securities', currency: 'JPY', currencyScale: 0, value: 100n }]}
        rates={{ JPY: '10000' }}
        onAddAsset={() => {}}
      />,
      container
    )
  );

  const section = container.querySelector('section[aria-labelledby="type-summary-title"]')!;

  expect(section.textContent).toContain(messages.en.byType);
  expect(section.textContent).toContain(messages.en.share);

  const rows = section.querySelectorAll('tbody tr');

  expect(rows).toHaveLength(2);
  expect(rows[0].textContent).toContain(messages.en.cash);
  expect(rows[0].textContent).toContain('75%');
  expect(rows[0].textContent).toContain('3.00');
  expect(rows[1].textContent).toContain(messages.en.securities);
  expect(rows[1].textContent).toContain('25%');
  expect(rows[1].textContent).toContain('1.00');
});

it('omits currency summaries for an empty portfolio', () => {
  act(() => render(<OverviewView assets={[]} onAddAsset={() => {}} />, container));

  expect(container.querySelector('table')).toBeNull();
  expect(container.textContent).toContain('0.00');
});

it('applies custom rates and restores the bundled total when overrides are removed', () => {
  const assets: Asset[] = [
    { id: 'eur', type: 'cash', value: 8000n, currency: 'EUR', currencyScale: 2, quantity: 1n, quantityScale: 0, unitType: 'unit', symbol: '', note: '' },
  ];

  act(() => render(<OverviewView assets={assets} rates={{ EUR: '80' }} customRateCodes={['EUR']} onAddAsset={() => {}} />, container));

  expect(container.querySelector('.net-worth-value')!.textContent).toContain('100.00');
  expect(container.textContent).toContain(messages.en.customRatesApplied);

  act(() => render(<OverviewView assets={assets} onAddAsset={() => {}} />, container));

  expect(container.querySelector('.net-worth-value')!.textContent).toContain('93.35');
  expect(container.textContent).not.toContain(messages.en.customRatesApplied);
});
