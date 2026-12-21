import { createCustomIdentifier } from '../../../models/customType';
import { unitTypeMetadata } from '../../../models/metadata';
import { useOnlineMetadata } from '../../../onlineMetadata/context';
import { mergeUnitTypes } from '../../../onlineMetadata/merge';
import { MetadataRow } from './MetadataRow';
import { MetadataSection } from './MetadataSection';
import { BuiltInMetadataReadOnlyHint } from './BuiltInMetadataReadOnlyHint';
import { OnlineMetadataDetails } from './OnlineMetadataDetails';
import { ArrowLeft, Plus } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useLanguage } from '../../../i18n/language';
import type { Asset } from '../../../models/asset';
import type { CustomAssetType } from '../../../models/customAssetType';
import { UnitTypeEditor } from './UnitTypeEditor';
import type { CustomUnitType } from '../../../models/customUnitType';
import { assetUnitSearchNames, builtinAssetUnits, type UnitTypeMetadata } from '../../../models/assetMetadata';

interface Props {
  units: readonly CustomUnitType[];
  assets: readonly Asset[];
  assetTypes: readonly CustomAssetType[];
  saving: boolean;
  onSave: (units: readonly CustomUnitType[]) => Promise<boolean>;
  onBack: () => void;
}

function useUnitTypeSettings({ units, assets, assetTypes, saving, onSave }: Props) {
  const { t, language = 'en' } = useLanguage();
  const online = useOnlineMetadata();
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<CustomUnitType | null>(null);
  const [builtin, setBuiltin] = useState<(UnitTypeMetadata & { online?: boolean }) | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const working = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const onlineUnits = (online.data.unitTypes ?? []).filter((item) => !units.some((custom) => custom.id === item.id));
  const allUnits = mergeUnitTypes(units, onlineUnits);
  const open = draft !== null || builtin !== null;
  const inUse = draft && (assets.some((asset) => asset.unitType === draft.id) || assetTypes.some((type) => type.defaultUnitType === draft.id));
  const groups = { liquid: t.groupLiquid, market: t.groupMarket, tangible: t.groupTangible, other: t.other };

  useUnitTypeDialogLifecycle(open, notice, dialog, heading, setNotice);

  function close() {
    if (working.current || saving) {
      return;
    }
    setDraft(null);
    setBuiltin(null);
    setDeleting(false);
    setError('');
  }

  async function persist(remove = false) {
    if (!draft || saving || working.current || (remove && inUse)) {
      return;
    }
    if (!remove && !draft.displayName.trim()) {
      setError(t.metadataNameRequired);
      return;
    }
    const next = units.filter((item) => item.id !== draft.id);
    if (!remove) {
      next.push({ ...draft, displayName: draft.displayName.trim() });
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

  const rows = unitTypeMetadata(language, allUnits).filter((item) => {
    const aliases = builtinAssetUnits.filter((id) => id === item.id).map((id) => assetUnitSearchNames(id).join(' '));
    return `${item.id} ${item.name} ${item.description ?? ''} ${item.group} ${groups[item.group]} ${aliases.join(' ')}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  });

  return {
    t,
    heading,
    setError,
    setDraft,
    query,
    setQuery,
    notice,
    rows,
    groups,
    setBuiltin,
    open,
    dialog,
    deleting,
    setDeleting,
    close,
    builtin,
    draft,
    inUse,
    persist,
    error,
    units,
    onlineUnits,
  };
}

export function UnitTypeSettings(props: Props) {
  const state = useUnitTypeSettings(props);
  return <UnitTypeSettingsContent {...props} {...state} />;
}

type ContentProps = ReturnType<typeof useUnitTypeSettings> & Pick<Props, 'units' | 'saving' | 'onBack'>;

function UnitTypeSettingsContent(props: ContentProps) {
  const { t, heading, saving, setError, setDraft, query, setQuery, notice, rows, units, onlineUnits, setBuiltin, onBack } = props;
  const customIds = new Set<UnitTypeMetadata['id']>(units.map((unit) => unit.id));
  const onlineIds = new Set<UnitTypeMetadata['id']>(onlineUnits.map((unit) => unit.id));
  const sections = [
    { title: t.customRate, rows: rows.filter((item) => customIds.has(item.id)) },
    { title: t.online, rows: rows.filter((item) => onlineIds.has(item.id)) },
    { title: t.builtinTypes, rows: rows.filter((item) => !customIds.has(item.id) && !onlineIds.has(item.id)) },
  ];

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
            setDraft({ id: createCustomIdentifier(), displayName: '', displayDescription: '', displayGroupRawValue: 'tangible' });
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
      {sections.map((section) => (
        <MetadataSection key={section.title} title={section.title} count={section.rows.length}>
          {section.rows.map((item) => (
            <MetadataRow
              key={item.id}
              title={item.name}
              onClick={() => {
                setError('');

                const custom = units.find((unit) => unit.id === item.id);
                if (custom) {
                  setDraft({ ...custom });
                } else {
                  setBuiltin({ ...item, online: onlineUnits.some((unit) => unit.id === item.id) });
                }
              }}
            />
          ))}
        </MetadataSection>
      ))}
      {!rows.length && <p role="status">{t.noUnitsFound}</p>}
      <UnitTypeDialog {...props} />
    </>
  );
}

function UnitTypeDialog({
  t,
  saving,
  units,
  open,
  dialog,
  deleting,
  setDeleting,
  close,
  builtin,
  draft,
  inUse,
  persist,
  error,
  setDraft,
}: Pick<
  ContentProps,
  't' | 'saving' | 'units' | 'open' | 'dialog' | 'deleting' | 'setDeleting' | 'close' | 'builtin' | 'draft' | 'inUse' | 'persist' | 'error' | 'setDraft'
>) {
  const groups = { liquid: t.groupLiquid, market: t.groupMarket, tangible: t.groupTangible, other: t.other };
  return (
    <>
      {open && (
        <dialog
          ref={dialog}
          class="modal modal-middle"
          aria-labelledby="units-dialog-title"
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
            <h3 id="units-dialog-title" class="mb-4 text-lg font-semibold">
              {deleting ? t.delete : t.unitType}
            </h3>
            {builtin ? (
              <>
                <dl class="metadata-details">
                  <div>
                    <dt>ID</dt>
                    <dd>{builtin.id}</dd>
                  </div>
                  <div>
                    <dt>{t.metadataName}</dt>
                    <dd>{builtin.name}</dd>
                  </div>
                  <div>
                    <dt>{t.assetTypeGroup}</dt>
                    <dd>{groups[builtin.group]}</dd>
                  </div>
                </dl>
                {builtin.online ? <OnlineMetadataDetails kind="unitTypes" /> : <BuiltInMetadataReadOnlyHint />}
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
                <UnitTypeEditor
                  draft={draft}
                  saving={saving}
                  inUse={!!inUse}
                  existing={units.some((unit) => unit.id === draft.id)}
                  error={error}
                  onChange={setDraft}
                  onSave={persist}
                  onDelete={() => setDeleting(true)}
                  onClose={close}
                />
              ))
            )}
          </div>
        </dialog>
      )}
    </>
  );
}

function useUnitTypeDialogLifecycle(
  open: boolean,
  notice: string,
  dialog: { current: HTMLDialogElement | null },
  heading: { current: HTMLHeadingElement | null },
  setNotice: (notice: string) => void
) {
  useEffect(() => {
    heading.current?.focus();
  }, [heading]);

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
  }, [open, dialog, heading]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice, setNotice]);
}
