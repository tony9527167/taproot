// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ExchangeRateSettings } from './ExchangeRateSettings';
import { messages } from '../../../i18n/i18n';
import { fiatCurrencyCatalog } from '../../../models/fiatCurrencyCatalog';
import { cryptoRates, exchangeRateUpdatedAtUtc, fiatRates } from '../../../finance/exchange-rates';

vi.mock('../../../i18n/language', () => ({ useLanguage: () => ({ t: messages.en, language: 'en' }) }));

let container: HTMLDivElement;
const save = vi.fn();

beforeEach(() => {
  save.mockReset();
  container = document.createElement('div');
  document.body.append(container);

  act(() => render(<ExchangeRateSettings rates={{ EUR: '85.12345678901234567890' }} onSave={save} onBack={() => {}} />, container));
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
});

function edit() {
  act(() => container.querySelector<HTMLButtonElement>('[data-rate-code="EUR"]')!.click());
  click(messages.en.edit);
}

function click(label: string) {
  act(() => {
    Array.from((container.querySelector('dialog') ?? container).querySelectorAll('button'))
      .find((button) => button.textContent === label)!
      .click();
  });
}

function input(selector: string, value: string) {
  act(() => {
    const element = container.querySelector<HTMLInputElement>(selector)!;
    element.value = value;
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

async function submit() {
  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
}

it('shows when the bundled rates were last updated in UTC', () => {
  expect(container.textContent).toContain(messages.en.bundledRatesSummary.replace('{updatedAt}', exchangeRateUpdatedAtUtc));
});

it('searches native names without saving and provides empty results', async () => {
  input('input[type="search"]', '人民币');

  expect(container.querySelector('[data-rate-code="CNY"]')).not.toBeNull();
  expect(container.querySelector('[data-rate-code="EUR"]')).toBeNull();
  expect(save).not.toHaveBeenCalled();

  input('input[type="search"]', 'no-such-currency');

  expect(container.querySelector('[role="status"]')!.textContent).toBe(messages.en.noExchangeRatesFound);
});

it('shows at most two decimal places in the list while keeping full precision in details', () => {
  const row = container.querySelector<HTMLButtonElement>('[data-rate-code="EUR"]')!;

  expect(row.textContent).toContain('85.12');
  expect(row.textContent).not.toContain('85.123');

  act(() => row.click());

  expect(container.querySelector('dl')!.textContent).toContain('85.12345678901234567890');
});

it('rounds list rates to two decimal places with locale grouping', () => {
  act(() => render(<ExchangeRateSettings rates={{ EUR: '1234.567' }} onSave={save} onBack={() => {}} />, container));

  expect(container.querySelector('[data-rate-code="EUR"]')!.textContent).toContain('1,234.57');
});

it('preserves full precision and saves only after submission', async () => {
  edit();

  expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe('85.12345678901234567890');

  input('input[inputmode="decimal"]', '90.12345678901234567890');
  await submit();

  expect(save).toHaveBeenCalledWith({ EUR: '90.12345678901234567890' });
  expect(container.querySelector('form')).toBeNull();
});

it('keeps a failed save draft for retry', async () => {
  save.mockImplementationOnce(() => {
    throw new Error('Storage full');
  });
  edit();
  input('input[inputmode="decimal"]', '90.123');
  await submit();

  expect(container.querySelector('[role="alert"]')!.textContent).toBe(messages.en.exchangeRateSaveFailed);
  expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe('90.123');

  await submit();

  expect(save).toHaveBeenLastCalledWith({ EUR: '90.123' });
  expect(container.querySelector('form')).toBeNull();
});

it('validates rates and confirms deletion before restoring bundled values', async () => {
  edit();
  input('input[inputmode="decimal"]', '0');
  await submit();

  expect(save).not.toHaveBeenCalled();
  expect(container.querySelector('[role="alert"]')!.textContent).toBe(messages.en.invalidExchangeRate);

  act(() =>
    Array.from(container.querySelectorAll('button'))
      .find((button) => button.textContent === messages.en.delete)!
      .click()
  );

  expect(save).not.toHaveBeenCalled();

  click(messages.en.delete);

  expect(save).toHaveBeenCalledWith({});
});

it('cancels edits without saving and keeps USD fixed', async () => {
  expect(container.querySelector<HTMLButtonElement>('[data-rate-code="USD"]')!.disabled).toBe(false);

  edit();
  input('input[inputmode="decimal"]', '90');
  act(() =>
    Array.from(container.querySelectorAll('button'))
      .find((button) => button.textContent === messages.en.cancel)!
      .click()
  );

  expect(save).not.toHaveBeenCalled();
  expect(container.querySelector('form')).toBeNull();
});

it('groups custom rates separately and opens built-in rates in a read-only modal', async () => {
  expect(container.querySelector('[aria-labelledby="custom-rates-title"] [data-rate-code="EUR"]')).not.toBeNull();
  expect(container.querySelector('[aria-labelledby="fiat-rates-title"] [data-rate-code="EUR"]')).toBeNull();

  act(() => container.querySelector<HTMLButtonElement>('[data-rate-code="USD"]')!.click());

  expect(container.querySelector<HTMLDialogElement>('dialog')!.open).toBe(true);
  expect(container.querySelector('dialog dl dd')!.textContent).toBe(fiatCurrencyCatalog.USD.displayName.en);
  expect(container.querySelector('dialog')!.textContent).toContain('USD 100 = USD 100');
  expect(container.querySelector('dialog h3')!.textContent).toBe(messages.en.exchangeRate);
  expect(container.querySelector('h2')!.textContent).toBe(messages.en.exchangeRates);
  expect(container.querySelector('dialog')!.textContent).toContain(messages.en.builtInMetadataReadOnly);
  expect(container.querySelector('form')).toBeNull();
  expect(save).not.toHaveBeenCalled();
});

it('adds a rate using a searchable currency picker and a live conversion preview', async () => {
  click(messages.en.add);
  input('input[inputmode="decimal"]', '86.0123456789');

  expect(container.textContent).toContain('USD 100 = EUR 86.0123456789');
  expect(container.querySelector('[role="combobox"]')).not.toBeNull();

  await submit();

  expect(save).toHaveBeenCalledWith({ EUR: '86.0123456789' });
});

it('moves an edited rate to another currency without leaving its old override', async () => {
  edit();
  const picker = container.querySelector<HTMLInputElement>('[role="combobox"]')!;
  act(() => {
    picker.dispatchEvent(new FocusEvent('focus'));
  });
  input('[role="combobox"]', 'JPY');
  act(() => container.querySelector<HTMLElement>('[role="option"]')!.click());
  await submit();

  expect(save).toHaveBeenCalledWith({ JPY: '85.12345678901234567890' });
});

it('preserves search and restores row focus when returning from details', async () => {
  input('input[type="search"]', 'EUR');
  act(() => container.querySelector<HTMLButtonElement>('[data-rate-code="EUR"]')!.click());

  expect(container.querySelector('h2')!.textContent).toBe(messages.en.details);

  act(() => container.querySelector<HTMLButtonElement>(`[aria-label="${messages.en.back}"]`)!.click());

  expect(container.querySelector<HTMLInputElement>('input[type="search"]')!.value).toBe('EUR');
  expect(document.activeElement).toBe(container.querySelector('[data-rate-code="EUR"]'));
});

it('preserves the editor draft when a deletion is canceled', async () => {
  edit();
  input('input[inputmode="decimal"]', '92.123');
  click(messages.en.delete);
  click(messages.en.cancel);

  expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe('92.123');
  expect(save).not.toHaveBeenCalled();
});

it('dismisses a failed delete confirmation and retains an editor for retry', async () => {
  save.mockImplementationOnce(() => {
    throw new Error('Storage full');
  });
  act(() => container.querySelector<HTMLButtonElement>('[data-rate-code="EUR"]')!.click());
  click(messages.en.delete);
  click(messages.en.delete);

  expect(container.querySelector('[role="alert"]')!.textContent).toBe(messages.en.exchangeRateSaveFailed);
  expect(container.querySelector('dialog')).not.toBeNull();

  click(messages.en.delete);
  await act(async () => {
    click(messages.en.delete);
  });

  expect(save).toHaveBeenLastCalledWith({});
  expect(container.querySelector('dialog')).toBeNull();
});

it('opens Add rate as a modal over the list and restores focus on close', async () => {
  const add = Array.from(container.querySelectorAll('button')).find((button) => button.textContent === messages.en.add)!;
  add.focus();
  click(messages.en.add);

  expect(container.querySelector<HTMLDialogElement>('dialog')!.open).toBe(true);
  expect(container.querySelector('dialog form')).not.toBeNull();
  expect(container.querySelector('h2')!.textContent).toBe(messages.en.exchangeRates);

  act(() => container.querySelector<HTMLButtonElement>(`[aria-label="${messages.en.close}"]`)!.click());

  expect(container.querySelector('dialog')).toBeNull();
  expect(document.activeElement).toBe(add);
  expect(save).not.toHaveBeenCalled();
});

it('keeps the originating detail visible after saving from the Edit rate modal', async () => {
  edit();

  expect(container.querySelector<HTMLDialogElement>('dialog')!.open).toBe(true);
  expect(container.querySelector('h2')!.textContent).toBe(messages.en.details);

  input('input[inputmode="decimal"]', '90');
  await submit();

  expect(container.querySelector('dialog')).toBeNull();
  expect(container.querySelector('h2')!.textContent).toBe(messages.en.details);
  expect(save).toHaveBeenCalledWith({ EUR: '90' });
});

it('dismisses the editor with Escape without saving or leaving the detail', async () => {
  edit();
  input('input[inputmode="decimal"]', '90');
  act(() => {
    container.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
  });

  expect(container.querySelector('dialog')).toBeNull();
  expect(container.querySelector('h2')!.textContent).toBe(messages.en.details);
  expect(save).not.toHaveBeenCalled();
});

it.each(['close', 'escape', 'cancel'])('closes a built-in rate modal via %s and preserves search and row focus', (method) => {
  input('input[type="search"]', 'JPY');
  const row = container.querySelector<HTMLButtonElement>('[data-rate-code="JPY"]')!;
  row.focus();
  act(() => row.click());

  expect(container.querySelector('dialog form')).toBeNull();
  expect(container.querySelector('dialog')!.textContent).toContain(
    `USD 100 = JPY ${new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(Number(fiatRates.JPY))}`
  );

  act(() => {
    if (method === 'escape') {
      container.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
    } else if (method === 'close') {
      container.querySelector<HTMLButtonElement>(`[aria-label="${messages.en.close}"]`)!.click();
    } else {
      Array.from(container.querySelectorAll('dialog button'))
        .find((button) => button.textContent === messages.en.cancel)!
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
  });

  expect(container.querySelector('dialog')).toBeNull();
  expect(container.querySelector<HTMLInputElement>('input[type="search"]')!.value).toBe('JPY');
  expect(document.activeElement).toBe(row);
  expect(save).not.toHaveBeenCalled();
});

it('separates fiat and crypto rates and shows overrides in only the custom section', () => {
  act(() =>
    render(
      <ExchangeRateSettings
        rates={{ BTC: '0.001' }}
        cryptocurrencies={[{ code: '_:TEST', displayName: { en: 'Demo coin' }, decimals: 8, rate: '50' }]}
        fallbackRates={{ '_:TEST': '50' }}
        onSave={save}
        onBack={() => {}}
      />,
      container
    )
  );

  expect(container.querySelector('[aria-labelledby="fiat-rates-title"] [data-rate-code="USD"]')).not.toBeNull();
  expect(container.querySelector('[aria-labelledby="fiat-rates-title"] [data-rate-code="ETH"]')).toBeNull();
  expect(container.querySelector('[aria-labelledby="crypto-rates-title"] [data-rate-code="ETH"]')).not.toBeNull();
  expect(container.querySelector('[aria-labelledby="crypto-rates-title"] [data-rate-code="_:TEST"]')?.textContent).toContain('200');
  expect(container.querySelectorAll('[data-rate-code="BTC"]')).toHaveLength(1);
  expect(container.querySelector('[aria-labelledby="custom-rates-title"] [data-rate-code="BTC"]')).not.toBeNull();
});

it('quotes USD per 100 cryptocurrency units in the built-in rate dialog', () => {
  const row = container.querySelector<HTMLButtonElement>('[data-rate-code="DOGE"]')!;

  act(() => row.click());

  const conversion = container.querySelector('dialog dl div:last-child dd')!.textContent!;

  expect(conversion).toBe(`DOGE 100 = USD ${(10000 / Number(cryptoRates.DOGE)).toFixed(2)}`);
  expect(container.querySelector('dialog dl div:last-child dt')!.textContent).toBe(messages.en.exchangeRateValue);
});

it('shows regional flags for fiat rates and token icons for crypto rates', () => {
  expect(container.querySelector('[data-rate-code="USD"] img')!.getAttribute('src')).toBe('/flags/us.svg');
  expect(container.querySelector('[data-rate-code="ETH"] img')!.getAttribute('src')).toBe('/crypto-icons/eth.svg');
});

it('places flags in the shared icon slot separately from the currency label', () => {
  const row = container.querySelector<HTMLButtonElement>('[data-rate-code="USD"]')!;
  const icon = row.firstElementChild!;
  const label = icon.nextElementSibling!;

  expect(icon.classList.contains('h-5')).toBe(true);
  expect(icon.classList.contains('w-5')).toBe(true);
  expect(icon.querySelector('img')).not.toBeNull();
  expect(label.querySelector('img')).toBeNull();
  expect(label.textContent).toContain(fiatCurrencyCatalog.USD.displayName.en);
  expect(row.classList.contains('gap-3')).toBe(true);
  expect(row.classList.contains('p-4')).toBe(true);
});

it('limits the fiat conversion to two decimal places in the built-in rate dialog', () => {
  act(() => render(<ExchangeRateSettings rates={{}} onSave={save} onBack={() => {}} />, container));

  act(() => container.querySelector<HTMLButtonElement>('[data-rate-code="EUR"]')!.click());

  expect(container.querySelector('dialog dl div:last-child dd')!.textContent).toBe(`USD 100 = EUR ${Number(fiatRates.EUR).toFixed(2)}`);
  expect(container.querySelector('dialog dl div:last-child dt')!.textContent).toBe(messages.en.exchangeRateValue);
});

it('shows the catalog name when the browser only returns the currency code', () => {
  const originalName = Intl.DisplayNames.prototype.of;
  vi.spyOn(Intl.DisplayNames.prototype, 'of').mockImplementation(function (this: Intl.DisplayNames, code: string) {
    return code === 'CNH' ? code : originalName.call(this, code);
  });

  try {
    act(() => render(<ExchangeRateSettings rates={{}} onSave={save} onBack={() => {}} />, container));

    expect(container.querySelector('[data-rate-code="CNH"]')!.textContent).toContain(fiatCurrencyCatalog.CNH.displayName.en);
  } finally {
    vi.restoreAllMocks();
  }
});

it('labels the rate detail dialog with a singular title', () => {
  act(() => container.querySelector<HTMLButtonElement>('[data-rate-code="USD"]')!.click());

  const dialog = container.querySelector('dialog')!;
  const title = dialog.querySelector('h3')!;

  expect(dialog.getAttribute('aria-labelledby')).toBe(title.id);
  expect(title.id).toBe('rate-dialog-title');
  expect(title.textContent?.trim()).toBe(messages.en.exchangeRate);
});

it('shows custom fiat definitions in the fiat section with searchable names', () => {
  act(() =>
    render(
      <ExchangeRateSettings
        rates={{}}
        fallbackRates={{ '_:FIAT': '250' }}
        fiatCurrencies={[{ code: '_:FIAT', displayName: { en: 'Example Fiat', 'zh-CN': '示例法币' }, minorUnit: 2, rate: '250' }]}
        onSave={save}
        onBack={() => {}}
      />,
      container
    )
  );

  expect(container.querySelector('[aria-labelledby="fiat-rates-title"] [data-rate-code="_:FIAT"]')?.textContent).toContain('250');
  expect(container.querySelector('[aria-labelledby="crypto-rates-title"] [data-rate-code="_:FIAT"]')).toBeNull();

  input('input[type="search"]', 'Example Fiat');

  expect(container.querySelector('[data-rate-code="_:FIAT"]')).not.toBeNull();
  expect(container.querySelector('[data-rate-code="EUR"]')).toBeNull();
});
