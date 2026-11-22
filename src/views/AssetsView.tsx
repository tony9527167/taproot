import { useLanguage } from '../language';

export function AssetsView() {
  const { t } = useLanguage();
  return (
    <>
      <header class="page-header">
        <div>
          <h2>{t.assets}</h2>
        </div>

        <button class="btn btn-primary" type="button" disabled>
          + {t.addAsset}
        </button>
      </header>
    </>
  );
}
