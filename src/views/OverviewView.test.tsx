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
  expect(container.querySelectorAll('tbody tr')).toHaveLength(2);
  expect(container.querySelector('tbody tr')!.textContent).toContain('JPY');
  expect(container.querySelector('tbody tr')!.textContent).toContain('100');
  expect(container.querySelector('tbody tr:last-child')!.textContent).toContain('123.45');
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
  expect(container.querySelector('tbody tr')!.textContent).toContain('USD');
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
