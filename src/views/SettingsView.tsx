import { useLanguage } from '../language';

export function SettingsView() {
  const { t } = useLanguage();
  return (
    <>
      <header class="page-header">
        <div>
          <h2>{t.settings}</h2>
        </div>
      </header>
    </>
  );
}
