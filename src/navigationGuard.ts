interface NavigationBlocker {
  shouldBlock: () => boolean;
  message: string;
}

const historyPositionKey = 'taprootNavigationPosition';
let blocker: NavigationBlocker | null = null;
let disposeNavigationGuard: (() => void) | null = null;
let currentPosition = 0;
let restoringPosition: number | null = null;

function historyStateFields(state: unknown): object {
  return typeof state === 'object' && state !== null ? state : {};
}

function historyPosition(): number | null {
  const state: unknown = window.history.state;

  if (typeof state !== 'object' || state === null || !(historyPositionKey in state)) {
    return null;
  }

  const position: unknown = state[historyPositionKey];

  return typeof position === 'number' && Number.isSafeInteger(position) ? position : null;
}

function onHashChange(event: Event) {
  if (!(event instanceof HashChangeEvent)) {
    return;
  }

  let nextPosition = historyPosition();

  if (nextPosition === null) {
    nextPosition = currentPosition + 1;
    // Native hash links and the router create entries without a position.
    window.history.replaceState({ ...historyStateFields(window.history.state), [historyPositionKey]: nextPosition }, '');
  }

  if (restoringPosition !== null) {
    event.stopImmediatePropagation();

    if (nextPosition === restoringPosition) {
      currentPosition = nextPosition;
      restoringPosition = null;
    }

    return;
  }

  if (nextPosition !== currentPosition && blocker?.shouldBlock()) {
    if (!window.confirm(blocker.message)) {
      event.stopImmediatePropagation();
      restoringPosition = currentPosition;
      window.history.go(currentPosition - nextPosition);
      return;
    }

    blocker = null;
  }

  currentPosition = nextPosition;
}

function onBeforeUnload(event: BeforeUnloadEvent) {
  if (!blocker?.shouldBlock()) {
    return;
  }

  event.preventDefault();
  event.returnValue = '';
}

/** Install before the router subscribes so rejected navigation never reaches it. */
export function installNavigationGuard() {
  if (disposeNavigationGuard) {
    return disposeNavigationGuard;
  }

  currentPosition = historyPosition() ?? 0;
  const history = window.history;
  const replaceState = history.replaceState;

  // Route normalization must retain the position of the entry it replaces.
  window.history.replaceState = (state: unknown, unused: string, url?: string | URL | null) => {
    const position = historyPosition() ?? currentPosition;
    const fields = historyStateFields(state);

    replaceState.call(history, { [historyPositionKey]: position, ...fields }, unused, url);
  };

  replaceState.call(history, { ...historyStateFields(history.state), [historyPositionKey]: currentPosition }, '');
  window.addEventListener('hashchange', onHashChange, true);
  window.addEventListener('beforeunload', onBeforeUnload);

  const dispose = () => {
    if (disposeNavigationGuard !== dispose) {
      return;
    }

    window.removeEventListener('hashchange', onHashChange, true);
    window.removeEventListener('beforeunload', onBeforeUnload);
    history.replaceState = replaceState;
    blocker = null;
    restoringPosition = null;
    disposeNavigationGuard = null;
  };

  disposeNavigationGuard = dispose;

  return dispose;
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => disposeNavigationGuard?.());
}

export function setNavigationBlocker(shouldBlock: () => boolean, message: string) {
  blocker = { shouldBlock, message };
}

export function clearNavigationBlocker() {
  blocker = null;
}
