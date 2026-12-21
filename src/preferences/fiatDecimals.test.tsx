// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { expect, it } from 'vitest';
import { LanguageProvider } from '../i18n/language';
import { SettingsView } from '../features/settings/SettingsView';
import { readFiatDecimals } from './fiatDecimals';

it('exposes a disabled, labeled toggle and saves changes across remounts', () => {
  localStorage.clear();
  const container = document.createElement('div');
  document.body.append(container);
  const view = () => (
    <LanguageProvider>
      <SettingsView assets={[]} savingVault={false} saveVaultError="" saveAssets={async () => true} />
    </LanguageProvider>
  );

  try {
    act(() => render(view(), container));
    const toggle = container.querySelector<HTMLInputElement>('input[type="checkbox"]')!;

    expect(toggle.checked).toBe(false);
    expect(toggle.closest('label')?.textContent).toContain('Use Fiat Decimals');

    act(() => toggle.click());

    expect(readFiatDecimals()).toBe(true);

    act(() => render(null, container));
    act(() => render(view(), container));

    expect(container.querySelector<HTMLInputElement>('input[type="checkbox"]')!.checked).toBe(true);
  } finally {
    act(() => render(null, container));
    container.remove();
    localStorage.clear();
  }
});
