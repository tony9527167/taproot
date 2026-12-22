// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';

import { messages } from '@/i18n/i18n';
import { CurrencyInput } from './CurrencyInput';

vi.mock('@/i18n/language', () => ({ useLanguage: () => ({ t: messages.en, language: 'en' }) }));

const container = document.createElement('div');

afterEach(() => {
  act(() => render(null, container));
  container.remove();
});

it.each(['fiat', 'crypto'])('disables missing %s rates for mouse and keyboard, then enables selection after adding a rate', (kind) => {
  const onChange = vi.fn();
  const fiat = { code: 'LOCAL', displayName: { en: 'Local currency', 'zh-CN': '本地货币' }, minorUnit: 2 };
  const coin = { code: 'LOCAL', displayName: fiat.displayName, decimals: 6 };
  const catalogs = kind === 'fiat' ? { fiatCurrencies: [fiat] } : { cryptocurrencies: [coin] };
  document.body.append(container);

  const draw = (rates: Record<string, string>) => act(() => render(<CurrencyInput value="USD" onChange={onChange} {...catalogs} rates={rates} />, container));
  const search = () =>
    act(() => {
      const input = container.querySelector('input')!;
      input.value = '本地货币';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });

  draw({});
  search();

  const option = container.querySelector<HTMLElement>('[role="option"]')!;
  expect(option.getAttribute('aria-disabled')).toBe('true');
  expect(option.querySelector('[title]')?.getAttribute('title')).toBe(messages.en.currencyRateMissing);

  act(() => option.click());
  act(() => {
    container.querySelector('input')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  });
  expect(onChange).not.toHaveBeenCalled();

  draw({ LOCAL: '25' });
  search();
  expect(container.querySelector('[role="option"]')!.getAttribute('aria-disabled')).toBe('false');

  act(() => {
    container.querySelector('input')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  });
  expect(onChange).toHaveBeenCalledWith('LOCAL');
});

it('keeps an undefined saved currency visible but unavailable even if it has a rate', () => {
  act(() => render(<CurrencyInput value="MISSING" rates={{ MISSING: '25' }} onChange={() => {}} />, container));
  act(() => {
    container.querySelector('input')!.dispatchEvent(new Event('focus'));
  });

  const option = Array.from(container.querySelectorAll('[role="option"]')).find((option) => option.textContent?.includes('MISSING'))!;
  expect(option.getAttribute('aria-disabled')).toBe('true');
  expect(option.getAttribute('title')).toBe(messages.en.currencyDefinitionMissing);
});
