import { useLanguage } from '../../../i18n/language';
import { assetTypeGroups } from '../../../models/customAssetType';
import type { CustomUnitType } from '../../../models/customUnitType';

interface Props {
  draft: CustomUnitType;
  saving: boolean;
  inUse: boolean;
  existing: boolean;
  error: string;
  onChange: (unit: CustomUnitType) => void;
  onSave: () => Promise<void>;
  onDelete: () => void;
  onClose: () => void;
}

export function UnitTypeEditor({ draft, saving, inUse, existing, error, onChange, onSave, onDelete, onClose }: Props) {
  const { t } = useLanguage();
  const groups = { liquid: t.groupLiquid, market: t.groupMarket, tangible: t.groupTangible, other: t.other };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void onSave();
      }}
    >
      <fieldset disabled={saving} class="space-y-3">
        <dl class="metadata-details">
          <div>
            <dt>ID</dt>
            <dd>{draft.id}</dd>
          </div>
        </dl>
        <label class="fieldset">
          <span class="fieldset-label">{t.metadataName}</span>
          <input required class="input w-full" value={draft.displayName} onInput={(event) => onChange({ ...draft, displayName: event.currentTarget.value })} />
        </label>
        <label class="fieldset">
          <span class="fieldset-label">{t.assetTypeGroup}</span>
          <select
            class="select w-full"
            value={draft.displayGroupRawValue}
            onChange={(event) => onChange({ ...draft, displayGroupRawValue: event.currentTarget.value as CustomUnitType['displayGroupRawValue'] })}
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
            onInput={(event) => onChange({ ...draft, displayDescription: event.currentTarget.value })}
          />
        </label>
        {inUse && <p class="text-sm">{t.metadataInUse}</p>}
        {error && <p role="alert">{error}</p>}
        <div class="modal-action">
          {existing && (
            <button type="button" class="btn btn-ghost btn-sm mr-auto text-error" disabled={!!inUse} onClick={() => onDelete()}>
              {t.delete}
            </button>
          )}
          <button type="button" class="btn" onClick={onClose}>
            {t.cancel}
          </button>
          <button type="submit" class="btn btn-primary">
            {t.save}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
