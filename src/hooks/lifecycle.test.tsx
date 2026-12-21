// @vitest-environment happy-dom
import { render } from 'preact';
import { useRef } from 'preact/hooks';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { useModalDialog } from './useModalDialog';
import { noticeDurationMs, useTransientNotice } from './useTransientNotice';

let container: HTMLDivElement;

function Modal({ open }: { open: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useModalDialog(open, dialog, heading);

  return (
    <>
      <h2 ref={heading} tabIndex={-1}>
        Settings
      </h2>
      {open && (
        <dialog ref={dialog}>
          <button>Close</button>
        </dialog>
      )}
    </>
  );
}

function Notice({ notice, setNotice }: { notice: string; setNotice: (notice: string) => void }) {
  useTransientNotice(notice, setNotice);

  return null;
}

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
  vi.useRealTimers();
});

it('opens the modal and restores focus to its trigger when closed', () => {
  const trigger = document.createElement('button');
  container.append(trigger);
  trigger.focus();

  act(() => render(<Modal open />, container));
  const dialog = container.querySelector('dialog')!;

  expect(dialog.open).toBe(true);

  act(() => render(<Modal open={false} />, container));

  expect(dialog.open).toBe(false);
  expect(document.activeElement).toBe(trigger);
});

it('focuses the fallback when the original trigger has been removed', () => {
  const trigger = document.createElement('button');
  document.body.append(trigger);
  trigger.focus();
  act(() => render(<Modal open />, container));
  trigger.remove();

  act(() => render(<Modal open={false} />, container));

  expect(document.activeElement).toBe(container.querySelector('h2'));
});

it('restarts notice dismissal when the message changes and cancels it on unmount', () => {
  vi.useFakeTimers();
  const setNotice = vi.fn();
  act(() => render(<Notice notice="Saved" setNotice={setNotice} />, container));
  act(() => {
    vi.advanceTimersByTime(noticeDurationMs - 1);
  });
  expect(setNotice).not.toHaveBeenCalled();

  act(() => render(<Notice notice="Updated" setNotice={setNotice} />, container));
  act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(setNotice).not.toHaveBeenCalled();

  act(() => {
    vi.advanceTimersByTime(noticeDurationMs - 1);
  });
  expect(setNotice).toHaveBeenCalledExactlyOnceWith('');

  act(() => render(<Notice notice="Saved again" setNotice={setNotice} />, container));
  act(() => render(null, container));
  act(() => {
    vi.advanceTimersByTime(noticeDurationMs);
  });
  expect(setNotice).toHaveBeenCalledTimes(1);
});

it('does not schedule dismissal for an empty notice', () => {
  vi.useFakeTimers();
  const setNotice = vi.fn();

  act(() => render(<Notice notice="" setNotice={setNotice} />, container));
  act(() => {
    vi.advanceTimersByTime(noticeDurationMs);
  });

  expect(setNotice).not.toHaveBeenCalled();
});
