// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Router } from 'wouter-preact';
import { useHashLocation } from 'wouter-preact/use-hash-location';
import { messages } from '../../i18n/i18n';
import { resolveRoute, routes } from './routing';
import { SettingsView } from '../../features/settings/SettingsView';

vi.mock('../../i18n/language', () => ({ useLanguage: () => ({ t: messages.en }) }));

let container: HTMLDivElement;

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
  window.history.replaceState(null, '', '/');
});

function openSettings() {
  act(() =>
    render(
      <Router hook={useHashLocation}>
        <SettingsView assets={[]} savingVault={false} saveVaultError="" saveAssets={async () => true} onSaveCryptocurrencies={async () => true} />
      </Router>,
      container
    )
  );
}

it('opens a mixed-case cryptocurrency deep link and preserves it on remount', () => {
  window.history.replaceState(null, '', '/#/Settings/Cryptocurrencies');

  openSettings();

  expect(container.querySelector('h2')?.textContent).toBe(messages.en.cryptocurrencies);
  expect(window.location.hash).toBe('#/settings/cryptocurrencies');

  act(() => render(null, container));
  openSettings();

  expect(container.querySelector('h2')?.textContent).toBe(messages.en.cryptocurrencies);
});

it('returns to Settings and responds to history hash changes with restored focus', () => {
  window.history.replaceState(null, '', '/#/settings/cryptocurrencies');
  openSettings();

  act(() => container.querySelector<HTMLButtonElement>(`button[aria-label="${messages.en.back}"]`)!.click());

  expect(window.location.hash).toBe('#/settings');
  expect(document.activeElement?.textContent).toContain(messages.en.cryptocurrencies);

  act(() => {
    window.history.replaceState(null, '', '/#/settings/cryptocurrencies');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });

  expect(container.querySelector('h2')?.textContent).toBe(messages.en.cryptocurrencies);

  act(() => {
    window.history.replaceState(null, '', '/#/settings');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });

  expect(document.activeElement?.textContent).toContain(messages.en.cryptocurrencies);
});

it('normalizes supported routes and falls back safely for unknown paths', () => {
  for (const route of Object.values(routes)) {
    expect(resolveRoute(route)).toBe(route);
  }

  expect(resolveRoute('/Settings/Cryptocurrencies/')).toBe(routes.cryptocurrencies);
  expect(resolveRoute('/settings/unknown')).toBe(routes.overview);
  expect(resolveRoute('/settings-extra')).toBe(routes.overview);
});
