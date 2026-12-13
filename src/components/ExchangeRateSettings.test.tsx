// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ExchangeRateSettings } from './ExchangeRateSettings';
import { messages } from '../i18n';

vi.mock('../language', () => ({ useLanguage: () => ({ t: messages.en, language: 'en' }) }));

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
  click(messages.en.editExchangeRate);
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

function submit() {
  act(() => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
}

it('searches native names without saving and provides empty results', () => {
  input('input[type="search"]', '人民币');

  expect(container.querySelector('[data-rate-code="CNY"]')).not.toBeNull();
  expect(container.querySelector('[data-rate-code="EUR"]')).toBeNull();
  expect(save).not.toHaveBeenCalled();

  input('input[type="search"]', 'no-such-currency');

  expect(container.querySelector('[role="status"]')!.textContent).toBe(messages.en.noExchangeRatesFound);
});

it('preserves full precision and saves only after submission', () => {
  edit();

  expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe('85.12345678901234567890');

  input('input[inputmode="decimal"]', '90.12345678901234567890');
  submit();

  expect(save).toHaveBeenCalledWith({ EUR: '90.12345678901234567890' });
  expect(container.querySelector('form')).toBeNull();
});

it('keeps a failed save draft for retry', () => {
  save.mockImplementationOnce(() => {
    throw new Error('Storage full');
  });
  edit();
  input('input[inputmode="decimal"]', '90.123');
  submit();

  expect(container.querySelector('[role="alert"]')!.textContent).toBe(messages.en.exchangeRateSaveFailed);
  expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe('90.123');

  submit();

  expect(save).toHaveBeenLastCalledWith({ EUR: '90.123' });
  expect(container.querySelector('form')).toBeNull();
});

it('validates rates and confirms deletion before restoring bundled values', () => {
  edit();
  input('input[inputmode="decimal"]', '0');
  submit();

  expect(save).not.toHaveBeenCalled();
  expect(container.querySelector('[role="alert"]')!.textContent).toBe(messages.en.invalidExchangeRate);

  act(() =>
    Array.from(container.querySelectorAll('button'))
      .find((button) => button.textContent === messages.en.deleteExchangeRate)!
      .click()
  );

  expect(save).not.toHaveBeenCalled();

  click(messages.en.deleteExchangeRate);

  expect(save).toHaveBeenCalledWith({});
});

it('cancels edits without saving and keeps USD fixed', () => {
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

it('groups custom rates separately and opens built-in rates in a read-only modal', () => {
  expect(container.querySelector('[aria-labelledby="custom-rates-title"] [data-rate-code="EUR"]')).not.toBeNull();
  expect(container.querySelector('[aria-labelledby="fiat-rates-title"] [data-rate-code="EUR"]')).toBeNull();

  act(() => container.querySelector<HTMLButtonElement>('[data-rate-code="USD"]')!.click());

  expect(container.querySelector<HTMLDialogElement>('dialog')!.open).toBe(true);
  expect(container.querySelector('dialog dl')!.textContent).toContain('USD');
  expect(container.querySelector('dialog h3')!.textContent).toBe(messages.en.exchangeRateDetails);
  expect(container.querySelector('h2')!.textContent).toBe(messages.en.exchangeRates);
  expect(container.textContent).toContain(messages.en.bundledRateReadOnly);
  expect(container.querySelector('form')).toBeNull();
  expect(save).not.toHaveBeenCalled();
});

it('adds a rate using a searchable currency picker and a live conversion preview', () => {
  click(messages.en.addExchangeRate);
  input('input[inputmode="decimal"]', '86.0123456789');

  expect(container.textContent).toContain('USD 100 = EUR 86.0123456789');
  expect(container.querySelector('[role="combobox"]')).not.toBeNull();

  submit();

  expect(save).toHaveBeenCalledWith({ EUR: '86.0123456789' });
});

it('moves an edited rate to another currency without leaving its old override', () => {
  edit();
  const picker = container.querySelector<HTMLInputElement>('[role="combobox"]')!;
  act(() => {
    picker.dispatchEvent(new FocusEvent('focus'));
  });
  input('[role="combobox"]', 'JPY');
  act(() => container.querySelector<HTMLElement>('[role="option"]')!.click());
  submit();

  expect(save).toHaveBeenCalledWith({ JPY: '85.12345678901234567890' });
});

it('preserves search and restores row focus when returning from details', () => {
  input('input[type="search"]', 'EUR');
  act(() => container.querySelector<HTMLButtonElement>('[data-rate-code="EUR"]')!.click());

  expect(container.querySelector('h2')!.textContent).toBe(messages.en.exchangeRateDetails);

  act(() => container.querySelector<HTMLButtonElement>(`[aria-label="${messages.en.backToExchangeRates}"]`)!.click());

  expect(container.querySelector<HTMLInputElement>('input[type="search"]')!.value).toBe('EUR');
  expect(document.activeElement).toBe(container.querySelector('[data-rate-code="EUR"]'));
});

it('preserves the editor draft when a deletion is canceled', () => {
  edit();
  input('input[inputmode="decimal"]', '92.123');
  click(messages.en.deleteExchangeRate);
  click(messages.en.cancel);

  expect(container.querySelector<HTMLInputElement>('input[inputmode="decimal"]')!.value).toBe('92.123');
  expect(save).not.toHaveBeenCalled();
});

it('keeps delete confirmation open after a storage failure and allows retry', () => {
  save.mockImplementationOnce(() => {
    throw new Error('Storage full');
  });
  act(() => container.querySelector<HTMLButtonElement>('[data-rate-code="EUR"]')!.click());
  click(messages.en.deleteExchangeRate);
  click(messages.en.deleteExchangeRate);

  expect(container.querySelector('[role="alert"]')!.textContent).toBe(messages.en.exchangeRateSaveFailed);
  expect(container.querySelector('dialog')).not.toBeNull();

  click(messages.en.deleteExchangeRate);

  expect(save).toHaveBeenLastCalledWith({});
  expect(container.querySelector('dialog')).toBeNull();
});

it('opens Add rate as a modal over the list and restores focus on close', () => {
  const add = Array.from(container.querySelectorAll('button')).find((button) => button.textContent === messages.en.addExchangeRate)!;
  add.focus();
  click(messages.en.addExchangeRate);

  expect(container.querySelector<HTMLDialogElement>('dialog')!.open).toBe(true);
  expect(container.querySelector('dialog form')).not.toBeNull();
  expect(container.querySelector('h2')!.textContent).toBe(messages.en.exchangeRates);

  act(() => container.querySelector<HTMLButtonElement>(`[aria-label="${messages.en.closeDialog}"]`)!.click());

  expect(container.querySelector('dialog')).toBeNull();
  expect(document.activeElement).toBe(add);
  expect(save).not.toHaveBeenCalled();
});

it('keeps the originating detail visible after saving from the Edit rate modal', () => {
  edit();

  expect(container.querySelector<HTMLDialogElement>('dialog')!.open).toBe(true);
  expect(container.querySelector('h2')!.textContent).toBe(messages.en.exchangeRateDetails);

  input('input[inputmode="decimal"]', '90');
  submit();

  expect(container.querySelector('dialog')).toBeNull();
  expect(container.querySelector('h2')!.textContent).toBe(messages.en.exchangeRateDetails);
  expect(save).toHaveBeenCalledWith({ EUR: '90' });
});

it('dismisses the editor with Escape without saving or leaving the detail', () => {
  edit();
  input('input[inputmode="decimal"]', '90');
  act(() => {
    container.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
  });

  expect(container.querySelector('dialog')).toBeNull();
  expect(container.querySelector('h2')!.textContent).toBe(messages.en.exchangeRateDetails);
  expect(save).not.toHaveBeenCalled();
});

it.each(['close', 'escape', 'cancel'])('closes a built-in rate modal via %s and preserves search and row focus', (method) => {
  input('input[type="search"]', 'JPY');
  const row = container.querySelector<HTMLButtonElement>('[data-rate-code="JPY"]')!;
  row.focus();
  act(() => row.click());

  expect(container.querySelector('dialog form')).toBeNull();
  expect(container.querySelector('dialog')!.textContent).toContain('USD 100 = JPY 16,039.246301');

  act(() => {
    if (method === 'escape') container.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
    else if (method === 'close') container.querySelector<HTMLButtonElement>(`[aria-label="${messages.en.closeDialog}"]`)!.click();
    else
      Array.from(container.querySelectorAll('dialog button'))
        .find((button) => button.textContent === messages.en.cancel)!
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });

  expect(container.querySelector('dialog')).toBeNull();
  expect(container.querySelector<HTMLInputElement>('input[type="search"]')!.value).toBe('JPY');
  expect(document.activeElement).toBe(row);
  expect(save).not.toHaveBeenCalled();
});
