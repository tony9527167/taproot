// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { expect, it, vi } from 'vitest';
import { MetadataRow } from './MetadataRow';
import { SettingsRow } from '../../../components/settings/SettingsRow';

it('reuses settings row styling while preserving metadata content and interaction', () => {
  const container = document.createElement('div');
  const onClick = vi.fn();

  act(() =>
    render(
      <>
        <SettingsRow label="Settings" onClick={onClick} />
        <ul>
          <MetadataRow title="Euro" description="EUR" value="85.12" data-rate-code="EUR" aria-haspopup="dialog" onClick={onClick} />
        </ul>
      </>,
      container
    )
  );

  const buttons = container.querySelectorAll('button');
  const row = buttons[1]!;

  expect(row.className).toBe(buttons[0]!.className);
  expect(row.textContent).toBe('EuroEUR85.12');
  expect(row.getAttribute('data-rate-code')).toBe('EUR');
  expect(row.getAttribute('aria-haspopup')).toBe('dialog');

  act(() => row.click());

  expect(onClick).toHaveBeenCalledOnce();

  act(() =>
    render(
      <ul>
        <MetadataRow title="Bitcoin" onClick={onClick} />
      </ul>,
      container
    )
  );

  expect(container.querySelector('button svg')).not.toBeNull();

  act(() => render(null, container));
});
