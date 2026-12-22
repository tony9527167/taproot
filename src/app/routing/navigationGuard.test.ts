// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

interface HistoryEntry {
  url: string;
  state: unknown;
}

function createBrowserHistory() {
  const entries: HistoryEntry[] = [{ url: 'https://taproot.test/#/', state: null }];
  let position = 0;
  const events = new EventTarget();
  const confirm = vi.fn(() => false);
  const location = { href: entries[0].url };

  function updateURL(url?: string | URL | null) {
    location.href = url ? new URL(url, location.href).href : location.href;
    return location.href;
  }

  const history = {
    get state() {
      return entries[position].state;
    },
    pushState(state: unknown, unused: string, url?: string | URL | null) {
      void unused;

      entries.splice(position + 1);
      entries.push({ url: updateURL(url), state });
      position++;
    },
    replaceState(state: unknown, unused: string, url?: string | URL | null) {
      void unused;

      entries[position] = { url: updateURL(url), state };
    },
    go(delta: number) {
      queueMicrotask(() => {
        const next = position + delta;

        if (next < 0 || next >= entries.length) {
          return;
        }

        const oldURL = location.href;
        position = next;
        location.href = entries[position].url;
        events.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: location.href }));
      });
    },
  };

  function navigate(hash: string) {
    const oldURL = location.href;

    history.pushState(null, '', hash);
    events.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: location.href }));
  }

  return {
    location,
    history,
    confirm,
    entries,
    navigate,
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
    dispatchEvent: events.dispatchEvent.bind(events),
  };
}

let browser: ReturnType<typeof createBrowserHistory>;
let guard: typeof import('./navigationGuard');
let disposeGuard: () => void;

beforeEach(async () => {
  vi.resetModules();
  browser = createBrowserHistory();
  vi.stubGlobal('window', browser);
  guard = await import('./navigationGuard');
  disposeGuard = guard.installNavigationGuard();
});

afterEach(() => {
  disposeGuard();
  vi.unstubAllGlobals();
});

async function traverse(delta: number, hash: string) {
  browser.history.go(delta);
  await vi.waitFor(() => expect(new URL(browser.location.href).hash).toBe(hash));
}

