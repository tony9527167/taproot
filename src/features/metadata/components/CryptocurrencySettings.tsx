import { ArrowLeft, Plus } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';

import { CryptoIcon } from '@/components/icons/CryptoIcon';
import { useLanguage } from '@/i18n/language';
import type { Asset } from '@/models/asset';
import { builtinCryptocurrencies, cryptocurrencyName, decodeCryptocurrencies, type CustomCryptocurrency } from '@/models/cryptocurrency';
import { cryptocurrencyCatalog, type BuiltinCryptocurrency } from '@/models/cryptocurrencyCatalog';
import { builtinCurrencies } from '@/models/currency';
import { createCustomIdentifier } from '@/models/customType';
import { metadataDisplayName, metadataDisplayNameValues } from '@/models/metadataDisplayName';
import { useOnlineMetadata } from '@/onlineMetadata/context';
import { BuiltInMetadataReadOnlyHint } from './BuiltInMetadataReadOnlyHint';
import { MetadataRow } from './MetadataRow';
import { MetadataSection } from './MetadataSection';
import { OnlineCryptocurrencyDetails } from './OnlineCryptocurrencyDetails';

interface Props {
  reservedCurrencyCodes?: readonly string[];
  cryptocurrencies: readonly CustomCryptocurrency[];
  assets: readonly Asset[];
  saving: boolean;
  onSave: (cryptocurrencies: readonly CustomCryptocurrency[]) => Promise<boolean>;
  onBack: () => void;
}

