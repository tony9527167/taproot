// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';

import { messages } from '@/i18n/i18n';
import { CryptocurrencySettings } from './CryptocurrencySettings';

vi.mock('@/i18n/language', () => ({ useLanguage: () => ({ t: messages.en, language: 'en' }) }));

const container = document.createElement('div');
const save = vi.fn().mockResolvedValue(true);

afterEach(() => {
  act(() => render(null, container));
  container.remove();
  save.mockClear();
});

function field(label: string, value: string) {
  act(() => {
    const input = Array.from(container.querySelectorAll('label'))
      .find((element) => element.textContent?.trim() === label)!
      .querySelector('input, textarea') as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

it('creates a custom currency with an automatically generated ID, precision and exact decimal rate', async () => {
  document.body.append(container);
  act(() => render(<CryptocurrencySettings cryptocurrencies={[]} assets={[]} saving={false} onSave={save} onBack={() => {}} />, container));
  act(() =>
    Array.from(container.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === messages.en.add)!
      .click()
  );

  const id = container.querySelector('dialog dd')!.textContent!;
  expect(id).toMatch(/^[A-Z][A-Z0-9_]{0,15}$/);
  expect(Array.from(container.querySelectorAll('label')).some((label) => label.textContent?.trim() === messages.en.currencyCode)).toBe(false);
  field(messages.en.metadataName, 'Test currency');
  field(messages.en.currencyPrecision, '6');
  field(messages.en.optionalRate, '0.123456789123456789');
  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });

  expect(save).toHaveBeenCalledWith([{ code: id, displayName: { en: 'Test currency' }, decimals: 6, rate: '0.123456789123456789' }]);
  expect(container.querySelector('dialog')).toBeNull();
});

it('shows the bundled token icon on each row and in built-in details', () => {
  document.body.append(container);
  act(() => render(<CryptocurrencySettings cryptocurrencies={[]} assets={[]} saving={false} onSave={save} onBack={() => {}} />, container));

  const row = Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes('Bitcoin'))!;

  expect(row.querySelector('img')!.getAttribute('src')).toBe('/crypto-icons/btc.svg');

  act(() => row.click());

  expect(container.querySelector('dialog img')!.getAttribute('src')).toBe('/crypto-icons/btc.svg');
});

it('shows built-in details without a rate row', () => {
  document.body.append(container);
  act(() => render(<CryptocurrencySettings cryptocurrencies={[]} assets={[]} saving={false} onSave={save} onBack={() => {}} />, container));

  const row = Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes('Bitcoin'))!;

  act(() => row.click());

  const details = container.querySelector('dialog dl')!;
  const labels = Array.from(details.querySelectorAll('dt')).map((term) => term.textContent);

  expect(labels).toEqual([messages.en.currencyCode, messages.en.metadataName, messages.en.cryptoIcons, messages.en.currencyPrecision]);
  expect(labels).not.toContain(messages.en.exchangeRateValue);
});
