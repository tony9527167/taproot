import { useEffect, useRef } from 'preact/hooks';
import { navigationKind } from './navigationGuard';
import type { AppRoute } from './routing';

/** In-memory scroll positions keyed by route; reset on page reload. */
const scrollPositions = new Map<AppRoute, number>();

export function rememberScroll(route: AppRoute, position: number): void {
  scrollPositions.set(route, position);
}

export function scrollPositionFor(route: AppRoute): number {
  return scrollPositions.get(route) ?? 0;
}

export function clearScrollPositions(): void {
  scrollPositions.clear();
}

interface PendingNavigation {
  isInitial: boolean;
  previousRoute: AppRoute | null;
  previousView: AppRoute | null;
  outgoingScrollY: number | null;
}

/**
 * Keeps per-route scroll positions and applies the navigation strategy:
 * forward navigation scrolls to top and moves focus to the page heading when
 * the main view changes; browser back/forward restores the saved scroll position
 * and leaves focus alone (settings sub-pages keep their own restore-focus behavior).
 */
export function useRoutePresentation(route: AppRoute, activeView: AppRoute = route): void {
  const renderedRoute = useRef<AppRoute | null>(null);
  const renderedView = useRef<AppRoute | null>(null);
  const pendingNavigation = useRef<PendingNavigation | null>(null);
  const suppressScrollTracking = useRef(false);

  // Capture during render, while the outgoing content is still mounted. Effects
  // run after the destination has rendered, when the browser may already have
  // clamped scrollY to fit a shorter page.
  if (renderedRoute.current === null) {
    pendingNavigation.current = {
      isInitial: true,
      previousRoute: null,
      previousView: null,
      outgoingScrollY: null,
    };
  } else if (renderedRoute.current !== route || renderedView.current !== activeView) {
    suppressScrollTracking.current = true;
    pendingNavigation.current = {
      isInitial: false,
      previousRoute: renderedRoute.current,
      previousView: renderedView.current,
      outgoingScrollY: renderedRoute.current !== route ? window.scrollY : null,
    };
  }

  renderedRoute.current = route;
  renderedView.current = activeView;

  useEffect(() => {
    const onScroll = () => {
      if (!suppressScrollTracking.current && renderedRoute.current) {
        rememberScroll(renderedRoute.current, window.scrollY);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const navigation = pendingNavigation.current;
    pendingNavigation.current = null;

    if (!navigation) {
      suppressScrollTracking.current = false;
      return;
    }

    if (navigation.isInitial) {
      window.scrollTo(0, 0);
      suppressScrollTracking.current = false;
      return;
    }

    if (navigation.previousRoute && navigation.outgoingScrollY !== null) {
      rememberScroll(navigation.previousRoute, navigation.outgoingScrollY);
    }

    if (navigationKind() === 'push') {
      window.scrollTo(0, 0);

      const movedBetweenViews = navigation.previousView !== activeView;
      if (movedBetweenViews && !document.querySelector('dialog[open]')) {
        document.querySelector<HTMLElement>('[data-page-heading]')?.focus({ preventScroll: true });
      }
    } else {
      window.scrollTo(0, scrollPositionFor(route));
    }

    suppressScrollTracking.current = false;
  }, [route, activeView]);
}
