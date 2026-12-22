import { Flag } from '@/components/icons/Flag';
import { SearchableSelect } from '@/components/inputs/SearchableSelect';
import { useLanguage } from '@/i18n/language';
import { institutionCategories, type Institution } from '@/models/institution';
import { regionCurrencies, regionDisplayName, regionSearchNames } from '@/preferences/homeRegion';
import { InstitutionCategoryIcon } from './InstitutionCategoryIcon';
import { useInstitutionCategoryNames } from './useInstitutionCategoryNames';
import type { MetadataTypeSettingsState } from './useMetadataTypeSettings';

export function InstitutionEditor({ state }: { state: MetadataTypeSettingsState<Institution> }) {
  const { t } = useLanguage();
  const { draft, busy } = state;

  if (!draft) {
    return null;
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void state.persist();
      }}
    >
      <fieldset disabled={busy} class="space-y-3">
        <dl class="metadata-details">
          <div>
            <dt>ID</dt>
            <dd>{draft.id}</dd>
          </div>
        </dl>
        <label class="fieldset">
          <span class="fieldset-label">{t.metadataName}</span>
          <input
            autoFocus
            class="input w-full"
            required
            value={draft.displayName}
            onInput={(event) => state.change({ ...draft, displayName: event.currentTarget.value })}
          />
        </label>
        <InstitutionOptions draft={draft} onChange={state.change} />
        <label class="fieldset">
          <span class="fieldset-label">{t.metadataDescription}</span>
          <textarea
            class="textarea w-full"
            value={draft.description ?? ''}
            onInput={(event) => state.change({ ...draft, description: event.currentTarget.value })}
          />
        </label>
        {state.inUse && <p class="text-sm">{t.metadataInUse}</p>}
        {state.error && <p role="alert">{state.error}</p>}
        <div class="modal-action">
          {state.existing && (
            <button
              type="button"
              class="btn btn-ghost mr-auto text-error"
              disabled={state.inUse}
              onClick={() => {
                state.setError('');
                state.setDeleting(true);
              }}
            >
              {t.delete}
            </button>
          )}
          <button type="button" class="btn" onClick={state.close}>
            {t.cancel}
          </button>
          <button type="submit" class="btn btn-primary">
            {busy ? t.saving : t.save}
          </button>
        </div>
      </fieldset>
    </form>
  );
}

function InstitutionOptions({ draft, onChange }: { draft: Institution; onChange: (draft: Institution) => void }) {
  const { t, language = 'en' } = useLanguage();
  const categories = useInstitutionCategoryNames();

  return (
    <>
      <SearchableSelect
        label={t.institutionRegion}
        value={draft.regionCode}
        displayValue={regionDisplayName(draft.regionCode, language)}
        options={Object.keys(regionCurrencies).map((code) => ({
          value: code,
          label: regionDisplayName(code, language),
          searchText: regionSearchNames(code).join(' '),
          leadingContent: <Flag code={code} class="h-full w-full" />,
        }))}
        emptyMessage={t.noRegionsFound}
        onChange={(regionCode) => onChange({ ...draft, regionCode })}
      />
      <SearchableSelect
        label={t.institutionCategory}
        value={draft.category ?? 'OTHER'}
        displayValue={categories[draft.category ?? 'OTHER']}
        options={institutionCategories.map((value) => ({ value, label: categories[value], leadingContent: <InstitutionCategoryIcon category={value} /> }))}
        emptyMessage={t.noInstitutionsFound}
        onChange={(category) => onChange({ ...draft, category })}
      />
    </>
  );
}
