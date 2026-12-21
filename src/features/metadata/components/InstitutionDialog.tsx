import { Flag } from '@/components/icons/Flag';
import { useLanguage } from '@/i18n/language';
import type { Institution } from '@/models/institution';
import { BuiltInMetadataReadOnlyHint } from './BuiltInMetadataReadOnlyHint';
import { InstitutionEditor } from './InstitutionEditor';
import { OnlineMetadataDetails } from './OnlineMetadataDetails';
import { useInstitutionCategoryNames } from './useInstitutionCategoryNames';
import { metadataDialogTitle } from './useMetadataTypeSettings';
import type { MetadataTypeSettingsState } from './useMetadataTypeSettings';

export function InstitutionDialog({ state }: { state: MetadataTypeSettingsState<Institution> }) {
  const { t } = useLanguage();
  const { draft, source, deleting, busy } = state;

  if (!draft) {
    return null;
  }

  return (
    <dialog
      ref={state.dialog}
      class="modal modal-middle"
      aria-labelledby="institution-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        state.cancel();
      }}
    >
      <div class="modal-box bg-base-200">
        <h3 id="institution-dialog-title" class="mb-4 text-lg font-semibold">
          {metadataDialogTitle(t, t.financialInstitution, state)}
        </h3>
        {source !== 'custom' ? (
          <>
            <InstitutionDetails institution={draft} />
            {source === 'online' ? <OnlineMetadataDetails kind="institutions" /> : <BuiltInMetadataReadOnlyHint />}
            <div class="modal-action">
              <button type="button" class="btn" onClick={state.close}>
                {t.cancel}
              </button>
            </div>
          </>
        ) : deleting ? (
          <>
            <p>{t.metadataDeleteConfirm.replace('{name}', draft.displayName)}</p>
            <div class="modal-action">
              <button type="button" class="btn" disabled={busy} onClick={() => state.setDeleting(false)}>
                {t.cancel}
              </button>
              <button type="button" class="btn btn-error" disabled={busy || state.inUse} onClick={() => void state.persist(true)}>
                {t.confirm}
              </button>
            </div>
          </>
        ) : (
          <InstitutionEditor state={state} />
        )}
      </div>
    </dialog>
  );
}

function InstitutionDetails({ institution }: { institution: Institution }) {
  const { t } = useLanguage();
  const categories = useInstitutionCategoryNames();

  return (
    <dl class="metadata-details">
      <div>
        <dt>ID</dt>
        <dd>{institution.id}</dd>
      </div>
      <div>
        <dt>{t.metadataName}</dt>
        <dd>{institution.displayName}</dd>
      </div>
      <div>
        <dt>{t.institutionRegion}</dt>
        <dd>{institution.regionCode}</dd>
      </div>
      <div>
        <dt>{t.regionFlags}</dt>
        <dd>
          <Flag code={institution.regionCode} class="ml-1 inline-block h-7 w-7 align-middle" />
        </dd>
      </div>
      <div>
        <dt>{t.metadataDescriptionLabel}</dt>
        <dd>{institution.description ?? ''}</dd>
      </div>
      <div>
        <dt>{t.institutionCategory}</dt>
        <dd>{categories[institution.category ?? 'OTHER']}</dd>
      </div>
    </dl>
  );
}
