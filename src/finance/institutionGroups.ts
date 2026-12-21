import type { Asset } from '../models/asset';
import type { BuiltinFiatCurrency } from '../models/assetCurrency';
import { institutionKey } from '../models/institution';
import { institutionDisplayName } from '../models/institutionCatalog';
import { messages, type Language } from '../i18n/i18n';
import { hidesFiatDecimals } from '../preferences/fiatDecimals';
import { currencyAmount, formatCurrencyAmount } from './currencyTotal';
import { formatSharePercent } from './assetTypeSummary';

export function groupAssetsByInstitution(
  assets: readonly Asset[],
  rates: Readonly<Record<string, string>> | undefined,
  currency: BuiltinFiatCurrency,
  language: Language,
  showFiatDecimals = true
) {
  const grouped = new Map<string, Asset[]>();
  for (const asset of assets) {
    const key = asset.institution ? institutionKey(asset.institution) : '';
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
        label: institution ? `${institutionDisplayName(institution, language)} · ${institution.regionCode}` : messages[language].none,
        amount: exact ? formatCurrencyAmount(hidesFiatDecimals(currency, showFiatDecimals) ? { ...exact, scale: 0 } : exact) : null,
        percent: exact && total ? formatSharePercent(exact, total, language) : '',
      };
    })
    .sort((left, right) => left.label.localeCompare(right.label, language) || left.id.localeCompare(right.id));
}
