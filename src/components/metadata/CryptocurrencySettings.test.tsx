// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { CryptocurrencySettings } from './CryptocurrencySettings';
import { messages } from '../../i18n';

vi.mock('../../language', () => ({ useLanguage: () => ({ t: messages.en, language: 'en' }) }));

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

it('creates a custom currency with an explicit code, precision and exact decimal rate', async () => {
  document.body.append(container);
  act(() => render(<CryptocurrencySettings cryptocurrencies={[]} assets={[]} saving={false} onSave={save} onBack={() => {}} />, container));
  act(() =>
    Array.from(container.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === messages.en.add)!
      .click()
  );

  field(messages.en.currencyCode, 'test');
  field(messages.en.metadataName, 'Test currency');
  field(messages.en.currencyPrecision, '6');
  field(messages.en.optionalRate, '0.123456789123456789');
  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });

  expect(save).toHaveBeenCalledWith([{ code: '_:TEST', name: 'Test currency', minorUnit: 6, rate: '0.123456789123456789' }]);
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

it('limits the built-in rate to the displayed decimal places', () => {
  document.body.append(container);
  act(() => render(<CryptocurrencySettings cryptocurrencies={[]} assets={[]} saving={false} onSave={save} onBack={() => {}} />, container));

  const row = Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes('Bitcoin'))!;

  act(() => row.click());

  const details = container.querySelector('dialog dl')!;
  const precision = details.querySelectorAll('div')[3].querySelector('dd')!.textContent;
  const conversion = details.querySelectorAll('div')[4].querySelector('dd')!.textContent;

  expect(precision).toBe('8');
  expect(conversion).toBe('BTC 0.00131783 = USD 100');
});
