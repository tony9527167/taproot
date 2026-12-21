import { groupAmountDigits } from '../../preferences/fiatDecimals';
import { summarizeAssetsByType } from '../../finance/assetTypeSummary';
import { useLanguage } from '../../i18n/language';
import type { Asset } from '../../models/asset';
import type { BuiltinFiatCurrency } from '../../models/assetCurrency';
import type { CustomAssetType } from '../../models/customAssetType';

export function AssetSummaryCard({
  assets,
  rates,
  currency,
  customAssetTypes,
}: {
  assets: readonly Asset[];
  rates?: Readonly<Record<string, string>>;
  currency: BuiltinFiatCurrency;
  customAssetTypes: readonly CustomAssetType[];
}) {
  const { t, language, showFiatDecimals = true } = useLanguage();
  const rows = summarizeAssetsByType(assets, rates, currency, language, customAssetTypes, showFiatDecimals);

  return (
    <section class="mt-6 card border border-base-300 bg-base-200" aria-labelledby="summary-title">
      <div class="card-body">
        <h3 class="text-lg font-semibold" id="summary-title">
          {t.summary}
        </h3>
        {rows.length === 0 ? (
          <p class="text-base-content/65">{t.noAssets}</p>
        ) : (
          <dl class="divide-y divide-base-300">
            {rows.map((row) => (
              <div key={row.type} class="flex flex-wrap items-center justify-between gap-3 py-3">
                <dt class="font-medium">
                  {row.name} <span class="text-sm text-base-content/65">{row.percent}</span>
                </dt>
                <dd class="font-semibold tabular-nums break-all">
                  {row.amount === null ? t.totalUnavailable : `${groupAmountDigits(row.amount)} ${currency}`}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
