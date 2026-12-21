import type { Asset } from '../models/asset';
import type { BuiltinFiatCurrency } from '../models/assetCurrency';
import { institutionKey } from '../models/institution';
import { institutionDisplayName } from '../models/institutionCatalog';
import { messages, type Language } from '../i18n/i18n';
import { hidesFiatDecimals } from '../preferences/fiatDecimals';
import { currencyAmount, formatCurrencyAmount } from './currencyTotal';
import { formatSharePercent } from './assetTypeSummary';

export function accountKey(asset: Asset): string {
  return JSON.stringify([asset.institution ? institutionKey(asset.institution) : '', asset.accountName ?? '']);
}

export function groupAssetsByAccount(
  assets: readonly Asset[],
  rates: Readonly<Record<string, string>> | undefined,
  currency: BuiltinFiatCurrency,
  language: Language,
  showFiatDecimals = true
) {
  const grouped = new Map<string, Asset[]>();
  for (const asset of assets) {
    const key = accountKey(asset);
    const group = grouped.get(key);
    if (group) {
      group.push(asset);
    } else {
      grouped.set(key, [asset]);
    }
  }
  const total = currencyAmount(assets, rates, currency);
  return [...grouped]
    .map(([id, group]) => {
      const institution = group[0].institution;
      const exact = currencyAmount(group, rates, currency);
      return {
        id,
        assets: group,
        label: [
          group[0].accountName || messages[language].none,
          institution ? `${institutionDisplayName(institution, language)} · ${institution.regionCode}` : '',
        ]
          .filter(Boolean)
          .join(' · '),
        amount: exact ? formatCurrencyAmount(hidesFiatDecimals(currency, showFiatDecimals) ? { ...exact, scale: 0 } : exact) : null,
        percent: exact && total ? formatSharePercent(exact, total, language) : '',
      };
    })
    .sort((left, right) => left.label.localeCompare(right.label, language) || left.id.localeCompare(right.id));
}
