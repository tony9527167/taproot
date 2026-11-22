import { useLanguage } from '../language';

export function OverviewView() {
  const { t } = useLanguage();
  return (
    <>
      <header class="page-header">
        <div>
          <h2>{t.overview}</h2>
        </div>

        <button class="btn btn-primary" type="button" disabled>
          + {t.addAsset}
        </button>
      </header>

      <section class="card bg-base-200 border border-base-300">
        <div class="card-body">
          <p class="text-base-content/65">{t.totalNetWorth}</p>
          <p class="net-worth-value font-bold">
            10,000,000,000,000 <span class="text-xl text-base-content/65">USD</span>
          </p>
        </div>
      </section>
    </>
  );
}
