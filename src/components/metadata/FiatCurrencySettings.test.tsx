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
