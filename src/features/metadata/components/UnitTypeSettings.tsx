import { ArrowLeft, Plus } from 'lucide-preact';

import { useLanguage } from '@/i18n/language';
import type { Asset } from '@/models/asset';
import { assetUnitSearchNames, builtinAssetUnits } from '@/models/assetMetadata';
import type { CustomAssetType } from '@/models/customAssetType';
import type { CustomUnitType } from '@/models/customUnitType';
import { unitTypeMetadata } from '@/models/metadata';
import { createUnitTypeIdentifier } from '@/models/unitTypeIdentifier';
import { useOnlineMetadata } from '@/onlineMetadata/context';
import { mergeUnitTypes } from '@/onlineMetadata/merge';
import { MetadataRow } from './MetadataRow';
import { MetadataSection } from './MetadataSection';
import { MetadataTypeDialog } from './MetadataTypeDialog';
import { useMetadataTypeGroupNames, useMetadataTypeSettings } from './useMetadataTypeSettings';

interface Props {
  unitTypes: readonly CustomUnitType[];
  assets: readonly Asset[];
  assetTypes: readonly CustomAssetType[];
  saving: boolean;
  onSave: (units: readonly CustomUnitType[]) => Promise<boolean>;
  onBack: () => void;
}

function useUnitTypeSettings({ unitTypes, assets, assetTypes, saving, onSave }: Props) {
  const { t, language = 'en' } = useLanguage();
  const online = useOnlineMetadata();
  const state = useMetadataTypeSettings({
    entries: unitTypes,
    saving,
    onSave,
    isInUse: (unit) => assets.some((asset) => asset.unitType === unit.id) || assetTypes.some((type) => type.defaultUnitType === unit.id),
    nameRequired: t.metadataNameRequired,
    saveFailed: t.metadataSaveFailed,
    saved: t.metadataSaved,
  });
  const onlineUnits = (online.data.unitTypes ?? []).filter((item) => !unitTypes.some((custom) => custom.id === item.id));
  const allUnits = mergeUnitTypes(unitTypes, onlineUnits);
  const groups = useMetadataTypeGroupNames();
  const rows = unitTypeMetadata(language, allUnits).filter((item) => {
    const aliases = builtinAssetUnits.filter((id) => id === item.id).flatMap(assetUnitSearchNames);
    return `${item.id} ${item.name} ${item.description ?? ''} ${item.group} ${groups[item.group]} ${aliases.join(' ')}`
      .toLowerCase()
      .includes(state.query.trim().toLowerCase());
  });
  const customIds = new Set(unitTypes.map((unit) => unit.id));
  const onlineIds = new Set(onlineUnits.map((unit) => unit.id));
  const sections = [
    { title: t.customRate, source: 'custom' as const, rows: rows.filter((item) => customIds.has(item.id)) },
    { title: t.online, source: 'online' as const, rows: rows.filter((item) => onlineIds.has(item.id)) },
    { title: t.builtinTypes, source: 'builtin' as const, rows: rows.filter((item) => !customIds.has(item.id) && !onlineIds.has(item.id)) },
  ];

  function add() {
    state.open({
      id: createUnitTypeIdentifier([...unitTypes, ...onlineUnits].map((unit) => unit.id)),
      displayName: '',
      displayDescription: '',
      displayGroupRawValue: 'tangible',
    });
  }

  return { t, state, sections, add, rows };
}

export function UnitTypeSettings(props: Props) {
  const { t, state, sections, add, rows } = useUnitTypeSettings(props);

  return (
    <>
      <header class="page-header">
        <div class="flex items-center gap-3">
          <button type="button" class="btn btn-ghost btn-square" aria-label={t.back} onClick={props.onBack}>
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <h2 ref={state.heading} tabIndex={-1}>
            {t.unitTypes}
          </h2>
        </div>
        <button type="button" class="btn btn-primary" disabled={state.busy} onClick={add}>
          <Plus size={18} aria-hidden="true" />
          {t.add}
        </button>
      </header>
      <input
        type="search"
        class="input mb-6 w-full"
        aria-label={t.search}
        placeholder={t.search}
        value={state.query}
        onInput={(event) => state.setQuery(event.currentTarget.value)}
      />
      {state.notice && <p role="status">{state.notice}</p>}
      {sections.map((section) => (
        <MetadataSection key={section.source} title={section.title} count={section.rows.length}>
          {section.rows.map((item) => (
            <MetadataRow
              key={item.id}
              title={item.name}
              onClick={() =>
                state.open(
                  { id: item.id, displayName: item.name, displayDescription: item.description ?? '', displayGroupRawValue: item.group },
                  section.source
                )
              }
            />
          ))}
        </MetadataSection>
      ))}
      {!rows.length && <p role="status">{t.noUnitsFound}</p>}
      <MetadataTypeDialog
        state={state}
        kind="unitTypes"
        title={t.unitType}
        deleteMessage={t.metadataDeleteConfirm.replace('{name}', state.draft?.displayName ?? '')}
        inUseMessage={t.metadataInUse}
        confirmLabel={t.confirm}
        closeLabel={t.close}
      />
    </>
  );
}
