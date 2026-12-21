// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';

import { messages } from '@/i18n/i18n';
import { FiatCurrencySettings } from './FiatCurrencySettings';

vi.mock('@/i18n/language', () => ({ useLanguage: () => ({ t: messages.en, language: 'en' }) }));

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
        onlineFiatCurrencies={[{ code: 'FIAT', displayName: { en: 'Example Fiat', 'zh-CN': '示例法币' }, minorUnit: 2, rate: '250' }]}
      />,
      container
    )
  );

  const row = Array.from(container.querySelectorAll<HTMLButtonElement>('li button')).find((button) => button.textContent?.includes('Example Fiat'));

  expect(row).toBeDefined();

  act(() => row!.click());

  const dialog = container.querySelector('dialog')!;

  expect(dialog.textContent).toContain('FIAT');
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
        onlineFiatCurrencies={[{ code: 'MYR', displayName: { en: 'Malaysian Ringgit', 'zh-CN': '马来西亚林吉特' }, minorUnit: 2 }]}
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
      <FiatCurrencySettings onBack={() => {}} onlineFiatCurrencies={[{ code: 'XYZ', displayName: { en: 'Example', 'zh-CN': '示例' }, minorUnit: 2 }]} />,
      container
    )
  );

  const row = Array.from(container.querySelectorAll<HTMLButtonElement>('li button')).find((button) => button.textContent?.includes('Example'));

  act(() => row!.click());

  const dialog = container.querySelector('dialog')!;

  expect(dialog.querySelector('img')?.getAttribute('src')).toBe('/flags/globe.svg');
});

it('saves an existing custom fiat currency and closes on success', async () => {
  const currency = { code: 'LOCAL' as const, displayName: { en: 'Local currency' }, minorUnit: 3 };
  const onSave = vi.fn().mockResolvedValue(true);
  document.body.append(container);
  act(() => render(<FiatCurrencySettings onBack={() => {}} onSave={onSave} fiatCurrencies={[currency]} />, container));

  act(() =>
    Array.from(container.querySelectorAll<HTMLButtonElement>('li button'))
      .find((button) => button.textContent?.includes('Local currency'))!
      .click()
  );
  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });

  expect(onSave).toHaveBeenCalledWith([currency]);
  expect(container.querySelector('dialog')).toBeNull();
});

it('creates a custom fiat currency from the required fields', async () => {
  const onSave = vi.fn().mockResolvedValue(true);
  document.body.append(container);
  act(() => render(<FiatCurrencySettings onBack={() => {}} onSave={onSave} />, container));
  act(() =>
    Array.from(container.querySelectorAll<HTMLButtonElement>('header button'))
      .find((button) => button.textContent?.includes(messages.en.add))!
      .click()
  );

  const id = container.querySelector('dialog dd')!.textContent!;
  expect(id).toMatch(/^[A-Z][A-Z0-9_]{0,15}$/);
  expect(container.querySelectorAll('dialog input')).toHaveLength(2);

  const values = ['Local currency', '3'];
  values.forEach((value, index) => {
    act(() => {
      const input = container.querySelectorAll<HTMLInputElement>('dialog input')[index];
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });
  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });

  expect(onSave).toHaveBeenCalledWith([{ code: id, displayName: { en: 'Local currency' }, minorUnit: 3 }]);
  expect(container.querySelector('dialog')).toBeNull();
});

it('preserves the draft after a failed save and allows retry', async () => {
  const currency = { code: 'LOCAL' as const, displayName: { en: 'Local currency' }, minorUnit: 2 };
  const onSave = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  document.body.append(container);
  act(() => render(<FiatCurrencySettings onBack={() => {}} onSave={onSave} fiatCurrencies={[currency]} />, container));
  act(() =>
    Array.from(container.querySelectorAll<HTMLButtonElement>('li button'))
      .find((button) => button.textContent?.includes('Local currency'))!
      .click()
  );

  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });

  expect(container.querySelector('[role="alert"]')?.textContent).toBe(messages.en.metadataSaveFailed);
  expect(container.querySelectorAll<HTMLInputElement>('dialog input')[0].value).toBe('Local currency');

  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });

  expect(onSave).toHaveBeenCalledTimes(2);
  expect(container.querySelector('dialog')).toBeNull();
});
