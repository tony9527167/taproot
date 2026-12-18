import { useEffect } from 'preact/hooks';
import { useLocation } from 'wouter-preact';

export const routes = {
  overview: '/',
  assets: '/assets',
  settings: '/settings',
  snapshots: '/settings/snapshots',
  assetTypes: '/settings/asset-types',
  institutions: '/settings/institutions',
  metadata: '/settings/metadata',
  onlineMetadata: '/settings/online-metadata',
  units: '/settings/unit-types',
  fiat: '/settings/fiat-currencies',
  cryptocurrencies: '/settings/cryptocurrencies',
  exchangeRates: '/settings/exchange-rates',
  data: '/settings/data',
} as const;

export type AppRoute = (typeof routes)[keyof typeof routes];

export function resolveRoute(path: string): AppRoute {
  const normalized = path.toLowerCase().replace(/\/+$/, '') || '/';

  return Object.values(routes).find((route) => route === normalized) ?? routes.overview;
}

export function useAppRoute(): readonly [AppRoute, (route: AppRoute) => void] {
  const [location, navigate] = useLocation();
  const route = resolveRoute(location);

  useEffect(() => {
    if (location !== route) {
      navigate(route, { replace: true });
    }
  }, [location, route, navigate]);

  return [route, navigate];
}
