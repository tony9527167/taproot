import { Globe } from 'lucide-preact';
import { useLanguage } from '../../../i18n/language';
import { useOnlineMetadata } from '../../../onlineMetadata/context';
import { SettingsRow } from '../../../components/settings/SettingsRow';
import type { Ref } from 'preact';

export function OnlineMetadataToggle({ onOpen, buttonRef }: { onOpen: () => void; buttonRef: Ref<HTMLButtonElement> }) {
  const { t } = useLanguage();
  const { config, configure, storageFailed } = useOnlineMetadata();

  return (
    <>
      <label class="flex cursor-pointer items-center gap-3 border-t border-base-300 p-4">
        <Globe size={20} class="shrink-0 text-teal-500" aria-hidden="true" />
        <span class="min-w-0 flex-1">
          <span class="block font-medium">{t.useOnlineMetadata}</span>
          <span class="block text-sm text-base-content/65">{t.onlineMetadataHint}</span>
        </span>
        <input
          class="toggle toggle-primary"
          type="checkbox"
          checked={config.enabled}
          onChange={(event) => configure({ ...config, enabled: event.currentTarget.checked })}
        />
      </label>
      {config.enabled && <SettingsRow ref={buttonRef} label={t.onlineMetadata} icon={Globe} onClick={onOpen} />}
      {storageFailed && (
        <p class="px-4 pb-4 text-sm" role="alert">
          {t.metadataStorageFailed}
        </p>
      )}
    </>
  );
}
