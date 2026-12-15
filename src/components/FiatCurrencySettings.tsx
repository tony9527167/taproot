import { ArrowLeft, ChevronRight } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useLanguage } from '../language';
import { currencyFlag } from '../homeRegion';
import { builtinCurrencies, matchesCurrencySearch } from '../models/currency';
import { currencyCatalog } from '../models/currencyCatalog';
import type { BuiltinAssetCurrency } from '../models/assetCurrency';

// Read-only catalog; viewing a currency never changes the primary currency.
// Reference: Taproot iOS Settings/Metadata/SettingsFiatCurrenciesView.swift.
export function FiatCurrencySettings({ onBack }: { onBack: () => void }) {
  const { t, language = 'en' } = useLanguage();
  const [query, setQuery] = useState('');
  const [detail, setDetail] = useState<BuiltinAssetCurrency | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const names = new Intl.DisplayNames([language], { type: 'currency' });
  const displayName = (code: BuiltinAssetCurrency) => {
    const localized = names.of(code);
    return localized && localized !== code ? localized : currencyCatalog[code].names[0];
  };
  const rows = builtinCurrencies.filter((code) => matchesCurrencySearch(code, query, displayName(code)));

  useEffect(() => {
    heading.current?.focus();
  }, []);

  useEffect(() => {
    if (!detail) return;
    const previous = document.activeElement;
    const modal = dialog.current;
    modal?.showModal();
    modal?.querySelector<HTMLButtonElement>('button')?.focus();
    return () => {
      modal?.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [detail]);

  return (
    <>
      <header class="page-header">
        <div class="flex items-center gap-3">
          <button type="button" class="btn btn-ghost btn-square" aria-label={t.back} onClick={onBack}>
            <ArrowLeft size={20} />
          </button>
          <h2 ref={heading} tabIndex={-1}>
            {t.fiatCurrencies}
          </h2>
        </div>
      </header>
      <input
        type="search"
        class="input mb-6 w-full"
        aria-label={t.searchCurrencies}
        placeholder={t.searchCurrencies}
        value={query}
        onInput={(event) => setQuery(event.currentTarget.value)}
      />
      <ul class="divide-y divide-base-300 rounded-box border border-base-300 bg-base-200">
        {rows.map((code) => (
          <li key={code}>
            <button
              type="button"
              class="flex w-full items-center gap-3 p-4 text-left hover:bg-base-300 focus-visible:outline focus-visible:outline-primary"
              onClick={() => setDetail(code)}
            >
              <span aria-hidden="true" class="text-2xl">
                {currencyFlag(code)}
              </span>
              <span class="min-w-0 flex-1">
                <span class="block font-semibold">{displayName(code)}</span>
                <span class="block text-sm text-base-content/65">{code}</span>
              </span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      {!rows.length && <p role="status">{t.noCurrenciesFound}</p>}
      {detail && (
        <dialog
          ref={dialog}
          class="modal modal-middle"
          aria-labelledby="fiat-detail-title"
          onCancel={(event) => {
            event.preventDefault();
            setDetail(null);
          }}
        >
          <div class="modal-box bg-base-200">
            <h3 id="fiat-detail-title" class="mb-4 text-lg font-semibold">
              {currencyFlag(detail)} {detail} · {displayName(detail)}
            </h3>
            <dl class="space-y-3">
              <div>
                <dt class="text-sm text-base-content/65">{t.currencyCode}</dt>
                <dd>{detail}</dd>
              </div>
              <div>
                <dt class="text-sm text-base-content/65">{t.fiatDecimalPlaces}</dt>
                <dd>{currencyCatalog[detail].scale}</dd>
              </div>
              <div>
                <dt class="text-sm text-base-content/65">{t.currencyAliases}</dt>
                <dd>{currencyCatalog[detail].names.join(' · ')}</dd>
              </div>
            </dl>
            <div class="modal-action">
              <button type="button" class="btn" onClick={() => setDetail(null)}>
                {t.close}
              </button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
