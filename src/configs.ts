import { AssetCurrencyUSD } from './models/assetCurrency';

export { appName } from './brand';
export const defaultCurrency = AssetCurrencyUSD;
export const sourceCodeUrl = 'https://github.com/tony9527167/taproot';

/**
 * First-launch defaults for preferences that are persisted once the user
 * changes them. Update these values to control the defaults for every new
 * installation; existing saved preferences always take precedence.
 */
export const globalOptions = {
  useFiatDecimals: false,
  useOnlineMetadata: false,
  autoSnapshot: true,
} as const;
