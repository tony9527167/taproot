import { BuiltInMetadataReadOnlyHint } from './BuiltInMetadataReadOnlyHint';
import { ArrowLeft, ChevronRight, Plus } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { regionFlag } from '../homeRegion';
import { useLanguage } from '../language';
import type { Asset } from '../models/asset';
import { decodeInstitution, institutionCategories, institutionKey, type Institution } from '../models/institution';
import { institutionCatalog } from '../models/institutionCatalog';
import { SearchableSelect } from './SearchableSelect';

interface Props {
  institutions: readonly Institution[];
  assets: readonly Asset[];
  saving: boolean;
  onSave: (institutions: readonly Institution[]) => Promise<boolean>;
  onBack: () => void;
}

export function InstitutionSettings({ institutions, assets, saving, onSave, onBack }: Props) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<Institution | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const working = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const readOnly = draft !== null && !draft.id.startsWith('custom:');
  const inUse = draft !== null && assets.some((asset) => asset.institution && institutionKey(asset.institution) === institutionKey(draft));
  const categoryNames = {
    bank: t.institutionBank,
    brokerage: t.institutionBrokerage,
    cryptoExchange: t.institutionCryptoExchange,
    paymentProvider: t.institutionPaymentProvider,
    wallet: t.institutionWallet,
    other: t.other,
  };

  useEffect(() => {
    heading.current?.focus();
  }, []);

  useEffect(() => {
    if (!draft) return;
    const previous = document.activeElement;
    const modal = dialog.current;
    modal?.showModal();
    return () => {
      modal?.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
      else heading.current?.focus();
    };
    // Keep the dialog and focus stable while its fields are edited.
  }, [draft !== null]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function close() {
    if (saving || working.current) return;
    setDraft(null);
    setConfirmDelete(false);
  }

  async function persist(deleting = false) {
    if (!draft || readOnly || working.current || saving || (deleting && inUse)) return;
    let normalized: Institution;
    try {
      normalized = decodeInstitution({ ...draft, displayName: draft.displayName.trim(), regionCode: draft.regionCode.trim() });
    } catch {
      setError(t.institutionInvalid);
      return;
    }
    const next = institutions.filter((item) => item.id !== draft.id);
    if (!deleting) next.push(normalized);
    working.current = true;
    setError('');
    try {
      if (await onSave(next)) {
        setDraft(null);
        setConfirmDelete(false);
        setNotice(t.metadataSaved);
      } else {
        setConfirmDelete(false);
        setError(t.metadataSaveFailed);
      }
    } catch {
      setConfirmDelete(false);
      setError(t.metadataSaveFailed);
    } finally {
      working.current = false;
    }
  }

  const rows = [...institutions, ...institutionCatalog].filter((item) =>
    `${item.id} ${item.regionCode} ${item.displayName} ${item.description ?? ''}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <>
      <header class="page-header">
        <div class="flex items-center gap-3">
          <button type="button" class="btn btn-ghost btn-square" aria-label={t.back} onClick={onBack}>
            <ArrowLeft size={20} />
          </button>
          <h2 ref={heading} tabIndex={-1}>
            {t.institutions}
          </h2>
        </div>
        <button
          type="button"
          class="btn btn-primary"
          disabled={saving}
          onClick={() => {
            setDraft({ id: `custom:${globalThis.crypto.randomUUID()}`, displayName: '', regionCode: 'US', description: '', category: 'other' });
            setError('');
            setConfirmDelete(false);
          }}
        >
          <Plus size={18} />
          {t.add}
        </button>
      </header>
      <input
        class="input mb-6 w-full"
        type="search"
        aria-label={t.search}
        placeholder={t.search}
        value={query}
        onInput={(event) => setQuery(event.currentTarget.value)}
      />
      {notice && (
        <p role="status" class="mb-4">
          {notice}
        </p>
      )}
      <ul class="divide-y divide-base-300 rounded-box border border-base-300 bg-base-200">
        {rows.map((item) => (
          <li key={institutionKey(item)}>
            <button
              type="button"
              class="flex w-full items-center gap-3 p-4 text-left hover:bg-base-300 focus-visible:outline focus-visible:outline-primary"
              onClick={() => {
                setDraft({ ...item });
                setError('');
                setConfirmDelete(false);
              }}
            >
              <span class="flex min-w-0 flex-1 items-center justify-between gap-3">
                <span class="min-w-0 flex-1 space-y-1 wrap-anywhere">
                  <span class="block">
                    <span class="text-sm text-base-content/65">{categoryNames[item.category ?? 'other']} · </span>
                    <span class="font-semibold">{item.displayName}</span>
                  </span>
                  {item.description?.trim() && <span class="block text-sm text-base-content/65">{item.description}</span>}
                </span>
                <span class="shrink-0 whitespace-nowrap text-right text-sm">
                  {item.regionCode} <span aria-hidden="true">{regionFlag(item.regionCode)}</span>
                </span>
              </span>
              <ChevronRight size={18} class="shrink-0" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      {!rows.length && <p role="status">{t.noInstitutionsFound}</p>}
      {draft && (
        <dialog
          ref={dialog}
          class="modal modal-middle"
          aria-labelledby="institution-title"
          onCancel={(event) => {
            event.preventDefault();
            if (confirmDelete) setConfirmDelete(false);
            else close();
          }}
        >
          <div class="modal-box bg-base-200">
            <h3 id="institution-title" class="mb-4 text-lg font-semibold">
              {confirmDelete ? t.delete : t.institutions}
            </h3>
            {confirmDelete ? (
              <>
                <p>{t.metadataDeleteConfirm.replace('{name}', draft.displayName)}</p>
                <div class="modal-action">
                  <button type="button" class="btn" disabled={saving} onClick={() => setConfirmDelete(false)}>
                    {t.cancel}
                  </button>
                  <button type="button" class="btn btn-error" disabled={saving || inUse} onClick={() => void persist(true)}>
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
                {readOnly ? (
                  <dl class="metadata-details">
                    <div>
                      <dt>ID</dt>
                      <dd>{draft.id}</dd>
                    </div>
                    <div>
                      <dt>{t.metadataName}</dt>
                      <dd>{draft.displayName}</dd>
                    </div>
                    <div>
                      <dt>{t.institutionRegion}</dt>
                      <dd>
                        {draft.regionCode}
                        <span aria-hidden="true" class="ml-1 text-3xl align-middle">
                          {regionFlag(draft.regionCode)}
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt>{t.metadataDescriptionLabel}</dt>
                      <dd>{draft.description ?? ''}</dd>
                    </div>
                    <div>
                      <dt>{t.institutionCategory}</dt>
                      <dd>{categoryNames[draft.category ?? 'other']}</dd>
                    </div>
                  </dl>
                ) : (
                  <>
                    <p class="mb-3 break-all text-sm text-base-content/65">{draft.id}</p>
                    <fieldset disabled={readOnly || saving} class="space-y-3">
                      <label class="fieldset">
                        <span class="fieldset-label">{t.metadataName}</span>
                        <input
                          class="input w-full"
                          required
                          value={draft.displayName}
                          onInput={(event) => setDraft({ ...draft, displayName: event.currentTarget.value })}
                        />
                      </label>
                      <label class="fieldset">
                        <span class="fieldset-label">{t.institutionRegion}</span>
                        <input
                          class="input w-full"
                          required
                          pattern="[A-Za-z]{2}"
                          maxLength={2}
                          value={draft.regionCode}
                          onInput={(event) => setDraft({ ...draft, regionCode: event.currentTarget.value.toUpperCase() })}
                        />
                      </label>
                      <label class="fieldset">
                        <span class="fieldset-label">{t.metadataDescription}</span>
                        <textarea
                          class="textarea w-full"
                          value={draft.description ?? ''}
                          onInput={(event) => setDraft({ ...draft, description: event.currentTarget.value })}
                        />
                      </label>
                      <SearchableSelect
                        label={t.institutionCategory}
                        value={draft.category ?? 'other'}
                        displayValue={categoryNames[draft.category ?? 'other']}
                        options={institutionCategories.map((value) => ({ value, label: categoryNames[value] }))}
                        emptyMessage={t.noInstitutionsFound}
                        onChange={(category) => setDraft({ ...draft, category })}
                      />
                    </fieldset>
                  </>
                )}
                {readOnly && <BuiltInMetadataReadOnlyHint />}
                {inUse && !readOnly && <p class="mt-3 text-sm">{t.metadataInUse}</p>}
                {error && (
                  <p role="alert" class="mt-3">
                    {error}
                  </p>
                )}
                <div class="modal-action">
                  {!readOnly && institutions.some((item) => item.id === draft.id) && (
                    <button type="button" class="btn btn-ghost btn-sm text-error mr-auto" disabled={saving || inUse} onClick={() => setConfirmDelete(true)}>
                      {t.delete}
                    </button>
                  )}
                  <button type="button" class="btn" disabled={saving} onClick={close}>
                    {t.cancel}
                  </button>
                  {!readOnly && (
                    <button type="submit" class="btn btn-primary" disabled={saving}>
                      {t.save}
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </dialog>
      )}
    </>
  );
}
