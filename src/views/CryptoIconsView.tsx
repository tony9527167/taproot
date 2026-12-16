import { ArrowLeft } from 'lucide-preact';
import { useEffect, useRef } from 'preact/hooks';
import { CryptoIcon } from '../components/CryptoIcon';
import { useLanguage } from '../language';
import { cryptoCatalog } from '../models/cryptoCatalog';
import { cryptocurrencyName } from '../models/cryptocurrency';

// Read-only reference of the cryptocurrency icons bundled with the app.
// Reuses the built-in crypto catalog so the list stays in sync.
const cryptoCodes = Object.keys(cryptoCatalog) as (keyof typeof cryptoCatalog)[];

export function CryptoIconsView({ onBack }: { onBack: () => void }) {
  const { t, language = 'en' } = useLanguage();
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
            {t.cryptoIcons}
          </h2>
        </div>
      </header>
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {cryptoCodes.map((code) => (
          <div key={code} class="flex items-center gap-3 rounded-box border border-base-300 bg-base-200 p-3">
            <CryptoIcon code={code} class="h-7 w-7 shrink-0" />
            <span class="min-w-0">
              <span class="block font-medium">{code}</span>
              <span class="block truncate text-sm text-base-content/65">{cryptocurrencyName(code, language)}</span>
            </span>
          </div>
        ))}
      </div>
    </>
  );
}
