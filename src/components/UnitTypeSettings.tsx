import { BuiltInMetadataReadOnlyHint } from './BuiltInMetadataReadOnlyHint';
import { ArrowLeft, ChevronRight, Plus } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useLanguage } from '../language';
import type { Asset } from '../models/asset';
import type { CustomAssetType } from '../models/customAssetType';
import { assetTypeGroups } from '../models/customAssetType';
import type { CustomUnitType } from '../models/customUnitType';
import { assetUnitName, builtinAssetUnits } from '../models/assetMetadata';

interface Props {
  units: readonly CustomUnitType[];
  assets: readonly Asset[];
  assetTypes: readonly CustomAssetType[];
  saving: boolean;
  onSave: (units: readonly CustomUnitType[]) => Promise<boolean>;
  onBack: () => void;
}

export function UnitTypeSettings({ units, assets, assetTypes, saving, onSave, onBack }: Props) {
  const { t, language = 'en' } = useLanguage();
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<CustomUnitType | null>(null);
  const [builtin, setBuiltin] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const working = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const open = draft !== null || builtin !== '';
  const inUse = draft && (assets.some((asset) => asset.unitType === draft.id) || assetTypes.some((type) => type.defaultUnitType === draft.id));
  const groups = { liquid: t.groupLiquid, market: t.groupMarket, tangible: t.groupTangible, other: t.other };

  useEffect(() => {
    heading.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const modal = dialog.current;
    modal?.showModal();
    return () => {
      modal?.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
      else heading.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function close() {
    if (working.current || saving) return;
    setDraft(null);
    setBuiltin('');
    setDeleting(false);
    setError('');
  }

  async function persist(remove = false) {
    if (!draft || saving || working.current || (remove && inUse)) return;
    if (!remove && !draft.displayName.trim()) {
      setError(t.metadataNameRequired);
      return;
    }
    const next = units.filter((item) => item.id !== draft.id);
    if (!remove) next.push({ ...draft, displayName: draft.displayName.trim() });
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
    ...units.map((unit) => ({ id: unit.id, name: unit.displayName, description: unit.displayDescription })),
    ...builtinAssetUnits.map((unit) => ({
      id: unit,
      name: assetUnitName(unit, language),
      description: `${assetUnitName(unit, 'en')} ${assetUnitName(unit, 'zh-CN')}`,
    })),
  ].filter((item) => `${item.id} ${item.name} ${item.description}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <>
      <header class="page-header">
        <div class="flex items-center gap-3">
          <button type="button" class="btn btn-ghost btn-square" aria-label={t.back} onClick={onBack}>
            <ArrowLeft size={20} />
          </button>
          <h2 ref={heading} tabIndex={-1}>
            {t.unitTypes}
          </h2>
        </div>
        <button
          type="button"
          class="btn btn-primary"
          disabled={saving}
          onClick={() => {
            setError('');
            setDraft({ id: `custom:${globalThis.crypto.randomUUID()}`, displayName: '', displayDescription: '', displayGroupRawValue: 'tangible' });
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
      <ul class="divide-y divide-base-300 rounded-box border border-base-300 bg-base-200">
        {rows.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              class="flex w-full items-center gap-3 p-4 text-left hover:bg-base-300 focus-visible:outline focus-visible:outline-primary"
              onClick={() => {
                setError('');
                const custom = units.find((unit) => unit.id === item.id);
                if (custom) setDraft({ ...custom });
                else setBuiltin(item.id);
              }}
            >
              <span class="flex-1">
                <span class="block font-semibold">{item.name}</span>
                <span class="block text-sm text-base-content/65">
                  {item.id} · {item.description}
                </span>
              </span>
              <ChevronRight size={18} />
            </button>
          </li>
        ))}
      </ul>
      {!rows.length && <p role="status">{t.noUnitsFound}</p>}
      {open && (
        <dialog
          ref={dialog}
          class="modal modal-middle"
          aria-labelledby="units-title"
          onCancel={(event) => {
            event.preventDefault();
            if (deleting) setDeleting(false);
            else close();
          }}
        >
          <div class="modal-box bg-base-200">
            <h3 id="units-title" class="mb-4 text-lg font-semibold">
              {deleting ? t.delete : t.unitTypes}
            </h3>
            {builtin ? (
              <>
                <dl class="metadata-details">
                  <div>
                    <dt>ID</dt>
                    <dd>{builtin}</dd>
                  </div>
                  <div>
                    <dt>{t.metadataName}</dt>
                    <dd>{assetUnitName(builtin as (typeof builtinAssetUnits)[number], language)}</dd>
                  </div>
                </dl>
                <BuiltInMetadataReadOnlyHint />
                <div class="modal-action">
                  <button type="button" class="btn" onClick={close}>
                    {t.close}
                  </button>
                </div>
              </>
            ) : (
              draft &&
              (deleting ? (
                <>
                  <p>{t.metadataDeleteConfirm.replace('{name}', draft.displayName)}</p>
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
                    <label class="fieldset">
                      <span class="fieldset-label">{t.metadataName}</span>
                      <input
                        required
                        class="input w-full"
                        value={draft.displayName}
                        onInput={(event) => setDraft({ ...draft, displayName: event.currentTarget.value })}
                      />
                    </label>
                    <label class="fieldset">
                      <span class="fieldset-label">{t.assetTypeGroup}</span>
                      <select
                        class="select w-full"
                        value={draft.displayGroupRawValue}
                        onChange={(event) => setDraft({ ...draft, displayGroupRawValue: event.currentTarget.value as CustomUnitType['displayGroupRawValue'] })}
                      >
                        {assetTypeGroups.map((group) => (
                          <option value={group}>{groups[group]}</option>
                        ))}
                      </select>
                    </label>
                    <label class="fieldset">
                      <span class="fieldset-label">{t.metadataDescription}</span>
                      <textarea
                        class="textarea w-full"
                        value={draft.displayDescription}
                        onInput={(event) => setDraft({ ...draft, displayDescription: event.currentTarget.value })}
                      />
                    </label>
                    <p class="break-all text-xs text-base-content/65">{draft.id}</p>
                    {inUse && <p class="text-sm">{t.metadataInUse}</p>}
                    {error && <p role="alert">{error}</p>}
                    <div class="modal-action">
                      {units.some((unit) => unit.id === draft.id) && (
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
