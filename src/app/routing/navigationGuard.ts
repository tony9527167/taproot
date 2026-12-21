interface NavigationBlocker {
  shouldBlock: () => boolean;
  message: string;
}

export type NavigationKind = 'push' | 'pop';

const historyPositionKey = 'taprootNavigationPosition';
let blocker: NavigationBlocker | null = null;
let disposeNavigationGuard: (() => void) | null = null;
let currentPosition = 0;
let restoringPosition: number | null = null;
let lastNavigationKind: NavigationKind = 'push';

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

  const existingPosition = historyPosition();
  let nextPosition = existingPosition;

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

  // A brand-new history entry is a forward navigation; revisiting an existing
  // position is browser back/forward traversal. Restores are filtered above.
  if (existingPosition === null && nextPosition !== currentPosition) {
    lastNavigationKind = 'push';
  } else if (existingPosition !== null && nextPosition !== currentPosition) {
    lastNavigationKind = 'pop';
  }

  currentPosition = nextPosition;
}

/** Whether the most recent completed navigation pushed a new entry or traversed history. */
export function navigationKind(): NavigationKind {
  return lastNavigationKind;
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
  const previousScrollRestoration = history.scrollRestoration;

  // The app restores scroll positions itself per view on history traversal.
  history.scrollRestoration = 'manual';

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
    history.scrollRestoration = previousScrollRestoration;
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
