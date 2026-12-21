import { hidesFiatDecimals } from '../preferences/fiatDecimals';
import type { Asset } from '../models/asset';
import type { AssetType } from '../models/assetType';
import type { BuiltinFiatCurrency } from '../models/assetCurrency';
import type { CustomAssetType } from '../models/customAssetType';
import { assetTypeName } from '../models/assetMetadata';
import type { Language } from '../i18n/i18n';
import { currencyAmount, formatCurrencyAmount, type ExactCurrencyAmount } from './currencyTotal';
import { exchangeRates } from './exchange-rates';

export interface AssetTypeSummaryRow {
  type: AssetType;
  name: string;
  assets: Asset[];
  amount: string | null;
  percent: string;
}

/** Floor to whole percent and show <1% for tiny positive shares. */
export function formatSharePercent(amount: ExactCurrencyAmount, total: ExactCurrencyAmount, language: Language = 'en'): string {
  if (amount.numerator <= 0n || total.numerator <= 0n) {
    return '0%';
  }

  const left = amount.numerator * total.denominator;
  const right = total.numerator * amount.denominator;
  if (left >= right) {
    return '100%';
  }

  const floored = (left * 100n) / right;
  if (floored === 0n) {
    return '<1%';
  }
  return `${new Intl.NumberFormat(language).format(Number(floored))}%`;
}

function compareAmounts(left: ExactCurrencyAmount, right: ExactCurrencyAmount): number {
  const lhs = left.numerator * right.denominator;
  const rhs = right.numerator * left.denominator;
  if (lhs > rhs) {
    return -1;
  }
  if (lhs < rhs) {
    return 1;
  }
  return 0;
}

export function summarizeAssetsByType(
  assets: readonly Asset[],
  rates: Readonly<Record<string, string>> = exchangeRates,
  currency: BuiltinFiatCurrency = 'USD',
  language: Language = 'en',
  customTypes: readonly CustomAssetType[] = [],
  showFiatDecimals = true
): AssetTypeSummaryRow[] {
  const total = currencyAmount(assets, rates, currency);

  const grouped = new Map<AssetType, Asset[]>();
  for (const asset of assets) {
    const group = grouped.get(asset.type);
    if (group) {
      group.push(asset);
    } else {
      grouped.set(asset.type, [asset]);
    }
  }

  const rows: (AssetTypeSummaryRow & { exact: ExactCurrencyAmount | null })[] = [];
  for (const [type, group] of grouped) {
    const exact = currencyAmount(group, rates, currency);

    rows.push({
      type,
      name: assetTypeName(type, language, customTypes),
      assets: group,
      amount: exact ? formatCurrencyAmount(hidesFiatDecimals(currency, showFiatDecimals) ? { ...exact, scale: 0 } : exact) : null,
      percent: exact && total ? formatSharePercent(exact, total, language) : '',
      exact,
    });
  }

  return rows
    .sort(
      (left, right) =>
        (left.exact && right.exact ? compareAmounts(left.exact, right.exact) : Number(!!right.exact) - Number(!!left.exact)) ||
        left.name.localeCompare(right.name, language)
    )
    .map(({ type, name, assets, amount, percent }) => ({ type, name, assets, amount, percent }));
}
