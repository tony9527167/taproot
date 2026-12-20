// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { FiatCurrencySettings } from './FiatCurrencySettings';
import { messages } from '../../i18n';

vi.mock('../../language', () => ({ useLanguage: () => ({ t: messages.en, language: 'en' }) }));

const container = document.createElement('div');

afterEach(() => {
  act(() => render(null, container));
  container.remove();
});

it('labels the currency dialog with its visible heading and closes it', () => {
  document.body.append(container);
  act(() => render(<FiatCurrencySettings onBack={() => {}} />, container));

  act(() => container.querySelector<HTMLButtonElement>('li button')!.click());

  const dialog = container.querySelector('dialog')!;
  const title = dialog.querySelector('h3')!;

  expect(dialog.getAttribute('aria-labelledby')).toBe('fiat-dialog-title');
  expect(title.id).toBe(dialog.getAttribute('aria-labelledby'));
  expect(title.textContent).toBe(messages.en.fiatCurrency);

  act(() => dialog.querySelector<HTMLButtonElement>('button')!.click());

  expect(container.querySelector('dialog')).toBeNull();
});

it('lists custom online fiat currencies with read-only details', () => {
  document.body.append(container);
  act(() =>
    render(
      <FiatCurrencySettings
        onBack={() => {}}
        onlineFiatCurrencies={[{ code: '_:FIAT', displayName: { en: 'Example Fiat', 'zh-CN': '示例法币' }, minorUnit: 2, rate: '250' }]}
      />,
      container
    )
  );

  const row = Array.from(container.querySelectorAll<HTMLButtonElement>('li button')).find((button) => button.textContent?.includes('Example Fiat'));

  expect(row).toBeDefined();

  act(() => row!.click());

  const dialog = container.querySelector('dialog')!;

  expect(dialog.textContent).toContain('_:FIAT');
  expect(dialog.textContent).toContain('250');
  expect(dialog.textContent).toContain(messages.en.metadataReadOnly);
  expect(dialog.querySelector('input')).toBeNull();
});

it('shows the region flag for an online fiat currency with a known code', () => {
  document.body.append(container);
  act(() =>
    render(
      <FiatCurrencySettings
        onBack={() => {}}
        onlineFiatCurrencies={[{ code: '_:MYR', displayName: { en: 'Malaysian Ringgit', 'zh-CN': '马来西亚林吉特' }, minorUnit: 2 }]}
      />,
      container
    )
  );

  const row = Array.from(container.querySelectorAll<HTMLButtonElement>('li button')).find((button) => button.textContent?.includes('Malaysian Ringgit'));

  act(() => row!.click());

  const dialog = container.querySelector('dialog')!;

  expect(dialog.textContent).toContain(messages.en.regionFlags);
  expect(dialog.querySelector('img')?.getAttribute('src')).toBe('/flags/my.svg');
});

it('falls back to the globe flag for an online fiat currency with an unknown code', () => {
  document.body.append(container);
  act(() =>
    render(
      <FiatCurrencySettings onBack={() => {}} onlineFiatCurrencies={[{ code: '_:XYZ', displayName: { en: 'Example', 'zh-CN': '示例' }, minorUnit: 2 }]} />,
      container
    )
  );

  const row = Array.from(container.querySelectorAll<HTMLButtonElement>('li button')).find((button) => button.textContent?.includes('Example'));

  act(() => row!.click());

  const dialog = container.querySelector('dialog')!;

  expect(dialog.querySelector('img')?.getAttribute('src')).toBe('/flags/globe.svg');
});
