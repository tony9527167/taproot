import { builtinCurrencies } from '../../models/currency';
import { currencyFlagCode } from '../../homeRegion';
import { Flag } from './Flag';
import { CryptoIcon } from './CryptoIcon';

/** Fiat currencies use a regional flag; cryptocurrencies and custom codes use a token icon. */
export function CurrencyIcon({ code, class: className }: { code: string; class?: string }) {
  const fiat = builtinCurrencies.find((currency) => currency === code);
  return fiat ? <Flag code={currencyFlagCode(fiat)} class={className} /> : <CryptoIcon code={code} class={className} />;
}
