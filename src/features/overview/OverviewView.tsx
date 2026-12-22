import { useEffect, useRef, useState } from 'preact/hooks';

import type { CurrencyOptionsProps } from '@/components/inputs/useCurrencyOptions';
import { defaultCurrency } from '@/configs';
import { formatCurrencyTotal } from '@/finance/currencyTotal';
import { useLanguage } from '@/i18n/language';
import type { Asset } from '@/models/asset';
import type { AssetCurrency } from '@/models/assetCurrency';
import type { CustomAssetType } from '@/models/customAssetType';
import type { Snapshot, SnapshotTrigger } from '@/models/snapshot';
import { useOnlineMetadata } from '@/onlineMetadata/context';
import { groupAmountDigits } from '@/preferences/fiatDecimals';
import { AssetSummaryCard } from './AssetSummaryCard';
import { HistoryCard } from './HistoryCard';
import { PrimaryCurrencyDialog } from './PrimaryCurrencyDialog';

export function OverviewView({
  assets,
  fiatCurrencies,
  cryptocurrencies,
  onAddAsset,
  onVisit,
  snapshots = [],
  saving = false,
  onCapture,
  rates,
  customRateCodes = [],
  primaryCurrency = defaultCurrency,
  onPrimaryCurrencyChange,
  customAssetTypes = [],
}: CurrencyOptionsProps & {
  assets: readonly Asset[];
  customAssetTypes?: readonly CustomAssetType[];
  snapshots?: readonly Snapshot[];
  saving?: boolean;
  onCapture?: (snapshot: Snapshot) => Promise<boolean>;
  onAddAsset: () => void;
  onVisit?: (trigger: SnapshotTrigger) => void;
  customRateCodes?: readonly string[];
  primaryCurrency?: AssetCurrency;
  onPrimaryCurrencyChange?: (currency: AssetCurrency) => void;
}) {
  const visit = useRef(onVisit);
  visit.current = onVisit;
  const [editingCurrency, setEditingCurrency] = useState(false);
  const previousCurrency = useRef<string | undefined>(undefined);
  useEffect(() => {
    visit.current?.(previousCurrency.current && previousCurrency.current !== primaryCurrency ? 'primaryCurrencyChanged' : 'netWorthViewAppeared');
    previousCurrency.current = primaryCurrency;
  }, [primaryCurrency]);
  const { t, showFiatDecimals = true } = useLanguage();
  const online = useOnlineMetadata();
  const onlineRatesApplied = Object.keys(online.rates).some(
    (code) => !customRateCodes.includes(code) && (code === primaryCurrency || assets.some((asset) => asset.currency === code))
  );
  const total = formatCurrencyTotal(assets, rates, primaryCurrency);
  const displayTotal = formatCurrencyTotal(assets, rates, primaryCurrency, showFiatDecimals);
  const converted = assets.some((asset) => asset.currency !== primaryCurrency);
  const customRatesApplied = customRateCodes.some((code) => code === primaryCurrency || assets.some((asset) => asset.currency === code));

  return (
    <>
      <header class="page-header">
        <div>
          <h2 data-page-heading tabIndex={-1}>
            {t.overview}
          </h2>
        </div>

        <button class="btn btn-primary" type="button" onClick={onAddAsset}>
          + {t.add}
        </button>
      </header>

      <section class="card bg-base-200 border border-base-300">
        <div class="card-body">
          <h3 class="text-lg font-semibold">{t.totalNetWorth}</h3>
          <p class="net-worth-value font-bold text-center">
            {displayTotal === null ? t.totalUnavailable : groupAmountDigits(displayTotal)}{' '}
            {onPrimaryCurrencyChange ? (
              <button
                type="button"
                class="currency-picker-trigger text-xl text-base-content/65"
                aria-haspopup="dialog"
                aria-label={`${t.primaryCurrency}: ${primaryCurrency}`}
                title={t.primaryCurrencyHint}
                onClick={() => setEditingCurrency(true)}
              >
                {primaryCurrency}
              </button>
            ) : (
              <span class="text-xl text-base-content/65">{primaryCurrency}</span>
            )}
          </p>
          {converted && (
            <p class="text-sm text-base-content/65">
              {customRatesApplied && <span>{t.customRatesApplied} </span>}
              {onlineRatesApplied && <span>{t.metadataOnlineRates} </span>}
            </p>
          )}
        </div>
      </section>

      <AssetSummaryCard assets={assets} rates={rates} currency={primaryCurrency} customAssetTypes={customAssetTypes} />

      {onCapture && <HistoryCard snapshots={snapshots} currency={primaryCurrency} total={total} rates={rates} saving={saving} onCapture={onCapture} />}

      {editingCurrency && onPrimaryCurrencyChange && (
        <PrimaryCurrencyDialog
          fiatCurrencies={fiatCurrencies}
          cryptocurrencies={cryptocurrencies}
          rates={rates}
          value={primaryCurrency}
          onChange={onPrimaryCurrencyChange}
          onClose={() => setEditingCurrency(false)}
        />
      )}
    </>
  );
}
