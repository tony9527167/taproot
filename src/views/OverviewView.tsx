import { groupAssetsByCurrency } from '../finance/currencyGroups';
import { summarizeAssetsByType } from '../finance/assetTypeSummary';
import type { Asset } from '../models/asset';
import type { BuiltinAssetCurrency } from '../models/assetCurrency';
import type { CustomAssetType } from '../models/customAssetType';
import { formatCurrencyTotal } from '../finance/currencyTotal';
import { useLanguage } from '../language';
import { exchangeRateDate } from '../finance/exchange-rates';
import { defaultCurrency } from '../configs';

export function OverviewView({
  assets,
  onAddAsset,
  rates,
  customRateCodes = [],
  primaryCurrency = defaultCurrency,
  customAssetTypes = [],
}: {
  assets: readonly Asset[];
  onAddAsset: () => void;
  rates?: Readonly<Record<string, string>>;
  customRateCodes?: readonly string[];
  primaryCurrency?: BuiltinAssetCurrency;
  customAssetTypes?: readonly CustomAssetType[];
}) {
  const { t, language = 'en' } = useLanguage();
  const total = formatCurrencyTotal(assets, rates, primaryCurrency);
  const typeRows = summarizeAssetsByType(assets, rates, primaryCurrency, language, customAssetTypes);
  const groups = groupAssetsByCurrency(assets);
  const converted = assets.some((asset) => asset.currency !== primaryCurrency);
  const customRatesApplied = customRateCodes.some((code) => code === primaryCurrency || assets.some((asset) => asset.currency === code));

  return (
    <>
      <header class="page-header">
        <div>
          <h2>{t.overview}</h2>
        </div>

        <button class="btn btn-primary" type="button" onClick={onAddAsset}>
          + {t.add}
        </button>
      </header>

      <section class="card bg-base-200 border border-base-300">
        <div class="card-body">
          <p class="text-base-content/65">{t.totalNetWorth}</p>
          <p class="net-worth-value font-bold">
            {total === null ? (
              t.totalUnavailable
            ) : (
              <>
                {total} <span class="text-xl text-base-content/65">{primaryCurrency}</span>
              </>
            )}
          </p>
          {converted && (
            <p class="text-sm text-base-content/65">
              {customRatesApplied && <span>{t.customRatesApplied} </span>}
              {t.exchangeRateSnapshot} <time dateTime={exchangeRateDate}>{exchangeRateDate}</time>
            </p>
          )}
        </div>
      </section>
      {typeRows && typeRows.length > 0 && (
        <section class="mt-6" aria-labelledby="type-summary-title">
          <h3 id="type-summary-title" class="mb-3 text-lg font-semibold">
            {t.byType}
          </h3>
          <div class="overflow-x-auto rounded-box border border-base-300 bg-base-200">
            <table class="table">
              <thead>
                <tr>
                  <th scope="col">{t.assetType}</th>
                  <th scope="col" class="text-right">
                    {t.share}
                  </th>
                  <th scope="col" class="text-right">
                    {t.assetValue}
                  </th>
                </tr>
              </thead>
              <tbody>
                {typeRows.map((row) => (
                  <tr key={row.type}>
                    <th scope="row">{row.name}</th>
                    <td class="text-right tabular-nums">{row.percent}</td>
                    <td class="text-right tabular-nums">
                      {row.amount} <span class="text-base-content/65">{primaryCurrency}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {groups.length > 0 && (
        <section class="mt-6" aria-labelledby="currency-summary-title">
          <h3 id="currency-summary-title" class="mb-3 text-lg font-semibold">
            {t.byCurrency}
          </h3>
          <div class="overflow-x-auto rounded-box border border-base-300 bg-base-200">
            <table class="table">
              <thead>
                <tr>
                  <th scope="col">{t.currency}</th>
                  <th scope="col" class="text-right">
                    {t.assetCount}
                  </th>
                  <th scope="col" class="text-right">
                    {t.subtotal}
                  </th>
                </tr>
              </thead>
              <tbody>
                {groups.map((group) => (
                  <tr key={group.currency}>
                    <th scope="row">{group.currency}</th>
                    <td class="text-right tabular-nums">{group.assets.length}</td>
                    <td class="text-right tabular-nums">{group.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
