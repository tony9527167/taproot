import { useCallback, useEffect, useRef } from 'preact/hooks';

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
 * Returns a callback lazy views invoke once their page heading is mounted.
 */
export function useRoutePresentation(route: AppRoute, activeView: AppRoute = route): () => void {
  const renderedRoute = useRef<AppRoute | null>(null);
  const renderedView = useRef<AppRoute | null>(null);
  const pendingNavigation = useRef<PendingNavigation | null>(null);
  const suppressScrollTracking = useRef(false);
  const pendingHeadingFocus = useRef(false);
  const pendingScrollPosition = useRef<{ route: AppRoute; position: number } | null>(null);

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
    const pendingRestore = pendingScrollPosition.current;
    const leavingPendingRoute = renderedRoute.current !== route && pendingRestore?.route === renderedRoute.current;
    pendingNavigation.current = {
      isInitial: false,
      previousRoute: renderedRoute.current,
      previousView: renderedView.current,
      // A pending restoration means the current scrollY may already be clamped
      // by the loading placeholder; keep the preserved position instead.
      outgoingScrollY: renderedRoute.current !== route && !leavingPendingRoute ? window.scrollY : null,
    };

    if (leavingPendingRoute) {
      pendingScrollPosition.current = null;
    }
  }

  renderedRoute.current = route;
  renderedView.current = activeView;

  useEffect(() => {
    const onScroll = () => {
      if (!suppressScrollTracking.current && !pendingScrollPosition.current && renderedRoute.current) {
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
      pendingHeadingFocus.current = false;
      pendingScrollPosition.current = null;
      suppressScrollTracking.current = false;
      return;
    }

    if (navigation.previousRoute && navigation.outgoingScrollY !== null) {
      rememberScroll(navigation.previousRoute, navigation.outgoingScrollY);
    }

    if (navigationKind() === 'push') {
      window.scrollTo(0, 0);
      pendingHeadingFocus.current = false;
      pendingScrollPosition.current = null;

      const movedBetweenViews = navigation.previousView !== activeView;
      if (movedBetweenViews && !document.querySelector('dialog[open]')) {
        const heading = document.querySelector<HTMLElement>('[data-page-heading]');
        if (heading) {
          heading.focus({ preventScroll: true });
        } else {
          // Lazy views may not have rendered their heading yet.
          pendingHeadingFocus.current = true;
        }
      }
    } else {
      pendingHeadingFocus.current = false;
      const target = scrollPositionFor(route);
      // Lazy views can be too short until their component renders. Keep the
      // target authoritative and ignore scroll events until it is applied.
      pendingScrollPosition.current = document.querySelector('[data-async-pending]') ? { route, position: target } : null;
      window.scrollTo(0, target);
    }

    suppressScrollTracking.current = false;
  }, [route, activeView]);

  return useCallback(() => {
    const pendingScroll = pendingScrollPosition.current;
    if (pendingScroll !== null) {
      pendingScrollPosition.current = null;
      if (pendingScroll.route === renderedRoute.current) {
        window.scrollTo(0, pendingScroll.position);
      }
    }

    if (!pendingHeadingFocus.current) {
      return;
    }
    pendingHeadingFocus.current = false;
    if (!document.querySelector('dialog[open]')) {
      document.querySelector<HTMLElement>('[data-page-heading]')?.focus({ preventScroll: true });
    }
  }, []);
}
