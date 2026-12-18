import { LockKeyhole } from 'lucide-preact';
import { useLanguage } from '../../language';
import { useOnlineMetadata } from '../../onlineMetadata/context';
import type { MetadataKind } from '../../onlineMetadata/model';

export function OnlineMetadataDetails({ kind }: { kind: MetadataKind }) {
  const { t, language } = useLanguage();
  const { cache } = useOnlineMetadata();
  const entry = cache[kind];

  return (
    <>
      {entry && (
        <dl class="metadata-details mt-4">
          <div>
            <dt>{t.metadataSource}</dt>
            <dd>{entry.url}</dd>
          </div>
          <div>
            <dt>{t.metadataLastUpdated}</dt>
            <dd>{new Date(entry.fetchedAt).toLocaleString(language)}</dd>
          </div>
          {kind === 'exchangeRates' && entry.rateDate && (
            <div>
              <dt>{t.metadataRateDate}</dt>
              <dd>{entry.rateDate}</dd>
            </div>
          )}
        </dl>
      )}
      <p class="mt-4 flex items-center gap-2 text-sm text-base-content/65">
        <LockKeyhole size={16} class="shrink-0" aria-hidden="true" />
        {t.metadataReadOnly}
      </p>
    </>
  );
}
