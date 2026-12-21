import type { ComponentType } from 'preact';
import { AsyncView } from '../../components/AsyncView';
import { useLanguage } from '../../i18n/language';
import type { SettingsViewProps } from './settingsTypes';

type SettingsComponent = ComponentType<SettingsViewProps>;

let settingsViewPromise: Promise<SettingsComponent> | null = null;

export function loadSettingsView(): Promise<SettingsComponent> {
  settingsViewPromise ??= import('./SettingsView').then(
    ({ SettingsView }) => SettingsView,
    (error) => {
      settingsViewPromise = null;
      throw error;
    }
  );

  return settingsViewPromise;
}

interface LazySettingsViewProps extends SettingsViewProps {
  onReady?: () => void;
}

export function LazySettingsView({ onReady, ...props }: LazySettingsViewProps) {
  const { t } = useLanguage();

  return (
    <AsyncView load={loadSettingsView} componentProps={props} loadingLabel={t.loading} errorLabel={t.viewLoadFailed} retryLabel={t.retry} onReady={onReady} />
  );
}
