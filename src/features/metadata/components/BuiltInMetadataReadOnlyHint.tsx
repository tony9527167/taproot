import { LockKeyhole } from 'lucide-preact';
import { useLanguage } from '../../../i18n/language';

export function BuiltInMetadataReadOnlyHint() {
  const { t } = useLanguage();

  return (
    <p class="mt-4 flex items-center gap-2 text-sm text-base-content/65">
      <LockKeyhole size={16} class="shrink-0" aria-hidden="true" />
      {t.builtInMetadataReadOnly}
    </p>
  );
}
