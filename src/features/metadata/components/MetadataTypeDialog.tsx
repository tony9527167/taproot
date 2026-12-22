import { X } from 'lucide-preact';
import type { ComponentChildren } from 'preact';

import { useLanguage } from '@/i18n/language';
import type { CustomUnitType } from '@/models/customUnitType';
import { BuiltInMetadataReadOnlyHint } from './BuiltInMetadataReadOnlyHint';
import { MetadataTypeEditor } from './MetadataTypeEditor';
import { OnlineMetadataDetails } from './OnlineMetadataDetails';
import { metadataDialogTitle, useMetadataTypeGroupNames } from './useMetadataTypeSettings';
import type { MetadataTypeSettingsState } from './useMetadataTypeSettings';

interface Props<T extends CustomUnitType> {
  state: MetadataTypeSettingsState<T>;
  kind: 'assetTypes' | 'unitTypes';
  singularName: string;
  deleteMessage: string;
  inUseMessage: string;
  confirmLabel: string;
  closeLabel: string;
  readOnlyFields?: ComponentChildren;
  children?: ComponentChildren;
}

export function MetadataTypeDialog<T extends CustomUnitType>({
  state,
  kind,
  singularName,
  deleteMessage,
  inUseMessage,
  confirmLabel,
  closeLabel,
  readOnlyFields,
  children,
}: Props<T>) {
  const { t } = useLanguage();
  const { draft, source, deleting, busy, error } = state;
  const titleId = `${kind}-dialog-title`;
  const title = metadataDialogTitle(t, singularName, state);

  if (!draft) {
    return null;
  }

  return (
    <dialog
      ref={state.dialog}
      class="modal modal-middle"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        state.cancel();
      }}
    >
      <div class={`modal-box bg-base-200 ${kind === 'assetTypes' ? 'w-11/12 max-w-xl' : ''}`}>
        <div class="mb-4 flex items-center justify-between gap-3">
          <h3 id={titleId} class="text-lg font-semibold">
            {title}
          </h3>
          {kind === 'assetTypes' && (
            <button type="button" class="btn btn-ghost btn-sm btn-square" aria-label={t.close} disabled={busy} onClick={state.close}>
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>
        {source !== 'custom' ? (
          <MetadataTypeDetails state={state} kind={kind} closeLabel={closeLabel}>
            {readOnlyFields}
          </MetadataTypeDetails>
        ) : deleting ? (
          <>
            <p>{deleteMessage}</p>
            <div class="modal-action">
              <button type="button" class="btn" disabled={busy} onClick={() => state.setDeleting(false)}>
                {t.cancel}
              </button>
              <button type="button" class="btn btn-error" disabled={busy || state.inUse} onClick={() => void state.persist(true)}>
                {confirmLabel}
              </button>
            </div>
          </>
        ) : (
          <MetadataTypeEditor
            draft={draft}
            saving={busy}
            existing={state.existing}
            inUse={state.inUse}
            inUseMessage={inUseMessage}
            error={error}
            onChange={state.change}
            onSave={state.persist}
            onDelete={() => {
              state.setError('');
              state.setDeleting(true);
            }}
            onClose={state.close}
          >
            {children}
          </MetadataTypeEditor>
        )}
      </div>
    </dialog>
  );
}

function MetadataTypeDetails<T extends CustomUnitType>({ state, kind, closeLabel, children }: Pick<Props<T>, 'state' | 'kind' | 'closeLabel' | 'children'>) {
  const { t } = useLanguage();
  const groups = useMetadataTypeGroupNames();
  const { draft, source } = state;
  if (!draft) {
    return null;
  }

  return (
    <>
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
          <dt>{t.assetTypeGroup}</dt>
          <dd>{groups[draft.group]}</dd>
        </div>
        {children}
      </dl>
      {source === 'online' ? <OnlineMetadataDetails kind={kind} /> : <BuiltInMetadataReadOnlyHint />}
      <div class="modal-action">
        <button type="button" class="btn" onClick={state.close}>
          {closeLabel}
        </button>
      </div>
    </>
  );
}
