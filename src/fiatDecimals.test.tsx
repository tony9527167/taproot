// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { expect, it } from 'vitest';
import { LanguageProvider } from './language';
import { SettingsView } from './views/settings/SettingsView';
import { readFiatDecimals } from './fiatDecimals';

it('exposes an enabled, labeled toggle and saves changes across remounts', () => {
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

    expect(toggle.checked).toBe(true);
    expect(toggle.closest('label')?.textContent).toContain('Use Fiat Decimals');

    act(() => toggle.click());

    expect(readFiatDecimals()).toBe(false);

    act(() => render(null, container));
    act(() => render(view(), container));

    expect(container.querySelector<HTMLInputElement>('input[type="checkbox"]')!.checked).toBe(false);
  } finally {
    act(() => render(null, container));
    container.remove();
    localStorage.clear();
  }
});
