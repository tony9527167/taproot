import { ArrowLeft } from 'lucide-preact';
import { useEffect, useRef } from 'preact/hooks';
import { Flag } from '../components/Flag';
import { regionCurrencies } from '../homeRegion';
import { useLanguage } from '../language';

// Read-only reference of the region flags bundled with the app.
// Reuses the app's residential-region list so the catalog stays in sync.
const regionCodes = Object.keys(regionCurrencies);

export function RegionFlagsView({ onBack }: { onBack: () => void }) {
  const { t } = useLanguage();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <>
      <header class="page-header">
        <div class="flex items-center gap-3">
          <button type="button" class="btn btn-ghost btn-square" aria-label={t.back} onClick={onBack}>
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <h2 ref={heading} tabIndex={-1}>
            {t.regionFlags}
          </h2>
        </div>
      </header>
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {regionCodes.map((code) => (
          <div key={code} class="flex items-center justify-center gap-3 rounded-box border border-base-300 bg-base-200 p-3">
            <Flag code={code} class="h-7 w-7 shrink-0" />
            <span class="font-medium">{code}</span>
          </div>
        ))}
      </div>
    </>
  );
}
