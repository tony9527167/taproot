import { appName } from './configs';
import type { Messages } from './i18n';
import { routes, type AppRoute } from './routing';

const titleKeys: Record<AppRoute, keyof Messages> = {
  [routes.overview]: 'overview',
  [routes.assets]: 'assets',
  [routes.settings]: 'settings',
  [routes.snapshots]: 'autoSnapshots',
  [routes.assetTypes]: 'assetTypes',
  [routes.institutions]: 'institutions',
  [routes.metadata]: 'metadata',
  [routes.onlineMetadata]: 'onlineMetadata',
  [routes.units]: 'unitTypes',
  [routes.fiat]: 'fiatCurrencies',
  [routes.cryptocurrencies]: 'cryptocurrencies',
  [routes.exchangeRates]: 'exchangeRates',
  [routes.data]: 'data',
};

export function titleKeyForRoute(route: AppRoute): keyof Messages {
  return titleKeys[route];
}

export function pageLabelForRoute(route: AppRoute, t: Messages): string {
  return t[titleKeys[route]];
}

export function formatPageTitle(label: string): string {
  return `${label} - ${appName}`;
}
