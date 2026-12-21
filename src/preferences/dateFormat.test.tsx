// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { expect, it, vi, afterEach } from 'vitest';
import { LanguageProvider } from '../i18n/language';
import { messages } from '../i18n/i18n';
import { SettingsView } from '../features/settings/SettingsView';
import { formatDate, localDateTimeFromUtc, readDateFormat, type DateFormat } from './dateFormat';
import { valuationInput, parseValuationInput } from '../finance/assetForm';

afterEach(() => {
  act(() => render(null, document.body));
  vi.restoreAllMocks();
  localStorage.clear();
});

const examples: [DateFormat, string][] = [
  ['YYYY-MM-DD', '2026-04-30'],
  ['DD/MM/YYYY', '30/04/2026'],
  ['DD.MM.YYYY', '30.04.2026'],
  ['DD-MM-YYYY', '30-04-2026'],
  ['MM/DD/YYYY', '04/30/2026'],
  ['YYYY年MM月DD日', '2026年04月30日'],
  ['YYYY/MM/DD', '2026/04/30'],
];

it.each([
  { offset: -480, value: '2026-12-31 20:15:30', expected: '2027-01-01 04:15:30' },
  { offset: 300, value: '2026-01-01 02:15:30', expected: '2025-12-31 21:15:30' },
  { offset: 0, value: '2026-12-18 00:00:00', expected: '2026-12-18 00:00:00' },
])('converts UTC metadata across date boundaries with timezone offset $offset', ({ offset, value, expected }) => {
  vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(offset);

  expect(localDateTimeFromUtc(value)).toBe(expected);
});

it.each(examples)('formats UTC metadata using %s', (pattern, example) => {
  vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(-480);

  expect(localDateTimeFromUtc('2026-04-29 23:14:15', pattern)).toBe(`${example} 07:14:15`);
});

it('returns an empty display for an invalid UTC timestamp', () => {
  expect(localDateTimeFromUtc('invalid')).toBe('');
});

it.each(examples)('displays and accepts %s without changing stored precision', (pattern, example) => {
  const at = new Date(2026, 3, 30, 13, 14, 15, 123).getTime();
  const text = example + ' 13:14:15';

  expect(formatDate('2026-04-30', pattern)).toBe(example);
  expect(valuationInput(at, pattern)).toBe(text);
  expect(parseValuationInput(text, at, pattern)).toBe(at);
  expect(parseValuationInput(text, undefined, pattern)).toBe(at - 123);
});

it('rejects impossible dates and mismatched input formats', () => {
  expect(() => parseValuationInput('31/04/2026 12:00:00', undefined, 'DD/MM/YYYY')).toThrow();
  expect(() => parseValuationInput('04/30/2026 12:00:00', undefined, 'DD/MM/YYYY')).toThrow();
});

it('defaults to ISO, searches by Chinese region name and persists only a selection', () => {
  localStorage.setItem('taproot.dateFormat', 'unknown');
  act(() =>
    render(
      <LanguageProvider>
        <SettingsView assets={[]} savingVault={false} saveVaultError="" saveAssets={vi.fn()} onHomeRegionChange={vi.fn()} />
      </LanguageProvider>,
      document.body
    )
  );

  const row = Array.from(document.querySelectorAll('button')).find((button) => button.textContent?.includes(messages.en.dateFormat))!;

  expect(row.textContent).toContain('YYYY-MM-DD');

  vi.spyOn(Date, 'now').mockReturnValue(new Date(2027, 0, 23, 0, 15).getTime());
  row.focus();
  act(() => row.click());
  const input = document.querySelector<HTMLInputElement>('dialog input[type=search]')!;
  input.value = '01/23/2027';
  act(() => {
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(document.querySelector('dialog li button')?.textContent).toContain('MM/DD/YYYY');

  input.value = '新加坡';
  act(() => {
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

  expect(readDateFormat()).toBe('YYYY-MM-DD');
  const options = document.querySelectorAll<HTMLButtonElement>('dialog li button');
  expect(options).toHaveLength(1);
  expect(options[0].textContent).toContain('23/01/2027');

  act(() => options[0].click());

  expect(readDateFormat()).toBe('DD/MM/YYYY');
  expect(row.textContent).toContain('DD/MM/YYYY');
  expect(document.activeElement === row).toBe(true);
});
