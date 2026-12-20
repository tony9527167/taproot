import { MetadataRow } from './MetadataRow';
import { BuiltInMetadataReadOnlyHint } from './BuiltInMetadataReadOnlyHint';
import { OnlineMetadataDetails } from './OnlineMetadataDetails';
import { ArrowLeft } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useLanguage } from '../../language';
import { fiatCurrencyCodeToRegionCode } from '../../homeRegion';
import { builtinCurrencies, currencyDisplayName, matchesCurrencySearch } from '../../models/currency';
import { metadataDisplayName, metadataDisplayNameValues } from '../../models/metadataDisplayName';
import { Flag } from '../icons/Flag';
import { CurrencyIcon } from '../icons/CurrencyIcon';
import { fiatCurrencyCatalog } from '../../models/fiatCurrencyCatalog';
import type { BuiltinFiatCurrency, AssetCurrency } from '../../models/assetCurrency';
import type { CustomFiatCurrency } from '../../models/fiatCurrency';
import { MetadataSection } from './MetadataSection';

interface IRow {
  code: AssetCurrency;
  name: string;
  searchNames: string;
  source: string;
}

// Read-only catalog; viewing a currency never changes the primary currency.
// Search supports currency codes, catalog display names and online custom fiat names.
export function FiatCurrencySettings({ onBack, onlineFiatCurrencies = [] }: { onBack: () => void; onlineFiatCurrencies?: readonly CustomFiatCurrency[] }) {
  const { t, language = 'en' } = useLanguage();
  const [query, setQuery] = useState('');
  const [detail, setDetail] = useState<AssetCurrency | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const builtinDetail = detail && Object.hasOwn(fiatCurrencyCatalog, detail) ? (detail as BuiltinFiatCurrency) : undefined;
  const customDetail = detail ? onlineFiatCurrencies.find((item) => item.code === detail) : undefined;

  const rows: IRow[] = [
    ...onlineFiatCurrencies.map((item) => ({
      code: item.code as AssetCurrency,
      name: metadataDisplayName(item.displayName, language),
      searchNames: metadataDisplayNameValues(item.displayName).join(' '),
      source: t.online,
    })),
    ...builtinCurrencies.map((code) => ({
      code: code as AssetCurrency,
      name: currencyDisplayName(code, language),
      searchNames: '',
      source: t.builtinTypes,
    })),
  ].filter((row) => matchesCurrencySearch(row.code, query, row.searchNames || row.name));

  const groups = [t.online, t.builtinTypes].map((source) => ({
    title: source,
    rows: rows.filter((item) => item.source === source),
  }));

  const row = (item: IRow) => {
    return (
      <MetadataRow
        key={item.code}
        title={item.name}
        leadingContent={<CurrencyIcon code={item.code} class="h-full w-full" />}
        onClick={() => setDetail(item.code)}
      />
    );
  };

  useEffect(() => {
    heading.current?.focus();
  }, []);

  useEffect(() => {
    if (!detail) {
      return;
    }
    const previous = document.activeElement;
    const modal = dialog.current;
    modal?.showModal();
    modal?.querySelector<HTMLButtonElement>('button')?.focus();
    return () => {
      modal?.close();
      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus();
      }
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

      {groups.map((group) => (
        <MetadataSection key={group.title} title={group.title} count={group.rows.length}>
          {group.rows.map(row)}
        </MetadataSection>
      ))}

      {!rows.length && <p role="status">{t.noCurrenciesFound}</p>}

      {detail && (
        <dialog
          ref={dialog}
          class="modal modal-middle"
          aria-labelledby="fiat-dialog-title"
          onCancel={(event) => {
            event.preventDefault();
            setDetail(null);
          }}
        >
          <div class="modal-box bg-base-200">
            <h3 id="fiat-dialog-title" class="mb-4 text-lg font-semibold">
              {t.fiatCurrency}
            </h3>
            {builtinDetail ? (
              <>
                <dl class="metadata-details">
                  <div>
                    <dt>{t.currencyCode}</dt>
                    <dd>{builtinDetail}</dd>
                  </div>

                  <div>
                    <dt>{t.metadataName}</dt>
                    <dd>{currencyDisplayName(builtinDetail, language)}</dd>
                  </div>

                  <div>
                    <dt>{t.regionFlags}</dt>
                    <dd>
                      <Flag code={fiatCurrencyCodeToRegionCode(builtinDetail) ?? '🏳️'} class="ml-1 inline-block h-7 w-7 align-middle" />
                    </dd>
                  </div>

                  <div>
                    <dt>{t.fiatDecimalPlaces}</dt>
                    <dd>{fiatCurrencyCatalog[builtinDetail].minorUnit}</dd>
                  </div>
                </dl>
                <BuiltInMetadataReadOnlyHint />
              </>
            ) : (
              customDetail && (
                <>
                  <dl class="metadata-details">
                    <div>
                      <dt>{t.currencyCode}</dt>
                      <dd>{customDetail.code}</dd>
                    </div>

                    <div>
                      <dt>{t.metadataName}</dt>
                      <dd>{metadataDisplayName(customDetail.displayName, language)}</dd>
                    </div>

                    <div>
                      <dt>{t.regionFlags}</dt>
                      <dd>
                        <Flag code={fiatCurrencyCodeToRegionCode(customDetail.code) ?? '🏳️'} class="ml-1 inline-block h-7 w-7 align-middle" />
                      </dd>
                    </div>

                    <div>
                      <dt>{t.currencyPrecision}</dt>
                      <dd>{customDetail.minorUnit}</dd>
                    </div>

                    {customDetail.rate && (
                      <div>
                        <dt>{t.exchangeRateValue}</dt>
                        <dd class="tabular-nums wrap-anywhere">{customDetail.rate}</dd>
                      </div>
                    )}
                  </dl>
                  <OnlineMetadataDetails kind="fiatCurrencies" />
                </>
              )
            )}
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
