// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { SnapshotSettings } from './SnapshotSettings';
import { messages } from '../../../i18n/i18n';

vi.mock('../../../i18n/language', () => ({ useLanguage: () => ({ t: messages.en, language: 'en' }) }));

const container = document.createElement('div');

afterEach(() => {
  act(() => render(null, container));
  container.remove();
});

async function click(text: string) {
  await act(async () => {
    Array.from((container.querySelector('dialog') ?? container).querySelectorAll('button'))
      .find((button) => button.textContent?.includes(text))!
      .click();
  });
}

it('dismisses a failed clear confirmation, preserves retry and succeeds without an acknowledgment', async () => {
  const clear = vi.fn().mockResolvedValueOnce(false).mockResolvedValue(true);
  document.body.append(container);
  act(() =>
    render(
      <SnapshotSettings
        interval="monthly"
        cycleStartDay={1}
        count={3}
        saving={false}
        onIntervalChange={vi.fn()}
        onDayChange={vi.fn()}
        onClear={clear}
        onBack={vi.fn()}
      />,
      container
    )
  );

  await click(messages.en.clearHistory);

  expect(clear).not.toHaveBeenCalled();

  await click(messages.en.confirm);

  expect(container.querySelector('dialog')).toBeNull();
  expect(container.querySelector('[role="alert"]')?.textContent).toContain(messages.en.metadataSaveFailed);

  await click(messages.en.clearHistory);
  await click(messages.en.confirm);

  expect(clear).toHaveBeenCalledTimes(2);
  expect(container.querySelector('dialog')).toBeNull();
  expect(container.querySelector('[role="status"]')?.textContent).toContain(messages.en.metadataSaved);
});
