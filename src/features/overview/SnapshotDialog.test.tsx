// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { HistoryCard } from './HistoryCard';
import { messages } from '../../i18n/i18n';
import { snapshotDate } from '../../models/snapshot';

vi.mock('../../i18n/language', () => ({ useLanguage: () => ({ t: messages.en }) }));

let container: HTMLDivElement;

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
});

function open() {
  const button = [...container.querySelectorAll('button')].find((item) => item.textContent === messages.en.capture)!;
  button.focus();
  act(() => button.click());
  return button;
}

function changeDate(date: string) {
  const input = container.querySelector<HTMLInputElement>('input[type="date"]')!;
  act(() => {
    input.value = date;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

async function submit() {
  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
}

it('defaults to today, rejects future dates, and saves past dates in local time', async () => {
  const onCapture = vi.fn().mockResolvedValue(true);
  act(() => render(<HistoryCard snapshots={[]} currency="USD" total="123.45" saving={false} onCapture={onCapture} />, container));

  const button = open();
  expect(container.querySelector<HTMLInputElement>('input')!.value).toBe(snapshotDate(Date.now()));
  expect(container.querySelector('dialog')!.textContent).toContain('123.45 USD');

  changeDate('9999-01-01');
  await submit();
  expect(onCapture).not.toHaveBeenCalled();

  changeDate('2020-11-30');
  await submit();

  expect(onCapture).toHaveBeenCalledExactlyOnceWith({
    at: new Date(2020, 10, 30).getTime(),
    currency: 'USD',
    total: '123.45',
    rate: '100',
    trigger: 'manual',
  });
  expect(container.querySelector('dialog')).toBeNull();
  expect(document.activeElement).toBe(button);
});

it('dismisses failures with feedback and preserves the date for retry', async () => {
  const onCapture = vi.fn().mockRejectedValue(new Error('Write failed'));
  act(() => render(<HistoryCard snapshots={[]} currency="USD" total="1.00" saving={false} onCapture={onCapture} />, container));

  open();
  changeDate('2020-11-30');
  await submit();

  expect(container.querySelector('dialog')).toBeNull();
  expect(container.textContent).toContain(messages.en.captureFailed);
  open();
  expect(container.querySelector<HTMLInputElement>('input')!.value).toBe('2020-11-30');

  act(() => {
    container.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
  });
  expect(container.querySelector('dialog')).toBeNull();
  expect(onCapture).toHaveBeenCalledTimes(1);
});
