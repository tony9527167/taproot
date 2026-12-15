import { formatDate } from '../dateFormat';
import type { Snapshot } from '../models/snapshot';
import { HistoryCard } from '../components/HistoryCard';
import type { Asset } from '../models/asset';
import type { BuiltinAssetCurrency } from '../models/assetCurrency';
import { formatCurrencyTotal } from '../finance/currencyTotal';
import { useLanguage } from '../language';
import { exchangeRateDate } from '../finance/exchange-rates';
import { defaultCurrency } from '../configs';

export function OverviewView({
  assets,
  onAddAsset,
  snapshots = [],
  saving = false,
  onCapture,
  rates,
  customRateCodes = [],
  primaryCurrency = defaultCurrency,
}: {
  assets: readonly Asset[];
  snapshots?: readonly Snapshot[];
  saving?: boolean;
  onCapture?: (snapshot: Snapshot) => Promise<boolean>;
  onAddAsset: () => void;
  rates?: Readonly<Record<string, string>>;
  customRateCodes?: readonly string[];
  primaryCurrency?: BuiltinAssetCurrency;
}) {
  const { t, dateFormat, showFiatDecimals = true } = useLanguage();
  const total = formatCurrencyTotal(assets, rates, primaryCurrency);
  const displayTotal = formatCurrencyTotal(assets, rates, primaryCurrency, showFiatDecimals);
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
                {displayTotal} <span class="text-xl text-base-content/65">{primaryCurrency}</span>
              </>
            )}
          </p>
          {converted && (
            <p class="text-sm text-base-content/65">
              {customRatesApplied && <span>{t.customRatesApplied} </span>}
              {t.exchangeRateSnapshot} <time dateTime={exchangeRateDate}>{formatDate(exchangeRateDate, dateFormat)}</time>
            </p>
          )}
        </div>
      </section>
      {onCapture && <HistoryCard snapshots={snapshots} currency={primaryCurrency} total={total} saving={saving} onCapture={onCapture} />}
    </>
  );
}
