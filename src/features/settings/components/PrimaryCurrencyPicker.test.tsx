// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';

import { messages } from '@/i18n/i18n';
import { fiatCurrencyCatalog } from '@/models/fiatCurrencyCatalog';
import { PrimaryCurrencyPicker } from './PrimaryCurrencyPicker';

vi.mock('@/i18n/language', () => ({ useLanguage: () => ({ t: messages.en, language: 'en' }) }));

afterEach(() => {
  vi.restoreAllMocks();
});

it('shows the catalog name and selects CNH when the browser only returns its code', () => {
  const originalName = Intl.DisplayNames.prototype.of;
  vi.spyOn(Intl.DisplayNames.prototype, 'of').mockImplementation(function (this: Intl.DisplayNames, code) {
    return code === 'CNH' ? code : originalName.call(this, code);
  });
  const container = document.createElement('div');
  const onChange = vi.fn();

  try {
    act(() => render(<PrimaryCurrencyPicker value="USD" onChange={onChange} />, container));

    const input = container.querySelector('input')!;
    act(() => {
      input.value = 'offshore';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });

    const buttons = container.querySelectorAll('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0].textContent).toBe(fiatCurrencyCatalog.CNH.displayName.en);

    act(() => buttons[0].click());

    expect(onChange).toHaveBeenCalledWith('CNH');
  } finally {
    act(() => render(null, container));
  }
});

it.each(['fiat', 'crypto'])('requires rates for a custom %s primary currency and updates after a rate is added', (kind) => {
  const container = document.createElement('div');
  const onChange = vi.fn();
  const catalogs =
    kind === 'fiat'
      ? { fiatCurrencies: [{ code: 'LOCAL', displayName: { en: 'Local currency' }, minorUnit: 2 }] }
      : { cryptocurrencies: [{ code: 'LOCAL', displayName: { en: 'Local currency' }, decimals: 6 }] };

  try {
    act(() => render(<PrimaryCurrencyPicker value="USD" onChange={onChange} {...catalogs} rates={{}} />, container));
    act(() => {
      const input = container.querySelector('input')!;
      input.value = 'LOCAL';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });

    const button = container.querySelector('button')!;
    expect(button.disabled).toBe(true);
    expect(button.querySelector('[title]')?.getAttribute('title')).toBe(messages.en.currencyRateMissing);
    act(() => button.click());
    expect(onChange).not.toHaveBeenCalled();

    act(() => render(<PrimaryCurrencyPicker value="USD" onChange={onChange} {...catalogs} rates={{ LOCAL: '25' }} />, container));
    expect(container.querySelector('button')!.disabled).toBe(false);
    act(() => container.querySelector('button')!.click());
    expect(onChange).toHaveBeenCalledWith('LOCAL');
  } finally {
    act(() => render(null, container));
  }
});
