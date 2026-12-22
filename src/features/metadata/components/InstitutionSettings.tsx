import { ArrowLeft, Plus, Search } from 'lucide-preact';

import { Flag } from '@/components/icons/Flag';
import { useLanguage } from '@/i18n/language';
import type { Asset } from '@/models/asset';
import { decodeInstitutions, institutionKey, type Institution } from '@/models/institution';
import { institutionSearchNames } from '@/models/institutionCatalog';
import { createInstitutionIdentifier, isCustomInstitutionIdentifier } from '@/models/institutionIdentifier';
import { institutions as metadataInstitutions } from '@/models/metadata';
import { useOnlineMetadata } from '@/onlineMetadata/context';
import { InstitutionDialog } from './InstitutionDialog';
import { MetadataRow } from './MetadataRow';
import { MetadataSection } from './MetadataSection';
import { useInstitutionCategoryNames } from './useInstitutionCategoryNames';
import { useMetadataTypeSettings } from './useMetadataTypeSettings';

interface Props {
  institutions: readonly Institution[];
  assets: readonly Asset[];
  saving: boolean;
  onSave: (institutions: readonly Institution[]) => Promise<boolean>;
  onBack: () => void;
}

function useInstitutionSettings({ institutions, assets, saving, onSave }: Props) {
  const { t, language = 'en' } = useLanguage();
  const online = useOnlineMetadata();
  const state = useMetadataTypeSettings({
    entries: institutions,
    saving,
    onSave: (entries) => onSave(decodeInstitutions(entries)),
    isInUse: (institution) => assets.some((asset) => asset.institution?.id === institution.id),
    nameRequired: t.metadataNameRequired,
    saveFailed: t.metadataSaveFailed,
    saved: t.metadataSaved,
  });
  const rows = metadataInstitutions(institutions, online.data.institutions, language).filter((item) =>
    `${item.id} ${item.regionCode} ${item.displayName} ${institutionSearchNames(item).join(' ')} ${item.description ?? ''}`
      .toLowerCase()
      .includes(state.query.trim().toLowerCase())
  );
  const customKeys = new Set(institutions.filter((item) => isCustomInstitutionIdentifier(item.id)).map(institutionKey));
  const onlineKeys = new Set((online.data.institutions ?? []).filter((item) => isCustomInstitutionIdentifier(item.id)).map(institutionKey));
  const sections = [
    { title: t.customRate, source: 'custom' as const, rows: rows.filter((item) => customKeys.has(institutionKey(item))) },
    { title: t.online, source: 'online' as const, rows: rows.filter((item) => !customKeys.has(institutionKey(item)) && onlineKeys.has(institutionKey(item))) },
    {
      title: t.builtinTypes,
      source: 'builtin' as const,
      rows: rows.filter((item) => !customKeys.has(institutionKey(item)) && !onlineKeys.has(institutionKey(item))),
    },
  ];

  function add() {
    state.open({
      id: createInstitutionIdentifier([...institutions, ...(online.data.institutions ?? [])].map((item) => item.id)),
      displayName: '',
      regionCode: 'US',
      description: '',
      category: 'OTHER',
    });
  }

  return { t, state, sections, rows, add };
}

export function InstitutionSettings(props: Props) {
  const { t, state, sections, rows, add } = useInstitutionSettings(props);
  const categories = useInstitutionCategoryNames();

  return (
    <>
      <header class="page-header">
        <div class="flex items-center gap-3">
          <button type="button" class="btn btn-ghost btn-square" aria-label={t.back} onClick={props.onBack}>
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <h2 ref={state.heading} tabIndex={-1}>
            {t.institutions}
          </h2>
        </div>
        <button type="button" class="btn btn-primary" disabled={state.busy} onClick={add}>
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
      {sections.map((section) => (
        <MetadataSection key={section.source} title={section.title} count={section.rows.length}>
          {section.rows.map((item) => {
            const category = categories[item.category ?? 'OTHER'];
            const title = item.displayName !== category ? `${category} - ${item.displayName}` : item.displayName;

            return (
              <MetadataRow
                key={institutionKey(item)}
                title={
                  <span class="flex items-center gap-3">
                    <span class="flex h-5 w-5 shrink-0 items-center justify-center" aria-hidden="true">
                      <Flag code={item.regionCode} class="h-full w-full" />
                    </span>
                    <span class="min-w-0">{title}</span>
                  </span>
                }
                description={item.description?.trim() ? <span class="mt-3 block">{item.description.trim()}</span> : undefined}
                onClick={() => state.open(item, section.source)}
              />
            );
          })}
        </MetadataSection>
      ))}
      {!rows.length && <p role="status">{t.noInstitutionsFound}</p>}
      <InstitutionDialog state={state} />
    </>
  );
}
