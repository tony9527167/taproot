import { institutionSearchNames } from '../../../models/institutionCatalog';
import { InstitutionCategoryIcon } from './InstitutionCategoryIcon';
import { regionCurrencies, regionDisplayName, regionSearchNames } from '../../../preferences/homeRegion';
import { useOnlineMetadata } from '../../../onlineMetadata/context';
import { OnlineMetadataDetails } from './OnlineMetadataDetails';
import { MetadataSection } from './MetadataSection';
import { createCustomIdentifier } from '../../../models/customType';
import { MetadataRow } from './MetadataRow';
import { BuiltInMetadataReadOnlyHint } from './BuiltInMetadataReadOnlyHint';
import { ArrowLeft, Plus } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Flag } from '../../../components/icons/Flag';
import { useLanguage } from '../../../i18n/language';
import type { Asset } from '../../../models/asset';
import { decodeInstitution, institutionCategories, institutionKey, type Institution } from '../../../models/institution';
import { institutions as metadataInstitutions } from '../../../models/metadata';
import { SearchableSelect } from '../../../components/inputs/SearchableSelect';

interface Props {
  institutions: readonly Institution[];
  assets: readonly Asset[];
  saving: boolean;
  onSave: (institutions: readonly Institution[]) => Promise<boolean>;
  onBack: () => void;
}

export function InstitutionSettings({ institutions, assets, saving, onSave, onBack }: Props) {
  const { t, language } = useLanguage();
  const regionOptions = Object.keys(regionCurrencies).map((code) => ({
    value: code,
    label: regionDisplayName(code, language ?? 'en'),
    searchText: regionSearchNames(code).join(' '),
    leadingContent: <Flag code={code} class="h-full w-full" />,
  }));
  const online = useOnlineMetadata();
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<Institution | null>(null);
  const [onlineDetail, setOnlineDetail] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const working = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const isOnline = draft !== null && onlineDetail;
  const readOnly = draft !== null && (!draft.id.startsWith('_:') || isOnline);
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
    if (!draft) {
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
    // Keep the dialog and focus stable while its fields are edited.
  }, [draft !== null]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function close() {
    if (saving || working.current) {
      return;
    }
    setDraft(null);
    setConfirmDelete(false);
  }

  async function persist(deleting = false) {
    if (!draft || readOnly || working.current || saving || (deleting && inUse)) {
      return;
    }
    let normalized: Institution;
    try {
      normalized = decodeInstitution({ ...draft, displayName: draft.displayName.trim(), regionCode: draft.regionCode.trim() });
    } catch {
      setError(t.institutionInvalid);
      return;
    }
    const next = institutions.filter((item) => item.id !== draft.id);
    if (!deleting) {
      next.push(normalized);
    }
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

  const rows = metadataInstitutions(institutions, online.data.institutions, language ?? 'en').filter((item) =>
    `${item.id} ${item.regionCode} ${item.displayName} ${institutionSearchNames(item).join(' ')} ${item.description ?? ''}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  const customKeys = new Set(institutions.map(institutionKey));
  const onlineKeys = new Set((online.data.institutions ?? []).map(institutionKey));
  const groups = [
    { title: t.customRate, rows: rows.filter((item) => customKeys.has(institutionKey(item))) },
    { title: t.online, rows: rows.filter((item) => !customKeys.has(institutionKey(item)) && onlineKeys.has(institutionKey(item))) },
    { title: t.builtinTypes, rows: rows.filter((item) => !customKeys.has(institutionKey(item)) && !onlineKeys.has(institutionKey(item))) },
  ];

  const row = (item: Institution) => {
    const category = categoryNames[item.category ?? 'other'];
    const title = item.displayName != category ? `${category} - ${item.displayName}` : item.displayName;

    return (
      <MetadataRow
        key={institutionKey(item)}
        title={
          <span class="flex items-center gap-3">
            <span class="flex h-5 w-5 shrink-0 items-center justify-center" aria-hidden="true">
              <Flag code={item.regionCode} class="h-full w-full" />
            </span>
            <span class="min-w-0">{title}</span>
          </span>
        }
        description={item.description?.trim() ? <span class="mt-3 block">{item.description.trim()}</span> : undefined}
        onClick={() => {
          setOnlineDetail(!customKeys.has(institutionKey(item)) && onlineKeys.has(institutionKey(item)));
          setDraft({ ...item });
          setError('');
          setConfirmDelete(false);
        }}
      />
    );
  };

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
            setOnlineDetail(false);
            setDraft({ id: createCustomIdentifier(), displayName: '', regionCode: 'US', description: '', category: 'other' });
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
      {groups.map((group) => (
        <MetadataSection key={group.title} title={group.title} count={group.rows.length}>
          {group.rows.map(row)}
        </MetadataSection>
      ))}
      {!rows.length && <p role="status">{t.noInstitutionsFound}</p>}
      {draft && (
        <dialog
          ref={dialog}
          class="modal modal-middle"
          aria-labelledby="institution-dialog-title"
          onCancel={(event) => {
            event.preventDefault();
            if (confirmDelete) {
              setConfirmDelete(false);
            } else {
              close();
            }
          }}
        >
          <div class="modal-box bg-base-200">
            <h3 id="institution-dialog-title" class="mb-4 text-lg font-semibold">
              {confirmDelete ? t.delete : t.financialInstitution}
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
                      <dd>{draft.regionCode}</dd>
                    </div>

                    <div>
                      <dt>{t.regionFlags}</dt>
                      <dd>
                        <Flag code={draft.regionCode} class="ml-1 inline-block h-7 w-7 align-middle" />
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
                      <SearchableSelect
                        label={t.institutionRegion}
                        value={draft.regionCode}
                        displayValue={regionDisplayName(draft.regionCode, language ?? 'en')}
                        options={regionOptions}
                        emptyMessage={t.noRegionsFound}
                        onChange={(regionCode) => setDraft({ ...draft, regionCode })}
                      />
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
                        options={institutionCategories.map((value) => ({
                          value,
                          label: categoryNames[value],
                          leadingContent: <InstitutionCategoryIcon category={value} />,
                        }))}
                        emptyMessage={t.noInstitutionsFound}
                        onChange={(category) => setDraft({ ...draft, category })}
                      />
                    </fieldset>
                  </>
                )}
                {readOnly && (isOnline ? <OnlineMetadataDetails kind="institutions" /> : <BuiltInMetadataReadOnlyHint />)}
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
