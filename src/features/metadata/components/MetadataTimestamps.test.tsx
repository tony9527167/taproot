// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LanguageProvider, useLanguage } from '../../../i18n/language';
import { OnlineMetadataProvider } from '../../../onlineMetadata/context';
import { defaultOnlineConfig } from '../../../onlineMetadata/model';
import { saveOnlineMetadata } from '../../../onlineMetadata/storage';
import { OnlineMetadataView } from '../../settings/OnlineMetadataView';
import { OnlineMetadataDetails } from './OnlineMetadataDetails';

const sourceUrl = 'https://example.com/metadata.json';

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('taproot.language', 'en');
  vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(-480);
});

afterEach(() => {
  act(() => render(null, document.body));
  localStorage.clear();
  vi.restoreAllMocks();
});

function ChangeDateFormat() {
  const { setDateFormat } = useLanguage();

  return <button onClick={() => setDateFormat('DD/MM/YYYY')}>Change date format</button>;
}

function mount(view: 'settings' | 'details', updatedAtUtc?: string, cached = true) {
  saveOnlineMetadata({
    config: { ...defaultOnlineConfig(), url: sourceUrl },
    cache: cached
      ? {
          fiatCurrencyRates: {
            url: sourceUrl,
            fetchedAt: Date.parse('2026-04-30T01:02:03Z'),
            data: { fiatCurrencyRates: [] },
            ...(updatedAtUtc ? { updatedAtUtc } : {}),
          },
        }
      : {},
  });

  act(() =>
    render(
      <LanguageProvider>
        <OnlineMetadataProvider>
          {view === 'settings' ? <OnlineMetadataView onBack={() => {}} /> : <OnlineMetadataDetails kind="fiatCurrencyRates" />}
          <ChangeDateFormat />
        </OnlineMetadataProvider>
      </LanguageProvider>,
      document.body
    )
  );
}

function displayedTimestamp(view: 'settings' | 'details', label: string): string | null | undefined {
  if (view === 'details') {
    return [...document.querySelectorAll('dt')].find((item) => item.textContent === label)?.nextElementSibling?.textContent;
  }

  return [...document.querySelectorAll('p')].find((item) => item.textContent?.startsWith(`${label}:`))?.textContent?.slice(label.length + 2);
}

it.each(['settings', 'details'] as const)('shows local metadata timestamps and reacts to date preference changes in %s', (view) => {
  mount(view, '2026-04-29 23:14:15');

  expect(displayedTimestamp(view, 'Last synced')).toBe('2026-04-30 09:02:03');
  expect(displayedTimestamp(view, 'Metadata updated')).toBe('2026-04-30 07:14:15');

  const changeDateFormat = [...document.querySelectorAll('button')].find((button) => button.textContent === 'Change date format')!;

  act(() => changeDateFormat.click());

  expect(displayedTimestamp(view, 'Last synced')).toBe('30/04/2026 09:02:03');
  expect(displayedTimestamp(view, 'Metadata updated')).toBe('30/04/2026 07:14:15');
});

it.each(['settings', 'details'] as const)('keeps the sync time and hides an absent source timestamp in %s', (view) => {
  mount(view);

  expect(displayedTimestamp(view, 'Last synced')).toBe('2026-04-30 09:02:03');
  expect(displayedTimestamp(view, 'Metadata updated')).toBeUndefined();
});

it('shows the existing fallback when settings has no cached metadata', () => {
  mount('settings', undefined, false);

  expect(displayedTimestamp('settings', 'Last synced')).toBe('Not updated yet');
  expect(displayedTimestamp('settings', 'Metadata updated')).toBeUndefined();
});

it('hides timestamp details when there is no cached metadata', () => {
  mount('details', undefined, false);

  expect(document.querySelector('dl')).toBeNull();
});
