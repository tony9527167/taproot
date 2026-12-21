import { LockKeyhole } from 'lucide-preact';
import { useLanguage } from '../../../i18n/language';
import { useOnlineMetadata } from '../../../onlineMetadata/context';
import type { MetadataKind } from '../../../onlineMetadata/model';
import { localDateTime, localDateTimeFromUtc } from '../../../preferences/dateFormat';

export function OnlineMetadataDetails({ kind }: { kind: MetadataKind }) {
  const { t, dateFormat } = useLanguage();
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
            <dd>{localDateTime(entry.fetchedAt, dateFormat)}</dd>
          </div>

          {entry.updatedAtUtc && (
            <div>
              <dt>{t.metadataUpdatedAtUtc}</dt>
              <dd>{localDateTimeFromUtc(entry.updatedAtUtc, dateFormat)}</dd>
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
