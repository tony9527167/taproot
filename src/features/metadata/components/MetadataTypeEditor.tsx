import type { ComponentChildren } from 'preact';

import { useLanguage } from '@/i18n/language';
import { assetTypeGroups } from '@/models/customAssetType';
import type { CustomUnitType } from '@/models/customUnitType';
import { useMetadataTypeGroupNames } from './useMetadataTypeSettings';

interface Props<T extends CustomUnitType> {
  draft: T;
  saving: boolean;
  existing: boolean;
  inUse: boolean;
  inUseMessage: string;
  error: string;
  onChange: (draft: T) => void;
  onSave: () => Promise<void>;
  onDelete: () => void;
  onClose: () => void;
  children?: ComponentChildren;
}

export function MetadataTypeEditor<T extends CustomUnitType>({
  draft,
  saving,
  existing,
  inUse,
  inUseMessage,
  error,
  onChange,
  onSave,
  onDelete,
  onClose,
  children,
}: Props<T>) {
  const { t } = useLanguage();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void onSave();
      }}
    >
      <fieldset disabled={saving} class={children ? 'grid grid-cols-1 gap-3 sm:grid-cols-2' : 'space-y-3'}>
        <dl class="metadata-details sm:col-span-2">
          <div>
            <dt>ID</dt>
            <dd>{draft.id}</dd>
          </div>
        </dl>
        <label class="fieldset sm:col-span-2">
          <span class="fieldset-label">{t.metadataName}</span>
          <input
            autoFocus
            required
            type="text"
            class="input w-full"
            value={draft.displayName}
            onInput={(event) => onChange({ ...draft, displayName: event.currentTarget.value })}
          />
        </label>
        <MetadataTypeGroup draft={draft} onChange={onChange} />
        {children}
        <label class="fieldset sm:col-span-2">
          <span class="fieldset-label">{t.metadataDescription}</span>
          <textarea
            class="textarea w-full"
            value={draft.displayDescription}
            onInput={(event) => onChange({ ...draft, displayDescription: event.currentTarget.value })}
          />
        </label>
        {inUse && <p class="text-sm sm:col-span-2">{inUseMessage}</p>}
        {error && (
          <p role="alert" class="sm:col-span-2">
            {error}
          </p>
        )}
        <div class="modal-action sm:col-span-2">
          {existing && (
            <button type="button" class="btn btn-ghost mr-auto text-error" disabled={inUse} onClick={onDelete}>
              {t.delete}
            </button>
          )}
          <button type="button" class="btn" onClick={onClose}>
            {t.cancel}
          </button>
          <button type="submit" class="btn btn-primary">
            {saving ? t.saving : t.save}
          </button>
        </div>
      </fieldset>
    </form>
  );
}

function MetadataTypeGroup<T extends CustomUnitType>({ draft, onChange }: Pick<Props<T>, 'draft' | 'onChange'>) {
  const { t } = useLanguage();
  const groups = useMetadataTypeGroupNames();

  return (
    <label class="fieldset">
      <span class="fieldset-label">{t.assetTypeGroup}</span>
      <select
        class="select w-full"
        value={draft.displayGroupRawValue}
        onChange={(event) => {
          const group = assetTypeGroups.find((group) => group === event.currentTarget.value);
          if (group) {
            onChange({ ...draft, displayGroupRawValue: group });
          }
        }}
      >
        {assetTypeGroups.map((group) => (
          <option key={group} value={group}>
            {groups[group]}
          </option>
        ))}
      </select>
    </label>
  );
}
