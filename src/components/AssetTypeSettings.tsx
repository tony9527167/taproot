import type { CustomUnitType } from '../models/customUnitType';
import { ArrowLeft, ChevronRight, LockKeyhole, Plus, Search, X } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useLanguage } from '../language';
import type { Asset } from '../models/asset';
import type { AssetType, BuiltinAssetType } from '../models/assetType';
import { assetTypeGroups, type CustomAssetType, type AssetTypeGroup } from '../models/customAssetType';
import { builtinAssetTypes, builtinAssetTypeGroups, builtinAssetUnits, assetTypeName, assetUnitName, defaultAssetUnit } from '../models/assetMetadata';
import type { AssetUnitType } from '../models/assetUnitType';
import { SearchableSelect } from './SearchableSelect';

interface Props {
  types: readonly CustomAssetType[];
  customUnits?: readonly CustomUnitType[];
  assets: readonly Asset[];
  saving: boolean;
  saveError: string;
  onSave: (types: readonly CustomAssetType[]) => Promise<boolean>;
  onBack: () => void;
}

export function AssetTypeSettings({ types, customUnits = [], assets, saving, saveError, onSave, onBack }: Props) {
  const { t, language = 'en' } = useLanguage();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<AssetType | 'new' | null>(null);
  const [id, setId] = useState<`custom:${string}`>('custom:');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [group, setGroup] = useState<AssetTypeGroup>('other');
  const [unit, setUnit] = useState<AssetUnitType>('unit');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const working = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const readOnly = editing !== null && editing !== 'new' && !editing.startsWith('custom:');
  const usage = assets.filter((asset) => asset.type === editing).length;
  const units: readonly AssetUnitType[] = [
    ...new Set([...builtinAssetUnits, ...customUnits.map((item) => item.id), ...(unit.startsWith('custom:') ? [unit] : [])]),
  ];
  const groupNames = { liquid: t.groupLiquid, market: t.groupMarket, tangible: t.groupTangible, other: t.other };

  useEffect(() => {
    heading.current?.focus();
  }, []);

  useEffect(() => {
    if (!editing) return;
    const previous = document.activeElement;
    const element = dialog.current;
    element?.showModal();
    return () => {
      element?.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
      else heading.current?.focus();
    };
  }, [editing]);

  function close() {
    if (saving || working.current) return;
    setEditing(null);
    setConfirmDelete(false);
  }

  function open(type: AssetType | 'new') {
    const custom = types.find((item) => item.id === type);
    setId(custom?.id ?? `custom:${globalThis.crypto.randomUUID()}`);
    setName(custom?.displayName ?? (type === 'new' ? '' : assetTypeName(type, language)));
    setDescription(custom?.displayDescription ?? '');
    setGroup(custom?.displayGroupRawValue ?? builtinAssetTypeGroups[type as BuiltinAssetType] ?? 'other');
    setUnit(custom?.defaultUnitType ?? defaultAssetUnit(type as AssetType));
    setError('');
    setConfirmDelete(false);
    setEditing(type);
  }

  async function persist(deleting = false) {
    if (working.current || saving || readOnly) return;
    if (deleting && usage > 0) return;
    if (!deleting && !name.trim()) {
      setError(t.assetTypeNameRequired);
      return;
    }
    const next = deleting
      ? types.filter((item) => item.id !== id)
      : [
          ...types.filter((item) => item.id !== id),
          {
            id,
            displayName: name.trim(),
            displayDescription: description,
            displayGroupRawValue: group,
            defaultUnitType: unit,
          },
        ];
    working.current = true;
    setError('');
    try {
      if (await onSave(next)) {
        setEditing(null);
        setConfirmDelete(false);
      } else setError(t.assetTypeSaveFailed);
    } catch {
      setError(t.assetTypeSaveFailed);
    } finally {
      working.current = false;
    }
  }

  const matches = (code: AssetType, text: string) =>
    `${code} ${text} ${assetTypeName(code, 'en')} ${assetTypeName(code, 'zh-CN')}`.toLowerCase().includes(query.trim().toLowerCase());
  const customRows = types.filter((type) => matches(type.id, `${type.displayName} ${type.displayDescription} ${groupNames[type.displayGroupRawValue]}`));
  const builtinRows = builtinAssetTypes.filter((type) => matches(type, assetTypeName(type, language)));

  function row(code: AssetType, label: string, secondary: string) {
    return (
      <li key={code}>
        <button
          type="button"
          class="flex w-full items-center gap-3 p-4 text-left hover:bg-base-300 focus-visible:outline focus-visible:outline-primary"
          onClick={() => open(code)}
        >
          <span class="min-w-0 flex-1">
            <span class="block font-semibold wrap-anywhere">{label}</span>
            <span class="block text-sm text-base-content/65 wrap-anywhere">{secondary}</span>
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </li>
    );
  }

  return (
    <>
      <header class="page-header">
        <div class="flex items-center gap-3">
          <button class="btn btn-ghost btn-square" type="button" aria-label={t.back} onClick={onBack}>
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <h2 ref={heading} tabIndex={-1}>
            {t.assetTypes}
          </h2>
        </div>
        <button class="btn btn-primary" type="button" disabled={saving} onClick={() => open('new')}>
          <Plus size={18} aria-hidden="true" />
          {t.add}
        </button>
      </header>
      <label class="input mb-6 flex w-full items-center gap-2">
        <Search size={18} aria-hidden="true" />
        <span class="sr-only">{t.searchAssetTypes}</span>
        <input type="search" value={query} placeholder={t.searchAssetTypes} onInput={(event) => setQuery(event.currentTarget.value)} />
      </label>
      {customRows.length > 0 && (
        <section class="mb-6" aria-labelledby="custom-types-title">
          <h3 id="custom-types-title" class="mb-2 text-sm font-semibold text-base-content/65">
            {t.customRate}
          </h3>
          <ul class="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
            {customRows.map((type) => row(type.id, type.displayName, groupNames[type.displayGroupRawValue]))}
          </ul>
        </section>
      )}
      {builtinRows.length > 0 && (
        <section aria-labelledby="builtin-types-title">
          <h3 id="builtin-types-title" class="mb-2 text-sm font-semibold text-base-content/65">
            {t.builtinTypes}
          </h3>
          <ul class="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
            {builtinRows.map((type) => row(type, assetTypeName(type, language), `${type} · ${groupNames[builtinAssetTypeGroups[type]]}`))}
          </ul>
        </section>
      )}
      {!customRows.length && !builtinRows.length && <p role="status">{t.noAssetTypesFound}</p>}
      {editing && (
        <dialog
          ref={dialog}
          class="modal modal-middle"
          aria-labelledby="type-dialog-title"
          onCancel={(event) => {
            event.preventDefault();
            if (saving || working.current) return;
            if (confirmDelete) setConfirmDelete(false);
            else close();
          }}
        >
          <div class="modal-box w-11/12 max-w-xl bg-base-200">
            <div class="mb-4 flex items-center justify-between gap-3">
              <h3 id="type-dialog-title" class="text-lg font-semibold">
                {confirmDelete ? t.delete : readOnly ? t.assetType : editing === 'new' ? t.add : t.edit}
              </h3>
              <button class="btn btn-ghost btn-sm btn-square" type="button" aria-label={t.close} disabled={saving} onClick={close}>
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            {readOnly ? (
              <>
                <dl class="space-y-3">
                  <div>
                    <dt class="text-sm text-base-content/65">ID</dt>
                    <dd>{editing}</dd>
                  </div>
                  <div>
                    <dt class="text-sm text-base-content/65">{t.metadataName}</dt>
                    <dd>{name}</dd>
                  </div>
                  <div>
                    <dt class="text-sm text-base-content/65">{t.assetTypeGroup}</dt>
                    <dd>{groupNames[group]}</dd>
                  </div>
                  <div>
                    <dt class="text-sm text-base-content/65">{t.defaultQuantityUnit}</dt>
                    <dd>{assetUnitName(unit, language, customUnits)}</dd>
                  </div>
                </dl>
                <p class="mt-4 flex items-center gap-2 text-sm text-base-content/65">
                  <LockKeyhole size={16} aria-hidden="true" />
                  {t.builtinTypeReadOnly}
                </p>
                <div class="modal-action">
                  <button autoFocus class="btn" type="button" onClick={close}>
                    {t.cancel}
                  </button>
                </div>
              </>
            ) : confirmDelete ? (
              <>
                <p>{t.deleteAssetTypeConfirmation.replace('{name}', name)}</p>
                {error && (
                  <p class="mt-3" role="alert">
                    {error} {saveError}
                  </p>
                )}
                <div class="modal-action">
                  <button autoFocus class="btn" type="button" disabled={saving} onClick={() => setConfirmDelete(false)}>
                    {t.cancel}
                  </button>
                  <button class="btn btn-error" type="button" disabled={saving || usage > 0} onClick={() => void persist(true)}>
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
                <fieldset class="grid grid-cols-1 gap-3 sm:grid-cols-2" disabled={saving}>
                  <label class="fieldset sm:col-span-2">
                    <span class="fieldset-label text-base-content">{t.metadataName}</span>
                    <input
                      autoFocus
                      class="input w-full"
                      type="text"
                      value={name}
                      onInput={(event) => {
                        setName(event.currentTarget.value);
                        setError('');
                      }}
                    />
                  </label>
                  <label class="fieldset">
                    <span class="fieldset-label text-base-content">{t.assetTypeGroup}</span>
                    <select class="select w-full" value={group} onChange={(event) => setGroup(event.currentTarget.value as AssetTypeGroup)}>
                      {assetTypeGroups.map((value) => (
                        <option value={value}>{groupNames[value]}</option>
                      ))}
                    </select>
                  </label>
                  <SearchableSelect
                    label={t.defaultQuantityUnit}
                    value={unit}
                    displayValue={assetUnitName(unit, language, customUnits)}
                    emptyMessage={t.noUnitsFound}
                    onChange={setUnit}
                    options={units.map((value) => ({
                      value,
                      label: assetUnitName(value, language, customUnits),
                      searchText: `${value} ${assetUnitName(value, 'en', customUnits)} ${assetUnitName(value, 'zh-CN', customUnits)}`,
                    }))}
                  />
                  <label class="fieldset sm:col-span-2">
                    <span class="fieldset-label text-base-content">{t.metadataDescription}</span>
                    <textarea class="textarea w-full" rows={3} value={description} onInput={(event) => setDescription(event.currentTarget.value)} />
                  </label>
                  <p class="text-xs text-base-content/65 wrap-anywhere sm:col-span-2">
                    ID: {id}
                    <br />
                    {t.stableAssetTypeIdHint}
                  </p>
                  {usage > 0 && <p class="text-sm text-base-content/65 sm:col-span-2">{t.assetTypeInUse.replace('{count}', String(usage))}</p>}
                  {error && (
                    <p class="sm:col-span-2" role="alert">
                      {error} {saveError}
                    </p>
                  )}
                  <div class="modal-action mt-1 flex-wrap sm:col-span-2">
                    {editing !== 'new' && (
                      <button
                        class="btn btn-ghost mr-auto text-error"
                        type="button"
                        disabled={usage > 0}
                        onClick={() => {
                          setError('');
                          setConfirmDelete(true);
                        }}
                      >
                        {t.delete}
                      </button>
                    )}
                    <button class="btn" type="button" onClick={close}>
                      {t.cancel}
                    </button>
                    <button class="btn btn-primary" type="submit">
                      {saving ? t.saving : t.save}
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
