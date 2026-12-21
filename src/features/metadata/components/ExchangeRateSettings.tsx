import { useOnlineMetadata } from '../../../onlineMetadata/context';
import { OnlineMetadataDetails } from './OnlineMetadataDetails';
import { currencies } from '../../../models/metadata';
import { MetadataRow } from './MetadataRow';
import { BuiltInMetadataReadOnlyHint } from './BuiltInMetadataReadOnlyHint';
import { cryptocurrencyName, type CustomCryptocurrency } from '../../../models/cryptocurrency';
import type { CustomFiatCurrency } from '../../../models/fiatCurrency';
import type { MetadataKind } from '../../../onlineMetadata/model';
import { metadataDisplayNameValues } from '../../../models/metadataDisplayName';
import { ArrowLeft, Plus, Search, Trash2, X } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useLanguage } from '../../../i18n/language';
import { builtinCurrencies, currencyDisplayName, fiatCurrencyName, matchesCurrencySearch, currencySearchNames } from '../../../models/currency';
import type { AssetCurrency } from '../../../models/assetCurrency';
import { exchangeRateUpdatedAtUtc, exchangeRates } from '../../../finance/exchange-rates';
import { validExchangeRate, type CustomExchangeRates } from '../../../finance/customExchangeRates';
import { CurrencyIcon } from '../../../components/icons/CurrencyIcon';
import { SearchableSelect } from '../../../components/inputs/SearchableSelect';
import { LIST_RATE_MAX_FRACTION_DIGITS } from '../../../preferences/fiatDecimals';

function cryptocurrencyUSDPrice(rate: string): string {
  const [whole, fraction = ''] = rate.split('.');
  const denominator = BigInt(whole + fraction);
  const scale = 10n ** BigInt(LIST_RATE_MAX_FRACTION_DIGITS);
  const numerator = 10000n * 10n ** BigInt(fraction.length) * scale;
  const rounded = (numerator + denominator / 2n) / denominator;
  const decimals = (rounded % scale).toString().padStart(LIST_RATE_MAX_FRACTION_DIGITS, '0').replace(/0+$/, '');

  return (rounded / scale).toString() + (decimals ? '.' + decimals : '');
}

/** Group decimal strings for display without passing their precision through Number. */
function displayRate(rate: string, language: string, maximumFractionDigits?: number): string {
  const [whole, fraction = ''] = rate.split('.');
  const formatter = new Intl.NumberFormat(language);
  const separator = formatter.formatToParts(1.1).find((part) => part.type === 'decimal')?.value ?? '.';
  let wholeValue = BigInt(whole);
  let displayedFraction = fraction;

  if (maximumFractionDigits !== undefined && fraction.length > maximumFractionDigits) {
    // Round with integers so long stored rates never pass through Number.
    const kept = BigInt(fraction.slice(0, maximumFractionDigits) || '0');
    const dropped = BigInt(fraction.slice(maximumFractionDigits));
    const discardedScale = 10n ** BigInt(fraction.length - maximumFractionDigits);
    const scale = 10n ** BigInt(maximumFractionDigits);
    const rounded = BigInt(whole) * scale + kept + (dropped * 2n >= discardedScale ? 1n : 0n);
    wholeValue = rounded / scale;
    displayedFraction = maximumFractionDigits === 0 ? '' : (rounded % scale).toString().padStart(maximumFractionDigits, '0');
  }

  return formatter.format(wholeValue) + (displayedFraction ? separator + displayedFraction : '');
}

interface ExchangeRateSettingsProps {
  rates: CustomExchangeRates;
  fallbackRates?: CustomExchangeRates;
  fiatCurrencies?: readonly CustomFiatCurrency[];
  cryptocurrencies?: readonly CustomCryptocurrency[];
  onSave: (rates: CustomExchangeRates) => void | Promise<boolean>;
  onBack: () => void;
}

