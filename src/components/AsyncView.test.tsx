// @vitest-environment happy-dom
import type { ComponentType } from 'preact';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { AsyncView } from './AsyncView';

interface LoadedProps {
  title: string;
}

function Loaded({ title }: LoadedProps) {
  return <p>{title}</p>;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

let container: HTMLDivElement;

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
  vi.restoreAllMocks();
});

it('shows loading feedback, renders the loaded view and reports readiness', async () => {
  const pending = deferred<ComponentType<LoadedProps>>();
  const load = vi.fn(() => pending.promise);
  const onReady = vi.fn();

  act(() =>
    render(
      <AsyncView load={load} componentProps={{ title: 'Settings' }} loadingLabel="Loading…" errorLabel="Failed" retryLabel="Retry" onReady={onReady} />,
      container
    )
  );

  expect(container.querySelector('[role="status"]')?.textContent).toBe('Loading…');
  expect(load).toHaveBeenCalledTimes(1);
  expect(onReady).not.toHaveBeenCalled();

  await act(async () => {
    pending.resolve(Loaded);
    await pending.promise;
  });

  expect(container.textContent).toContain('Settings');
  expect(onReady).toHaveBeenCalledTimes(1);
});

it('shows a retryable error and reloads on retry', async () => {
  const retry = deferred<ComponentType<LoadedProps>>();
  let calls = 0;
  const load = vi.fn(() => {
    calls += 1;
    return calls === 1 ? Promise.reject(new Error('offline')) : retry.promise;
  });

  act(() => render(<AsyncView load={load} componentProps={{ title: 'Settings' }} loadingLabel="Loading…" errorLabel="Failed" retryLabel="Retry" />, container));

  await vi.waitFor(() => expect(container.querySelector('[role="alert"]')?.textContent).toContain('Failed'));

  const retryButton = container.querySelector<HTMLButtonElement>('button')!;
  expect(retryButton.textContent).toBe('Retry');

  await act(async () => retryButton.click());

  expect(container.querySelector('[role="status"]')?.textContent).toBe('Loading…');
  expect(load).toHaveBeenCalledTimes(2);

  await act(async () => {
    retry.resolve(Loaded);
    await retry.promise;
  });

  expect(container.textContent).toContain('Settings');
});
