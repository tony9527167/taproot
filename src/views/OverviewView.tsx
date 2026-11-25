import type { Asset } from '../models/asset';
import { formatUsdTotal } from '../finance/usdTotal';
import { useLanguage } from '../language';
import { defaultCurrency } from '../configs';

export function OverviewView({ assets, onAddAsset }: { assets: readonly Asset[]; onAddAsset: () => void }) {
  const { t } = useLanguage();
  const total = formatUsdTotal(assets);

  return (
    <>
      <header class="page-header">
        <div>
          <h2>{t.overview}</h2>
        </div>

        <button class="btn btn-primary" type="button" onClick={onAddAsset}>
          + {t.addAsset}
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
                {total} <span class="text-xl text-base-content/65">{defaultCurrency}</span>
              </>
            )}
          </p>
        </div>
      </section>
    </>
  );
}
