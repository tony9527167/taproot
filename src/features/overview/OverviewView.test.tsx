// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { OverviewView } from './OverviewView';
import { messages } from '../../i18n/i18n';
import type { Asset } from '../../models/asset';
import { fiatRates } from '../../finance/exchange-rates';

vi.mock('../../i18n/language', () => ({ useLanguage: () => ({ t: messages.en }) }));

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

  expect(container.querySelector('.net-worth-value')!.textContent).toContain((8000 / Number(fiatRates.EUR)).toFixed(2));
  expect(container.textContent).not.toContain(messages.en.customRatesApplied);
});

it('opens the primary currency picker from the total and applies the selection', async () => {
  const onPrimaryCurrencyChange = vi.fn();

  await act(async () => {
    render(<OverviewView assets={[]} primaryCurrency="USD" onPrimaryCurrencyChange={onPrimaryCurrencyChange} onAddAsset={() => {}} />, container);
  });

  const trigger = container.querySelector<HTMLButtonElement>('.net-worth-value button')!;
  expect(trigger.textContent).toBe('USD');
  expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');

  act(() => {
    trigger.focus();
    trigger.click();
  });

  expect(container.querySelector('dialog')!.open).toBe(true);
  expect(container.querySelector('dialog')!.textContent).toContain(messages.en.primaryCurrencyHint);

  const searchInput = container.querySelector<HTMLInputElement>('dialog input[type="search"]')!;
  act(() => {
    searchInput.value = 'JPY';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
  });

  const option = container.querySelector<HTMLButtonElement>('dialog button[aria-pressed="false"]')!;
  expect(option.querySelector('img')?.getAttribute('src')).toBe('/flags/jp.svg');
  expect(onPrimaryCurrencyChange).not.toHaveBeenCalled();

  act(() => option.click());

  expect(onPrimaryCurrencyChange).toHaveBeenCalledWith('JPY');
  expect(container.querySelector('dialog')).toBeNull();
  expect(document.activeElement).toBe(trigger);
});

it('allows changing the primary currency when a missing rate makes the total unavailable', async () => {
  const assets: Asset[] = [
    { id: 'cash', type: 'cash', value: 12345n, currency: 'USD', currencyScale: 2, quantity: 1n, quantityScale: 0, unitType: 'unit', symbol: '', note: '' },
  ];
  const onPrimaryCurrencyChange = vi.fn();

  await act(async () => {
    render(
      <OverviewView assets={assets} rates={{}} primaryCurrency="EUR" onPrimaryCurrencyChange={onPrimaryCurrencyChange} onAddAsset={() => {}} />,
      container
    );
  });

  expect(container.querySelector('.net-worth-value')!.textContent).toContain(messages.en.totalUnavailable);

  const trigger = container.querySelector<HTMLButtonElement>('.net-worth-value button')!;
  expect(trigger.textContent).toBe('EUR');

  act(() => trigger.click());

  const searchInput = container.querySelector<HTMLInputElement>('dialog input[type="search"]')!;
  act(() => {
    searchInput.value = 'USD';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
  });

  act(() => container.querySelector<HTMLButtonElement>('dialog button[aria-pressed="false"]')!.click());

  expect(onPrimaryCurrencyChange).toHaveBeenCalledExactlyOnceWith('USD');
  expect(container.querySelector('dialog')).toBeNull();

  act(() => {
    render(
      <OverviewView assets={assets} rates={{}} primaryCurrency="USD" onPrimaryCurrencyChange={onPrimaryCurrencyChange} onAddAsset={() => {}} />,
      container
    );
  });

  expect(container.querySelector('.net-worth-value')!.textContent).toBe('123.45 USD');
});

it('closes the primary currency picker without changing the currency', async () => {
  const onPrimaryCurrencyChange = vi.fn();

  await act(async () => {
    render(<OverviewView assets={[]} primaryCurrency="USD" onPrimaryCurrencyChange={onPrimaryCurrencyChange} onAddAsset={() => {}} />, container);
  });

  const trigger = container.querySelector<HTMLButtonElement>('.net-worth-value button')!;
  act(() => trigger.click());
  expect(container.querySelector('dialog')!.open).toBe(true);

  act(() => {
    container.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
  });

  expect(container.querySelector('dialog')).toBeNull();
  expect(onPrimaryCurrencyChange).not.toHaveBeenCalled();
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

  expect(onCapture).toHaveBeenCalledWith({ at: expect.any(Number), currency: 'USD', total: '0.00', rate: '100', trigger: 'manual' });
  expect(history.textContent).toContain(messages.en.captured);
  expect(history.textContent).toContain(messages.en.snapshotConvertedHint);
});

it('converts mixed-currency history to the primary currency with a caveat', () => {
  const now = Date.now();
  const snapshots = [
    { at: now - 1000, currency: 'TWD' as const, total: '3200.00' },
    { at: now, currency: 'USD' as const, total: '10.00' },
  ];

  act(() =>
    render(
      <OverviewView assets={[]} onAddAsset={() => {}} snapshots={snapshots} rates={{ TWD: '320', USD: '100' }} primaryCurrency="USD" onCapture={vi.fn()} />,
      container
    )
  );

  const history = container.querySelector('[aria-labelledby="history-title"]')!;
  expect(history.textContent).toContain('1,000 USD');
  expect(history.textContent).toContain('10.00 USD');
  expect(history.textContent).toContain(messages.en.snapshotConvertedHint);
});

it('limits amounts in the view-snapshots table to LIST_RATE_MAX_FRACTION_DIGITS', () => {
  const now = Date.now();
  const snapshots = [
    { at: now - 1000, currency: 'USD' as const, total: '1394153.438538708' },
    { at: now, currency: 'USD' as const, total: '1405360.894703141' },
  ];

  act(() => render(<OverviewView assets={[]} onAddAsset={() => {}} snapshots={snapshots} onCapture={vi.fn()} />, container));

  const latestRow = container.querySelector('[aria-labelledby="history-title"] tbody tr')!;
  expect(latestRow.textContent).toContain('1,405,360.89 USD');
  expect(latestRow.textContent).not.toContain('1,405,360.894703141');
  expect(latestRow.textContent).toContain('+11,207.46 USD (+0.80%)');
  expect(latestRow.textContent).not.toContain('+11,207.456164433');
});