describe('navigation guard', () => {
  it('installs once and restores the original method and listeners on disposal', async () => {
    disposeGuard();
    const replaceState = browser.history.replaceState;
    disposeGuard = guard.installNavigationGuard();
    const wrappedReplaceState = browser.history.replaceState;

    expect(guard.installNavigationGuard()).toBe(disposeGuard);
    expect(browser.history.replaceState).toBe(wrappedReplaceState);
    guard.setNavigationBlocker(() => true, 'Unsaved changes');
    disposeGuard();

    expect(browser.history.replaceState).toBe(replaceState);
    const unload = new Event('beforeunload', { cancelable: true });
    browser.dispatchEvent(unload);
    browser.navigate('#/assets');

    expect(unload.defaultPrevented).toBe(false);
    expect(browser.confirm).not.toHaveBeenCalled();
    expect(browser.history.state).toBeNull();

    vi.resetModules();
    guard = await import('./navigationGuard');
    disposeGuard = guard.installNavigationGuard();
    guard.setNavigationBlocker(() => true, 'Unsaved changes');
    browser.confirm.mockReturnValue(true);
    browser.navigate('#/settings');

    expect(browser.confirm).toHaveBeenCalledOnce();
    disposeGuard();
    expect(browser.history.replaceState).toBe(replaceState);
  });

  it.each([null, undefined, 'draft', 42, true])('ignores primitive state fields during installation: %s', (state) => {
    disposeGuard();
    browser.history.replaceState(state, '');

    disposeGuard = guard.installNavigationGuard();

    expect(browser.history.state).toEqual({ taprootNavigationPosition: 0 });
  });

  it('keeps object state fields during installation and replacement', () => {
    disposeGuard();
    browser.history.replaceState({ draft: 'saved' }, '');
    disposeGuard = guard.installNavigationGuard();

    expect(browser.history.state).toEqual({ draft: 'saved', taprootNavigationPosition: 0 });

    browser.history.replaceState({ draft: 'updated' }, '');

    expect(browser.history.state).toEqual({ draft: 'updated', taprootNavigationPosition: 0 });
  });

  it('ignores string state fields when tracking a newly pushed entry', () => {
    const oldURL = browser.location.href;
    browser.history.pushState('draft', '', '#/assets');

    browser.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: browser.location.href }));

    expect(browser.history.state).toEqual({ taprootNavigationPosition: 1 });
  });

  it('preserves previous entries when Back is cancelled', async () => {
    browser.navigate('#/assets');
    const routerListener = vi.fn();
    browser.addEventListener('hashchange', routerListener);
    guard.setNavigationBlocker(() => true, 'Unsaved changes');

    browser.history.go(-1);
    await vi.waitFor(() => expect(browser.confirm).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(new URL(browser.location.href).hash).toBe('#/assets'));

    expect(routerListener).not.toHaveBeenCalled();
    expect(browser.entries.map((entry) => new URL(entry.url).hash)).toEqual(['#/', '#/assets']);
    guard.clearNavigationBlocker();

    await traverse(-1, '#/');
    await traverse(1, '#/assets');
  });

  it('preserves forward entries when Forward is cancelled', async () => {
    browser.navigate('#/assets');
    browser.navigate('#/settings');
    await traverse(-1, '#/assets');
    guard.setNavigationBlocker(() => true, 'Unsaved changes');

    browser.history.go(1);
    await vi.waitFor(() => expect(browser.confirm).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(new URL(browser.location.href).hash).toBe('#/assets'));
    guard.clearNavigationBlocker();

    await traverse(1, '#/settings');
    await traverse(-1, '#/assets');
  });

  it('returns to the draft after cancelling a newly pushed route', async () => {
    browser.navigate('#/assets');
    guard.setNavigationBlocker(() => true, 'Unsaved changes');

    browser.navigate('#/settings');
    await vi.waitFor(() => expect(new URL(browser.location.href).hash).toBe('#/assets'));
    guard.clearNavigationBlocker();

    await traverse(-1, '#/');
  });

  it('preserves positions during route normalization', async () => {
    browser.navigate('#/Assets');
    browser.history.replaceState(null, '', '#/assets');
    guard.setNavigationBlocker(() => true, 'Unsaved changes');

    browser.history.go(-1);
    await vi.waitFor(() => expect(browser.confirm).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(new URL(browser.location.href).hash).toBe('#/assets'));
    guard.clearNavigationBlocker();

    await traverse(-1, '#/');
  });

  it('restores the position after a multi-entry traversal', async () => {
    browser.navigate('#/settings');
    browser.navigate('#/assets');
    guard.setNavigationBlocker(() => true, 'Unsaved changes');

    browser.history.go(-2);
    await vi.waitFor(() => expect(browser.confirm).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(new URL(browser.location.href).hash).toBe('#/assets'));
    guard.clearNavigationBlocker();

    await traverse(-2, '#/');
  });

  it('allows confirmed navigation without prompting again', () => {
    browser.navigate('#/assets');
    browser.confirm.mockReturnValue(true);
    guard.setNavigationBlocker(() => true, 'Unsaved changes');

    browser.navigate('#/');
    browser.navigate('#/settings');

    expect(browser.confirm).toHaveBeenCalledOnce();
    expect(new URL(browser.location.href).hash).toBe('#/settings');
  });

  it('asks before unloading with unsaved changes', () => {
    guard.setNavigationBlocker(() => true, 'Unsaved changes');
    const event = new Event('beforeunload', { cancelable: true });

    browser.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  it('reports pushed entries and history traversals distinctly', async () => {
    expect(guard.navigationKind()).toBe('push');

    browser.navigate('#/assets');
    expect(guard.navigationKind()).toBe('push');

    await traverse(-1, '#/');
    expect(guard.navigationKind()).toBe('pop');
  });

  it('keeps a cancelled navigation from changing the reported kind', async () => {
    browser.navigate('#/assets');
    guard.setNavigationBlocker(() => true, 'Unsaved changes');

    browser.navigate('#/settings');
    await vi.waitFor(() => expect(new URL(browser.location.href).hash).toBe('#/assets'));

    expect(guard.navigationKind()).toBe('push');
  });
});
