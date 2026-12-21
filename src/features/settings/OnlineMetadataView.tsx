import { ArrowLeft, Globe, RefreshCw } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { SettingsRow } from '../../components/settings/SettingsRow';
import { MetadataSourceDialog } from '../metadata/components/MetadataSourceDialog';
import { useLanguage } from '../../i18n/language';
import { useOnlineMetadata } from '../../onlineMetadata/context';
import { metadataKinds, sourceUrl, type MetadataKind } from '../../onlineMetadata/model';
import { localDateTime, localDateTimeFromUtc } from '../../preferences/dateFormat';

export function OnlineMetadataView({ onBack }: { onBack: () => void }) {
  const { t, dateFormat } = useLanguage();
  const { config, cache, refresh, busy, failed, storageFailed, notice } = useOnlineMetadata();
  const [editing, setEditing] = useState<MetadataKind | 'all' | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const hasSources = metadataKinds.some((kind) => config.sources[kind].enabled && sourceUrl(config, kind));

  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <>
      <header class="page-header">
        <div class="flex items-center gap-3">
          <button class="btn btn-ghost btn-square" type="button" aria-label={t.back} onClick={onBack}>
            <ArrowLeft size={20} />
          </button>
          <h2 ref={heading} tabIndex={-1}>
            {t.onlineMetadata}
          </h2>
        </div>
      </header>
      <h3 class="mb-3 text-lg font-semibold">{t.metadataSources}</h3>
      <div class="mb-6 divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
        <SettingsRow icon={Globe} label={t.allMetadata} description={config.url || t.metadataNotConfigured} onClick={() => setEditing('all')} />
        {metadataKinds.map((kind) => {
          const source = config.sources[kind];
          const entry = cache[kind]?.url === sourceUrl(config, kind) ? cache[kind] : undefined;
          const updated = entry ? localDateTime(entry.fetchedAt, dateFormat) : t.metadataNeverUpdated;

          return (
            <div key={kind}>
              <SettingsRow
                label={t[kind]}
                value={!source.enabled ? t.off : undefined}
                description={source.url || (config.url ? t.metadataUseAll : t.metadataNotConfigured)}
                onClick={() => setEditing(kind)}
              />
              <div class="flex items-center justify-between gap-3 px-4 pb-4">
                <div class="min-w-0 text-sm text-base-content/65">
                  <p>
                    {t.metadataLastUpdated}: {updated}
                  </p>

                  {entry?.updatedAtUtc && (
                    <p>
                      {t.metadataUpdatedAtUtc}: {localDateTimeFromUtc(entry.updatedAtUtc, dateFormat)}
                    </p>
                  )}
                  {failed.includes(kind) && <p role="alert">{t.metadataUpdateFailed}</p>}
                </div>

                <button
                  class="btn btn-ghost btn-square btn-sm shrink-0"
                  type="button"
                  disabled={!config.enabled || !source.enabled || !sourceUrl(config, kind) || busy}
                  aria-label={`${t.metadataUpdate}: ${t[kind]}`}
                  onClick={() => void refresh(kind)}
                >
                  <RefreshCw size={18} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <button class="btn btn-primary w-full" type="button" disabled={!config.enabled || !hasSources || busy} onClick={() => void refresh()}>
        {busy ? t.metadataUpdating : t.metadataUpdate}
      </button>
      {notice && (
        <p class="mt-3" role={notice === 'failure' ? 'alert' : 'status'}>
          {storageFailed ? t.metadataStorageFailed : notice === 'success' ? t.metadataUpdated : t.metadataUpdateFailed}
        </p>
      )}
      <p class="mt-4 text-sm text-base-content/65">{t.metadataPrivacy}</p>
      <p class="mt-3 text-sm text-base-content/65">{t.metadataPriority}</p>
      <p class="mt-3 text-sm">
        <a
          class="link link-primary"
          href="https://github.com/tony9527167/taproot/blob/master/docs/online-metadata.md"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t.metadataFormatDescription}
        </a>
      </p>
      {editing && <MetadataSourceDialog key={editing} kind={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
