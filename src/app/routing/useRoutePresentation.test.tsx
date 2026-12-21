// @vitest-environment happy-dom
import { render } from 'preact';
import { useLayoutEffect } from 'preact/hooks';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { routes, type AppRoute } from './routing';

vi.mock('./navigationGuard', () => ({ navigationKind: vi.fn(() => 'push') }));

import { navigationKind } from './navigationGuard';
import { clearScrollPositions, rememberScroll, scrollPositionFor, useRoutePresentation } from './useRoutePresentation';

interface Location {
  route: AppRoute;
  view: AppRoute;
}

let container: HTMLDivElement;
let heading: HTMLHeadingElement;
let other: HTMLButtonElement;
let current: Location = { route: routes.overview, view: routes.overview };
let clampOnRoute: AppRoute | null = null;
let notifyPageReady = () => {};

/** Simulates the browser clamping scrollY after a shorter page has rendered. */
function ClampAfterRender() {
  useLayoutEffect(() => {
    if (clampOnRoute === current.route) {
      Object.defineProperty(window, 'scrollY', { configurable: true, writable: true, value: 0 });
      window.dispatchEvent(new Event('scroll'));
    }
  }, [current.route]);

  return null;
}

function Probe() {
  notifyPageReady = useRoutePresentation(current.route, current.view);
  return <ClampAfterRender />;
}

function mount() {
  act(() => render(<Probe />, container));
}

function changeLocation(location: Location) {
  current = location;
  act(() => render(<Probe />, container));
}

function setScroll(position: number) {
  Object.defineProperty(window, 'scrollY', { configurable: true, writable: true, value: position });
}

beforeEach(() => {
  clearScrollPositions();
  clampOnRoute = null;
  current = { route: routes.overview, view: routes.overview };
  container = document.createElement('div');
  document.body.append(container);
  heading = document.createElement('h2');
  heading.dataset.pageHeading = 'true';
  heading.tabIndex = -1;
  other = document.createElement('button');
  container.append(heading, other);
  vi.mocked(navigationKind).mockReturnValue('push');
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  setScroll(0);
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
  vi.restoreAllMocks();
});

it('scrolls to top on forward navigation and focuses the new page heading', () => {
  mount();
  other.focus();

  setScroll(480);
  changeLocation({ route: routes.assets, view: routes.assets });

  expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  expect(document.activeElement).toBe(heading);
});

it('does not move focus on the first render', () => {
  mount();

  expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  expect(document.activeElement).not.toBe(heading);
});

it('focuses a page heading that lazy rendering adds after navigation', () => {
  mount();
  other.focus();
  heading.remove();

  changeLocation({ route: routes.assets, view: routes.assets });

  expect(document.activeElement).toBe(other);

  container.append(heading);
  notifyPageReady();

  expect(document.activeElement).toBe(heading);
});

it('does not focus a lazily added heading after the initial render', () => {
  heading.remove();
  mount();

  container.append(heading);
  notifyPageReady();

  expect(document.activeElement).not.toBe(heading);
});

it('restores the saved scroll position after a lazy view becomes ready', () => {
  rememberScroll(routes.settings, 260);
  mount();
  vi.mocked(navigationKind).mockReturnValue('pop');

  const pendingView = document.createElement('p');
  pendingView.dataset.asyncPending = 'true';
  container.append(pendingView);
  heading.remove();

  changeLocation({ route: routes.settings, view: routes.settings });

  expect(window.scrollTo).toHaveBeenLastCalledWith(0, 260);
  expect(window.scrollTo).toHaveBeenCalledTimes(2);

  pendingView.remove();
  container.append(heading);
  notifyPageReady();

  expect(window.scrollTo).toHaveBeenLastCalledWith(0, 260);
  expect(window.scrollTo).toHaveBeenCalledTimes(3);
});

it('keeps a pending restoration when the loading placeholder clamps and the user leaves', () => {
  rememberScroll(routes.settings, 260);
  mount();
  vi.mocked(navigationKind).mockReturnValue('pop');

  const pendingView = document.createElement('p');
  pendingView.dataset.asyncPending = 'true';
  container.append(pendingView);

  changeLocation({ route: routes.settings, view: routes.settings });
  expect(window.scrollTo).toHaveBeenLastCalledWith(0, 260);

  // The short loading placeholder clamps the page and fires a scroll event.
  setScroll(0);
  window.dispatchEvent(new Event('scroll'));
  expect(scrollPositionFor(routes.settings)).toBe(260);

  // Leaving before the lazy view is ready must not overwrite the saved position.
  pendingView.remove();
  changeLocation({ route: routes.overview, view: routes.overview });
  expect(scrollPositionFor(routes.settings)).toBe(260);

  changeLocation({ route: routes.settings, view: routes.settings });
  expect(window.scrollTo).toHaveBeenLastCalledWith(0, 260);
});

it('restores the saved scroll position on history traversal without moving focus', () => {
  mount();
  changeLocation({ route: routes.assets, view: routes.assets });
  other.focus();

  setScroll(720);
  window.dispatchEvent(new Event('scroll'));

  vi.mocked(navigationKind).mockReturnValue('pop');
  changeLocation({ route: routes.overview, view: routes.overview });
  changeLocation({ route: routes.assets, view: routes.assets });

  expect(window.scrollTo).toHaveBeenLastCalledWith(0, 720);
  expect(document.activeElement).toBe(other);
});

it('keeps positions per route and defaults to top for an unseen route', () => {
  rememberScroll(routes.assets, 300);
  vi.mocked(navigationKind).mockReturnValue('pop');

  mount();
  changeLocation({ route: routes.assets, view: routes.assets });

  expect(window.scrollTo).toHaveBeenLastCalledWith(0, 300);

  vi.mocked(navigationKind).mockReturnValue('push');
  changeLocation({ route: routes.settings, view: routes.settings });

  expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0);
});

it('captures the outgoing position before a shorter destination clamps scrollY', () => {
  mount();
  changeLocation({ route: routes.assets, view: routes.assets });

  setScroll(720);
  window.dispatchEvent(new Event('scroll'));

  clampOnRoute = routes.overview;
  changeLocation({ route: routes.overview, view: routes.overview });

  expect(window.scrollY).toBe(0);
  expect(scrollPositionFor(routes.assets)).toBe(720);
  expect(scrollPositionFor(routes.overview)).toBe(0);

  clampOnRoute = null;
  vi.mocked(navigationKind).mockReturnValue('pop');
  changeLocation({ route: routes.assets, view: routes.assets });

  expect(window.scrollTo).toHaveBeenLastCalledWith(0, 720);
});

it('restores settings subpage scroll without taking over settings focus behavior', () => {
  mount();
  changeLocation({ route: routes.settings, view: routes.settings });
  other.focus();

  changeLocation({ route: routes.institutions, view: routes.settings });

  expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0);
  expect(document.activeElement).toBe(other);

  setScroll(360);
  window.dispatchEvent(new Event('scroll'));

  vi.mocked(navigationKind).mockReturnValue('pop');
  changeLocation({ route: routes.settings, view: routes.settings });
  changeLocation({ route: routes.institutions, view: routes.settings });

  expect(window.scrollTo).toHaveBeenLastCalledWith(0, 360);
  expect(document.activeElement).toBe(other);
});
