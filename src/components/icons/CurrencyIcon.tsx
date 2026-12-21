import { fiatCurrencyCodeToRegionCode } from '../../preferences/homeRegion';
import { Flag } from './Flag';
import { CryptoIcon } from './CryptoIcon';

/** Fiat currencies use a regional flag; cryptocurrencies and custom codes use a token icon. */
export function CurrencyIcon({ code, class: className }: { code: string; class?: string }) {
  const regionCode = fiatCurrencyCodeToRegionCode(code);
  return regionCode ? <Flag code={regionCode} class={className} /> : <CryptoIcon code={code} class={className} />;
}