export function ExchangeRateSettings({ rates, fallbackRates = {}, fiatCurrencies = [], cryptocurrencies = [], onSave, onBack }: ExchangeRateSettingsProps) {
  const { t, language = 'en' } = useLanguage();
  const online = useOnlineMetadata();
  const working = useRef(false);
  const [busy, setBusy] = useState(false);
  const bundledRates = { ...exchangeRates, ...online.rates, ...fallbackRates };
  const [query, setQuery] = useState('');
  const [detail, setDetail] = useState<AssetCurrency | null>(null);
  const [modal, setModal] = useState<'editor' | 'delete' | 'readonly' | null>(null);
  const [originalCode, setOriginalCode] = useState<AssetCurrency | null>(null);
  const [code, setCode] = useState<AssetCurrency>('EUR');
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const returnCode = useRef<AssetCurrency | null>(null);
  const names = new Intl.DisplayNames([language], { type: 'currency' });
  const currencyCodes = currencies(fiatCurrencies, cryptocurrencies);
  const isFiat = (currency: AssetCurrency) => builtinCurrencies.some((code) => code === currency) || fiatCurrencies.some((item) => item.code === currency);
  const displayName = (code: AssetCurrency) => {
    const fiatCurrency = builtinCurrencies.find((currency) => currency === code);

    return (
      (fiatCurrency ? currencyDisplayName(fiatCurrency, language) : undefined) ??
      fiatCurrencyName(code, language, fiatCurrencies) ??
      cryptocurrencyName(code, language, cryptocurrencies) ??
      (code.startsWith('_:') ? code.slice(2) : names.of(code))
    );
  };
  const onlineRateKind = (currency: AssetCurrency): MetadataKind => {
    if (online.data.fiatCurrencyRates?.some((entry) => entry.code === currency)) {
      return 'fiatCurrencyRates';
    }
    if (online.data.cryptocurrencyRates?.some((entry) => entry.code === currency)) {
      return 'cryptocurrencyRates';
    }
    return isFiat(currency) ? 'fiatCurrencies' : 'cryptocurrencies';
  };
  const searchNames = (currency: AssetCurrency) => {
    const customNames = [
      ...fiatCurrencies.filter((item) => item.code === currency).flatMap((item) => metadataDisplayNameValues(item.displayName)),
      ...cryptocurrencies.filter((item) => item.code === currency).flatMap((item) => metadataDisplayNameValues(item.displayName)),
    ];
    return [displayName(currency), ...customNames].join(' ');
  };
  const filtered = currencyCodes.filter((currency) => matchesCurrencySearch(currency, query, searchNames(currency)));
  const customCodes = filtered.filter((currency) => rates[currency] !== undefined);
  const onlineCodes = filtered.filter(
    (currency) => rates[currency] === undefined && online.rates[currency] !== undefined && fallbackRates[currency] === undefined
  );
  const onlineSet = new Set(onlineCodes);
  const onlineKind = onlineRateKind(code);
  // Overrides replace their built-in row; a currency appears in exactly one section.
  const fiatCodes = filtered.filter((currency) => rates[currency] === undefined && !onlineSet.has(currency) && isFiat(currency));
  const cryptoCodes = filtered.filter((currency) => rates[currency] === undefined && !onlineSet.has(currency) && !isFiat(currency));
  const currentRate = detail ? (rates[detail] ?? bundledRates[detail]!) : '';

  useEffect(() => {
    if (!modal) {
      return;
    }
    const previous = document.activeElement;
    const element = dialog.current;
    element?.showModal();
    return () => {
      element?.close();
      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus();
      }
    };
  }, [modal]);

  useEffect(() => {
    if (detail) {
      heading.current?.focus();
    } else if (returnCode.current) {
      document.querySelector<HTMLButtonElement>(`[data-rate-code="${returnCode.current}"]`)?.focus();
    } else {
      heading.current?.focus();
    }
  }, [detail]);

  function closeModal() {
    if (working.current) {
      return;
    }
    setModal(null);
    setConfirmDelete(false);
    setError('');
  }

  function openEditor(currency: AssetCurrency | null) {
    setOriginalCode(currency);
    setCode(currency ?? 'EUR');
    setDraft(currency ? (rates[currency] ?? '') : '');
    setError('');
    setConfirmDelete(false);
    setModal('editor');
  }

  async function persist(deleting = false) {
    if (working.current) {
      return;
    }
    const value = draft.trim();
    if (!deleting && !validExchangeRate(value)) {
      setError(t.invalidExchangeRate);
      return;
    }
    const next = { ...rates };
    if (deleting) {
      const deletingCode = modal === 'editor' ? originalCode : detail;
      if (!deletingCode) {
        return;
      }
      delete next[deletingCode];
    } else {
      // Changing the currency moves the override rather than leaving the old one behind.
      if (originalCode && originalCode !== code) {
        delete next[originalCode];
      }
      next[code] = value;
    }
    working.current = true;
    setBusy(true);
    try {
      if ((await onSave(next)) === false) {
        throw new Error('Failed to save rates.');
      }
      setModal(null);
      setConfirmDelete(false);
      setError('');
      if (detail) {
        // Keep the editor's originating detail visible after saving.
        setDetail(deleting ? null : code);
      }
    } catch {
      setError(t.exchangeRateSaveFailed);
      setConfirmDelete(false);
      if (modal === 'delete') {
        setOriginalCode(detail);
        setCode(detail ?? 'EUR');
        setDraft(detail ? (rates[detail] ?? '') : '');
        setModal('editor');
      }
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  function section(title: string, codes: AssetCurrency[], id: string) {
    if (!codes.length) {
      return null;
    }
    return (
      <section aria-labelledby={id} class="mb-6">
        <div class="mb-2 flex items-center justify-between gap-3 text-sm text-base-content/65">
          <h3 id={id} class="font-semibold">
            {title}
          </h3>
          {id === 'fiat-rates-title' && <span>{t.exchangeRateBase}</span>}
          {id === 'crypto-rates-title' && <span>{t.cryptoExchangeRateBase}</span>}
        </div>
        <ul class="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
          {codes.map((currency) => {
            const rate = rates[currency] ?? bundledRates[currency];
            const fiat = isFiat(currency);
            const value =
              rate === undefined
                ? '—'
                : fiat
                  ? displayRate(rate, language, LIST_RATE_MAX_FRACTION_DIGITS)
                  : displayRate(cryptocurrencyUSDPrice(rate), language);

            return (
              <MetadataRow
                key={currency}
                title={displayName(currency)}
                leadingContent={<CurrencyIcon code={currency} class="h-full w-full" />}
                data-rate-code={currency}
                aria-haspopup={rates[currency] === undefined ? 'dialog' : undefined}
                value={<span class="tabular-nums">{value}</span>}
                onClick={() => {
                  returnCode.current = currency;
                  if (rates[currency] === undefined && bundledRates[currency] === undefined) {
                    openEditor(currency);
                  } else if (rates[currency] === undefined) {
                    setCode(currency);
                    setModal('readonly');
                  } else {
                    setDetail(currency);
                  }
                }}
              />
            );
          })}
        </ul>
      </section>
    );
  }

  return (
    <>
      <header class="page-header">
        <div class="flex min-w-0 items-center gap-3">
          <button class="btn btn-ghost btn-square" type="button" aria-label={t.back} onClick={() => (detail ? setDetail(null) : onBack())}>
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <h2 ref={heading} tabIndex={-1}>
            {detail ? t.details : t.exchangeRates}
          </h2>
        </div>
        {!detail && (
          <button class="btn btn-primary" type="button" onClick={() => openEditor(null)}>
            <Plus size={18} aria-hidden="true" />
            {t.add}
          </button>
        )}
      </header>
      {detail ? (
        <>
          <dl class="divide-y divide-base-300 rounded-box border border-base-300 bg-base-200">
            <div class="flex items-center justify-between gap-4 p-4">
              <dt>{t.currency}</dt>
              <dd class="text-right">
                <CurrencyIcon code={detail} class="mr-1 inline-block h-5 w-5 align-middle" />
                <span class="block text-sm text-base-content/65">{displayName(detail)}</span>
              </dd>
            </div>

            <div class="flex items-start justify-between gap-4 p-4">
              <dt>{t.exchangeRateValue}</dt>
              <dd class="min-w-0 text-right text-xl font-semibold tabular-nums wrap-anywhere">
                {displayRate(isFiat(detail) ? currentRate : cryptocurrencyUSDPrice(currentRate), language)}
              </dd>
            </div>
          </dl>

          <p class="my-4 text-center font-medium tabular-nums wrap-anywhere">
            {isFiat(detail) ? (
              <>
                USD 100 = {detail} {displayRate(currentRate, language)}
              </>
            ) : (
              <>
                {detail} 100 = USD {displayRate(cryptocurrencyUSDPrice(currentRate), language)}
              </>
            )}
          </p>
          {rates[detail] === undefined ? (
            <BuiltInMetadataReadOnlyHint />
          ) : (
            <div class="flex flex-wrap justify-center gap-3">
              <button class="btn" type="button" onClick={() => openEditor(detail)}>
                {t.edit}
              </button>
              <button
                class="btn btn-ghost text-error"
                type="button"
                onClick={() => {
                  setError('');
                  setModal('delete');
                }}
              >
                <Trash2 size={16} aria-hidden="true" />
                {t.delete}
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <label class="input mb-3 flex w-full items-center gap-2">
            <Search size={18} aria-hidden="true" />
            <span class="sr-only">{t.search}</span>
            <input type="search" value={query} placeholder={t.search} onInput={(event) => setQuery(event.currentTarget.value)} />
            {query && (
              <button class="btn btn-ghost btn-xs btn-square" type="button" aria-label={t.clearSearch} onClick={() => setQuery('')}>
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </label>
          {section(t.customRate, customCodes, 'custom-rates-title')}
          {section(t.online, onlineCodes, 'online-rates-title')}
          <p class="mb-6 text-sm text-base-content/65">{t.bundledRatesSummary.replace('{updatedAt}', exchangeRateUpdatedAtUtc)}</p>
          {section(t.fiatRates, fiatCodes, 'fiat-rates-title')}
          {section(t.cryptocurrencies, cryptoCodes, 'crypto-rates-title')}
          {!filtered.length && (
            <p role="status" class="py-8 text-center text-base-content/65">
              {t.noExchangeRatesFound}
            </p>
          )}
        </>
      )}
      {modal && (
        <dialog
          ref={dialog}
          class="modal modal-middle"
          aria-labelledby="rate-dialog-title"
          onCancel={(event) => {
            event.preventDefault();
            if (confirmDelete) {
              setConfirmDelete(false);
            } else {
              closeModal();
            }
          }}
        >
          <div class="modal-box w-full max-w-md bg-base-200">
            <div class="mb-4 flex items-center justify-between gap-3">
              <h3 id="rate-dialog-title" class="text-lg font-semibold">
                {modal === 'readonly' ? t.exchangeRate : modal === 'delete' || confirmDelete ? t.delete : originalCode ? t.edit : t.add}
              </h3>
              <button class="btn btn-ghost btn-sm btn-square shrink-0" type="button" aria-label={t.close} onClick={closeModal}>
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            {modal === 'readonly' && bundledRates[code] !== undefined ? (
              <>
                <dl class="metadata-details">
                  <div>
                    <dt>{t.currency}</dt>
                    <dd>
                      <CurrencyIcon code={code} class="mr-1 inline-block h-5 w-5 align-middle" />
                      {displayName(code)}
                    </dd>
                  </div>

                  <div>
                    <dt>{t.exchangeRateValue}</dt>
                    <dd class="tabular-nums wrap-anywhere">
                      {isFiat(code) ? (
                        <>
                          USD 100 = {code} {displayRate(bundledRates[code]!, language, LIST_RATE_MAX_FRACTION_DIGITS)}
                        </>
                      ) : (
                        <>
                          {code} 100 = USD {displayRate(cryptocurrencyUSDPrice(bundledRates[code]!), language)}
                        </>
                      )}
                    </dd>
                  </div>
                </dl>
                {onlineSet.has(code) ? <OnlineMetadataDetails kind={onlineKind} /> : <BuiltInMetadataReadOnlyHint />}
                <div class="modal-action">
                  <button autoFocus class="btn" type="button" onClick={closeModal}>
                    {t.cancel}
                  </button>
                </div>
              </>
            ) : modal === 'readonly' ? (
              <p role="status">{t.noExchangeRatesFound}</p>
            ) : modal === 'delete' || confirmDelete ? (
              <>
                <p>{t.deleteConfirmation.replace('{code}', (modal === 'editor' ? originalCode : detail) ?? '')}</p>
                {error && (
                  <p class="mt-4" role="alert">
                    {error}
                  </p>
                )}
                <div class="modal-action">
                  <button autoFocus class="btn" type="button" onClick={() => (confirmDelete ? setConfirmDelete(false) : closeModal())}>
                    {t.cancel}
                  </button>
                  <button class="btn btn-error" type="button" disabled={busy} onClick={() => void persist(true)}>
                    {t.delete}
                  </button>
                </div>
              </>
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void persist();
                }}
              >
                <fieldset disabled={busy}>
                  <div class="rounded-box border border-base-300 bg-base-100 p-4">
                    <SearchableSelect
                      label={t.currency}
                      value={code}
                      onChange={(currency) => {
                        setCode(currency);
                        setError('');
                      }}
                      displayValue={`${code}`}
                      emptyMessage={t.noCurrenciesFound}
                      options={currencyCodes
                        .filter((currency) => currency !== 'USD')
                        .map((currency) => ({
                          value: currency,
                          label: currency,
                          description: displayName(currency),
                          searchText: currencySearchNames(currency).join(' '),
                          leadingContent: <CurrencyIcon code={currency} class="h-full w-full" />,
                        }))}
                    />
                    <label class="fieldset mt-4">
                      <span class="fieldset-label text-base-content">{t.exchangeRateValue}</span>
                      <input
                        autoFocus
                        class="input w-full text-right text-xl font-semibold tabular-nums"
                        type="text"
                        inputMode="decimal"
                        placeholder="100.0"
                        value={draft}
                        aria-invalid={!!error}
                        aria-describedby="rate-hint rate-error"
                        onInput={(event) => {
                          setDraft(event.currentTarget.value);
                          setError('');
                        }}
                      />
                    </label>
                  </div>
                  <p id="rate-hint" class="mt-3 text-sm text-base-content/65">
                    {t.exchangeRateBaseHint}
                  </p>
                  {validExchangeRate(draft.trim()) && (
                    <p class="mt-2 text-center font-medium tabular-nums wrap-anywhere">
                      USD 100 = {code} {displayRate(draft.trim(), language)}
                    </p>
                  )}
                  {rates[code] !== undefined && code !== originalCode && <p class="mt-3 text-sm text-base-content/65">{t.replaceExchangeRateHint}</p>}
                  <p class="mt-3 text-sm text-base-content/65">{t.exchangeRateStorageHint}</p>
                  <p id="rate-error" class="mt-3" role={error ? 'alert' : undefined}>
                    {error}
                  </p>
                  <div class="modal-action flex-wrap">
                    {originalCode && (
                      <button
                        class="btn btn-ghost text-error mr-auto"
                        type="button"
                        onClick={() => {
                          setError('');
                          setConfirmDelete(true);
                        }}
                      >
                        {t.delete}
                      </button>
                    )}
                    <button class="btn" type="button" onClick={closeModal}>
                      {t.cancel}
                    </button>
                    <button class="btn btn-primary" type="submit">
                      {t.save}
                    </button>
                  </div>
                </fieldset>
              </form>
            )}
          </div>
        </dialog>
      )}
    </>
  );
}
