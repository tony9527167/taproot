import { MetadataRow } from './MetadataRow';
import { BuiltInMetadataReadOnlyHint } from './BuiltInMetadataReadOnlyHint';
import { ArrowLeft } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useLanguage } from '../../language';
import { currencyFlagCode } from '../../homeRegion';
import { builtinCurrencies, matchesCurrencySearch } from '../../models/currency';
import { Flag } from '../icons/Flag';
import { currencyCatalog } from '../../models/currencyCatalog';
import type { BuiltinAssetCurrency } from '../../models/assetCurrency';

// Read-only catalog; viewing a currency never changes the primary currency.
// Search supports currency codes and catalog aliases; details remain read-only.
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
        aria-label={t.search}
        placeholder={t.search}
        value={query}
        onInput={(event) => setQuery(event.currentTarget.value)}
      />
      <ul class="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
        {rows.map((code) => {
          return (
            <MetadataRow
              key={code}
              title={displayName(code)}
              leadingContent={<Flag code={currencyFlagCode(code)} class="h-full w-full" />}
              onClick={() => setDetail(code)}
            />
          );
        })}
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
              {t.fiatCurrencies}
            </h3>
            <dl class="metadata-details">
              <div>
                <dt class="text-sm text-base-content/65">{t.currencyCode}</dt>
                <dd>{detail}</dd>
              </div>

              <div>
                <dt class="text-sm text-base-content/65">{t.metadataName}</dt>
                <dd>{displayName(detail)}</dd>
              </div>

              <div>
                <dt class="text-sm text-base-content/65">{t.regionFlags}</dt>
                <dd>
                  <Flag code={currencyFlagCode(detail)} class="ml-1 inline-block h-7 w-7 align-middle" />
                </dd>
              </div>

              <div>
                <dt class="text-sm text-base-content/65">{t.fiatDecimalPlaces}</dt>
                <dd>{currencyCatalog[detail].scale}</dd>
              </div>
            </dl>
            <BuiltInMetadataReadOnlyHint />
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
