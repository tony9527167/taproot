import { ArrowLeft, Plus, Search } from 'lucide-preact';

import { SearchableSelect } from '@/components/inputs/SearchableSelect';
import { useLanguage } from '@/i18n/language';
import type { Asset } from '@/models/asset';
import {
  assetTypeName,
  assetTypeSearchNames,
  assetUnitName,
  assetUnitSearchNames,
  builtinAssetTypeGroups,
  builtinAssetTypes,
  defaultAssetUnit,
} from '@/models/assetMetadata';
import { createAssetTypeIdentifier } from '@/models/assetTypeIdentifier';
import type { CustomAssetType } from '@/models/customAssetType';
import type { CustomUnitType } from '@/models/customUnitType';
import { assetUnits } from '@/models/metadata';
import { isCustomUnitTypeIdentifier } from '@/models/unitTypeIdentifier';
import { useOnlineMetadata } from '@/onlineMetadata/context';
import { mergeUnitTypes } from '@/onlineMetadata/merge';
import { AssetTypeIcon } from './AssetTypeIcon';
import { MetadataRow } from './MetadataRow';
import { MetadataTypeDialog } from './MetadataTypeDialog';
import { useMetadataTypeGroupNames, useMetadataTypeSettings } from './useMetadataTypeSettings';

interface Props {
  types: readonly CustomAssetType[];
  customUnits?: readonly CustomUnitType[];
  assets: readonly Asset[];
  saving: boolean;
  saveError: string;
  onSave: (types: readonly CustomAssetType[]) => Promise<boolean>;
  onBack: () => void;
}

function useAssetTypeSettings({ types, customUnits = [], assets, saving, onSave }: Props) {
  const { t, language = 'en' } = useLanguage();
  const online = useOnlineMetadata();
  const state = useMetadataTypeSettings({
    entries: types,
    saving,
    onSave,
    isInUse: (type) => assets.some((asset) => asset.type === type.id),
    nameRequired: t.assetTypeNameRequired,
    saveFailed: t.assetTypeSaveFailed,
    saved: t.metadataSaved,
  });
  const onlineTypes = (online.data.assetTypes ?? []).filter((item) => !types.some((custom) => custom.id === item.id));
  const allUnits = mergeUnitTypes(customUnits, online.data.unitTypes);
  const groups = useMetadataTypeGroupNames();
  const matches = (type: CustomAssetType) =>
    `${type.id} ${type.displayName} ${type.displayDescription} ${groups[type.displayGroupRawValue]} ${assetTypeSearchNames(type.id).join(' ')}`
      .toLowerCase()
      .includes(state.query.trim().toLowerCase());
  const builtinTypes = builtinAssetTypes.map((id) => ({
    id,
    displayName: assetTypeName(id, language),
    displayDescription: '',
    displayGroupRawValue: builtinAssetTypeGroups[id],
    defaultUnitType: defaultAssetUnit(id),
  }));
  const sections = [
    { title: t.customRate, source: 'custom' as const, rows: types.filter(matches) },
    { title: t.online, source: 'online' as const, rows: onlineTypes.filter(matches) },
    { title: t.builtinTypes, source: 'builtin' as const, rows: builtinTypes.filter(matches) },
  ];

  function add() {
    state.open({
      id: createAssetTypeIdentifier([...types, ...onlineTypes].map((item) => item.id)),
      displayName: '',
      displayDescription: '',
      displayGroupRawValue: 'other',
      defaultUnitType: 'unit',
    });
  }

  return { t, language, state, sections, allUnits, add, usage: assets.filter((asset) => asset.type === state.draft?.id).length };
}

type SettingsState = ReturnType<typeof useAssetTypeSettings>;

export function AssetTypeSettings(props: Props) {
  const settings = useAssetTypeSettings(props);
  const { t, state, sections, add } = settings;

  return (
    <>
      <header class="page-header">
        <div class="flex items-center gap-3">
          <button class="btn btn-ghost btn-square" type="button" aria-label={t.back} onClick={props.onBack}>
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <h2 ref={state.heading} tabIndex={-1}>
            {t.assetTypes}
          </h2>
        </div>
        <button class="btn btn-primary" type="button" disabled={state.busy} onClick={add}>
          <Plus size={18} aria-hidden="true" />
          {t.add}
        </button>
      </header>
      <label class="input mb-6 flex w-full items-center gap-2">
        <Search size={18} aria-hidden="true" />
        <span class="sr-only">{t.search}</span>
        <input type="search" value={state.query} placeholder={t.search} onInput={(event) => state.setQuery(event.currentTarget.value)} />
      </label>
      {state.notice && <p role="status">{state.notice}</p>}
      {sections
        .filter((section) => section.rows.length > 0)
        .map((section) => (
          <section key={section.source} class="mb-6" aria-labelledby={`${section.source}-types-title`}>
            <h3 id={`${section.source}-types-title`} class="mb-2 text-sm font-semibold text-base-content/65">
              {section.title}
            </h3>
            <ul class="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
              {section.rows.map((type) => (
                <MetadataRow
                  key={type.id}
                  leadingContent={<AssetTypeIcon type={type.id} />}
                  title={type.displayName}
                  onClick={() => state.open(type, section.source)}
                />
              ))}
            </ul>
          </section>
        ))}
      {sections.every((section) => !section.rows.length) && <p role="status">{t.noAssetTypesFound}</p>}
      <AssetTypeDialog {...settings} saveError={props.saveError} />
    </>
  );
}

function AssetTypeDialog({ t, language, state, allUnits, usage, saveError }: SettingsState & Pick<Props, 'saveError'>) {
  const draft = state.draft;
  const unit = draft?.defaultUnitType ?? 'unit';
  const unitOptions = [...new Set([...assetUnits(allUnits), ...(isCustomUnitTypeIdentifier(unit) ? [unit] : [])])];
  const title = state.source !== 'custom' ? t.assetType : state.existing ? t.edit : t.add;
  const errorState = { ...state, error: state.error ? `${state.error} ${saveError}`.trim() : '' };

  return (
    <MetadataTypeDialog
      state={errorState}
      kind="assetTypes"
      title={title}
      deleteMessage={t.deleteAssetTypeConfirmation.replace('{name}', draft?.displayName ?? '')}
      inUseMessage={t.assetTypeInUse.replace('{count}', String(usage))}
      confirmLabel={t.delete}
      closeLabel={t.cancel}
      readOnlyFields={
        <div>
          <dt>{t.defaultQuantityUnit}</dt>
          <dd>{assetUnitName(unit, language, allUnits)}</dd>
        </div>
      }
    >
      <SearchableSelect
        label={t.defaultQuantityUnit}
        value={unit}
        displayValue={assetUnitName(unit, language, allUnits)}
        emptyMessage={t.noUnitsFound}
        onChange={(defaultUnitType) => {
          if (draft) {
            state.change({ ...draft, defaultUnitType });
          }
        }}
        options={unitOptions.map((value) => ({
          value,
          label: assetUnitName(value, language, allUnits),
          searchText: `${value} ${assetUnitSearchNames(value).join(' ')} ${assetUnitName(value, language, allUnits)}`,
        }))}
      />
    </MetadataTypeDialog>
  );
}
