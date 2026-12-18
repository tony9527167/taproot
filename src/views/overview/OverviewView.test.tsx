// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { OverviewView } from './OverviewView';
import { messages } from '../../i18n';
import type { Asset } from '../../models/asset';

vi.mock('../../language', () => ({ useLanguage: () => ({ t: messages.en }) }));

let container: HTMLDivElement;

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
});

it('shows a converted USD total without the rate date', () => {
  const asset: Asset = {
    id: 'usd',
    type: 'cash',
    value: 123456789n,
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
  expect(container.querySelector('.net-worth-value')!.textContent).toContain('1,234,568.51');
  expect(container.querySelector('time')).toBeNull();
  expect(container.textContent).not.toContain(messages.en.exchangeRateSnapshot);
  expect(container.querySelector('[aria-labelledby="summary-title"]')!.textContent).toContain('1,234,568.51 USD');
  expect(container.querySelector('table')).toBeNull();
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
});

it('omits currency summaries for an empty portfolio', () => {
  act(() => render(<OverviewView assets={[]} onAddAsset={() => {}} />, container));

  expect(container.querySelector('table')).toBeNull();
  expect(container.textContent).toContain('0.00');
  expect(container.querySelector('[aria-labelledby="summary-title"]')!.textContent).toContain(messages.en.noAssets);
});

it('summarizes asset types in descending value with converted totals and percentages', () => {
  const asset: Asset = {
    id: 'cash',
    type: 'cash',
    value: 2000n,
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
        assets={[asset, { ...asset, id: 'euro', value: 800n, currency: 'EUR' }, { ...asset, id: 'custom', type: '_:FUND', value: 7000n }]}
        rates={{ EUR: '80' }}
        customAssetTypes={[
          {
            id: '_:FUND',
            displayName: 'Family fund',
            displayDescription: '',
            displayGroupRawValue: 'other',
            defaultUnitType: 'unit',
          },
        ]}
        onAddAsset={() => {}}
        onCapture={vi.fn()}
      />,
      container
    )
  );

  const rows = container.querySelectorAll('[aria-labelledby="summary-title"] dl > div');
  expect(rows).toHaveLength(2);
  expect(rows[0].textContent).toContain('Family fund');
  expect(rows[0].textContent).toContain('70%');
  expect(rows[0].textContent).toContain('70.00 USD');
  expect(rows[1].textContent).toContain('30%');
  expect(rows[1].textContent).toContain('30.00 USD');
  const headings = [...container.querySelectorAll('h3')];
  expect(headings.map((heading) => heading.textContent)).toEqual(['Total net worth', 'Summary', 'Snapshot history']);
  expect(new Set(headings.map((heading) => heading.className)).size).toBe(1);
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

it('filters history by date and currency and captures the displayed balance', async () => {
  const onCapture = vi.fn().mockResolvedValue(true);
  const now = Date.now();
  const snapshots = [
    { at: now, currency: 'USD' as const, total: '4.00' },
    { at: 1, currency: 'USD' as const, total: '3.00' },
    { at: now, currency: 'EUR' as const, total: '5.00' },
  ];
  act(() => render(<OverviewView assets={[]} onAddAsset={() => {}} snapshots={snapshots} onCapture={onCapture} />, container));

  const history = container.querySelector('[aria-labelledby="history-title"]')!;
  expect(history.textContent).toContain('4.00');
  expect(history.textContent).not.toContain('3.00');
  const button = (label: string) => Array.from(history.querySelectorAll('button')).find((item) => item.textContent === label)!;

  act(() => button(messages.en.allHistory).click());

  expect(history.textContent).toContain('3.00');
  expect(history.textContent).not.toContain('5.00');

  act(() => button(messages.en.capture).click());

  expect(onCapture).not.toHaveBeenCalled();
  const form = container.querySelector('dialog form')!;
  await act(async () => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  expect(container.textContent).toContain(messages.en.snapshotReplaceHint);
  await act(async () => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });

  expect(onCapture).toHaveBeenCalledWith({ at: expect.any(Number), currency: 'USD', total: '0.00', trigger: 'manual' });
  expect(history.textContent).toContain(messages.en.captured);
});