export function CryptocurrencySettings({ cryptocurrencies, assets, saving, onSave, onBack, reservedCurrencyCodes = [] }: Props) {
  const { t, language = 'en' } = useLanguage();
  const online = useOnlineMetadata();
  const onlineCurrencies = (online.data.cryptocurrencies ?? []).filter((item) => !cryptocurrencies.some((custom) => custom.code === item.code));
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<CustomCryptocurrency | null>(null);
  const [onlineDetail, setOnlineDetail] = useState(false);
  const [builtin, setBuiltin] = useState<BuiltinCryptocurrency | ''>('');
  const [originalCode, setOriginalCode] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const working = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const isOnline = draft !== null && onlineDetail;
  const open = draft !== null || builtin !== '';
  const inUse = draft && assets.some((asset) => asset.currency === draft.code);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }
    const previous = document.activeElement;
    const modal = dialog.current;
    modal?.showModal();
    return () => {
      modal?.close();
      if (previous instanceof HTMLElement && previous.isConnected) {
        previous.focus();
      } else {
        heading.current?.focus();
      }
    };
  }, [open]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function close() {
    if (working.current || saving) {
      return;
    }
    setDraft(null);
    setBuiltin('');
    setDeleting(false);
    setError('');
  }

  async function persist(remove = false) {
    if (!draft || isOnline || saving || working.current || (remove && inUse)) {
      return;
    }
    let next: CustomCryptocurrency[];
    try {
      next = cryptocurrencies.filter((item) => item.code !== originalCode);
      if (!remove) {
        next.push({ ...draft, displayName: { ...draft.displayName, en: draft.displayName.en.trim() } });
      }
      next = decodeCryptocurrencies(next);
    } catch {
      setError(t.cryptoInvalid);
      return;
    }
    working.current = true;
    try {
      if (await onSave(next)) {
        setDraft(null);
        setDeleting(false);
        setError('');
        setNotice(t.metadataSaved);
      } else {
        setDeleting(false);
        setError(t.metadataSaveFailed);
      }
    } catch {
      setDeleting(false);
      setError(t.metadataSaveFailed);
    } finally {
      working.current = false;
    }
  }

  const rows = [
    ...cryptocurrencies.map((currency) => ({
      id: currency.code,
      name: metadataDisplayName(currency.displayName, language),
      searchNames: metadataDisplayNameValues(currency.displayName).join(' '),
      description: currency.code,
      source: t.customRate,
    })),
    ...onlineCurrencies.map((currency) => ({
      id: currency.code,
      name: metadataDisplayName(currency.displayName, language),
      searchNames: metadataDisplayNameValues(currency.displayName).join(' '),
      description: currency.code,
      source: t.online,
    })),
    ...builtinCryptocurrencies.map((code) => ({
      id: code,
      source: t.builtinTypes,
      name: cryptocurrencyName(code, language)!,
      searchNames: metadataDisplayNameValues(cryptocurrencyCatalog[code].displayName).join(' '),
      description: Object.values(cryptocurrencyCatalog[code].displayName).join(' '),
    })),
  ].filter((item) => `${item.id} ${item.name} ${item.description} ${item.searchNames}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      <header class="page-header">
        <div class="flex items-center gap-3">
          <button type="button" class="btn btn-ghost btn-square" aria-label={t.back} onClick={onBack}>
            <ArrowLeft size={20} />
          </button>
          <h2 ref={heading} tabIndex={-1}>
            {t.cryptocurrencies}
          </h2>
        </div>
        <button
          type="button"
          class="btn btn-primary"
          disabled={saving}
          onClick={() => {
            setError('');
            setOriginalCode('');
            setOnlineDetail(false);
            setDraft({
              code: createCustomIdentifier([
                ...reservedCurrencyCodes,
                ...builtinCurrencies,
                ...builtinCryptocurrencies,
                ...cryptocurrencies.map((item) => item.code),
                ...(online.data.fiatCurrencies ?? []).map((item) => item.code),
                ...(online.data.cryptocurrencies ?? []).map((item) => item.code),
              ]),
              displayName: { en: '' },
              decimals: 8,
            });
          }}
        >
          <Plus size={18} />
          {t.add}
        </button>
      </header>

      <input
        type="search"
        class="input mb-6 w-full"
        aria-label={t.search}
        placeholder={t.search}
        value={query}
        onInput={(event) => setQuery(event.currentTarget.value)}
      />

      {notice && <p role="status">{notice}</p>}

      {[t.customRate, t.online, t.builtinTypes].map((source) => (
        <MetadataSection key={source} title={source} count={rows.filter((item) => item.source === source).length}>
          {rows
            .filter((item) => item.source === source)
            .map((item) => (
              <MetadataRow
                key={item.id}
                title={item.name}
                leadingContent={<CryptoIcon code={item.id} class="h-full w-full" />}
                onClick={() => {
                  setError('');
                  setOnlineDetail(item.source === t.online);
                  const custom = [...cryptocurrencies, ...onlineCurrencies].find((currency) => currency.code === item.id);
                  if (custom) {
                    setOriginalCode(custom.code);
                    setDraft({ ...custom });
                  } else {
                    setBuiltin(item.id as BuiltinCryptocurrency);
                  }
                }}
              />
            ))}
        </MetadataSection>
      ))}

      {!rows.length && <p role="status">{t.noUnitsFound}</p>}

      {open && (
        <dialog
          ref={dialog}
          class="modal modal-middle"
          aria-labelledby="cryptocurrencies-dialog-title"
          onCancel={(event) => {
            event.preventDefault();
            if (deleting) {
              setDeleting(false);
            } else {
              close();
            }
          }}
        >
          <div class="modal-box bg-base-200">
            <h3 id="cryptocurrencies-dialog-title" class="mb-4 text-lg font-semibold">
              {deleting ? t.delete : t.cryptocurrency}
            </h3>
            {builtin ? (
              <>
                <dl class="metadata-details">
                  <div>
                    <dt>{t.currencyCode}</dt>
                    <dd>{builtin}</dd>
                  </div>

                  <div>
                    <dt>{t.metadataName}</dt>
                    <dd>{cryptocurrencyName(builtin, language)}</dd>
                  </div>

                  <div>
                    <dt>{t.cryptoIcons}</dt>
                    <dd>
                      <CryptoIcon code={builtin} class="ml-1 inline-block h-7 w-7 align-middle" />
                    </dd>
                  </div>

                  <div>
                    <dt>{t.currencyPrecision}</dt>
                    <dd>{Math.min(9, cryptocurrencyCatalog[builtin].decimals)}</dd>
                  </div>
                </dl>
                <BuiltInMetadataReadOnlyHint />
                <div class="modal-action">
                  <button type="button" class="btn" onClick={close}>
                    {t.close}
                  </button>
                </div>
              </>
            ) : isOnline && draft ? (
              <OnlineCryptocurrencyDetails currency={draft} onClose={close} />
            ) : (
              draft &&
              (deleting ? (
                <>
                  <p>{t.metadataDeleteConfirm.replace('{name}', metadataDisplayName(draft.displayName, language))}</p>
                  <div class="modal-action">
                    <button type="button" class="btn" disabled={saving} onClick={() => setDeleting(false)}>
                      {t.cancel}
                    </button>
                    <button type="button" class="btn btn-error" disabled={saving || !!inUse} onClick={() => void persist(true)}>
                      {t.confirm}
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
                  <fieldset disabled={saving} class="space-y-3">
                    <dl class="metadata-details">
                      <div>
                        <dt>ID</dt>
                        <dd>{draft.code}</dd>
                      </div>
                    </dl>
                    <label class="fieldset">
                      <span class="fieldset-label">{t.metadataName}</span>
                      <input
                        required
                        class="input w-full"
                        value={draft.displayName.en}
                        onInput={(event) => setDraft({ ...draft, displayName: { ...draft.displayName, en: event.currentTarget.value } })}
                      />
                    </label>
                    <label class="fieldset">
                      <span class="fieldset-label">{t.currencyPrecision}</span>
                      <input
                        class="input w-full"
                        type="number"
                        min={0}
                        max={9}
                        step={1}
                        required
                        value={draft.decimals}
                        onInput={(event) => setDraft({ ...draft, decimals: Number(event.currentTarget.value) })}
                      />
                    </label>
                    <label class="fieldset">
                      <span class="fieldset-label">{t.optionalRate}</span>
                      <textarea
                        class="textarea w-full"
                        value={draft.rate ?? ''}
                        onInput={(event) => setDraft({ ...draft, rate: event.currentTarget.value || undefined })}
                      />
                    </label>
                    <p class="flex items-center gap-1 break-all text-xs text-base-content/65">
                      <CryptoIcon code={draft.code} class="inline-block h-4 w-4 shrink-0" />
                      {draft.code}
                    </p>
                    {inUse && <p class="text-sm">{t.metadataInUse}</p>}
                    {error && <p role="alert">{error}</p>}
                    <div class="modal-action">
                      {cryptocurrencies.some((currency) => currency.code === originalCode) && (
                        <button type="button" class="btn btn-ghost btn-sm mr-auto text-error" disabled={!!inUse} onClick={() => setDeleting(true)}>
                          {t.delete}
                        </button>
                      )}
                      <button type="button" class="btn" onClick={close}>
                        {t.cancel}
                      </button>
                      <button type="submit" class="btn btn-primary">
                        {t.save}
                      </button>
                    </div>
                  </fieldset>
                </form>
              ))
            )}
          </div>
        </dialog>
      )}
    </>
  );
}
