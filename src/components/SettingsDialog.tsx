import { defaultCurrency } from '../configs';
import { useLanguage } from '../language';
import { DateFormatPicker } from './DateFormatPicker';
import { PrimaryCurrencyPicker } from './PrimaryCurrencyPicker';
import { RegionPicker } from './RegionPicker';
import type { useSettingsActions } from '../views/useSettingsActions';
import type { SettingsViewProps } from '../views/settingsTypes';

interface SettingsDialogProps extends Pick<
  SettingsViewProps,
  'savingVault' | 'saveVaultError' | 'primaryCurrency' | 'onPrimaryCurrencyChange' | 'homeRegion' | 'onHomeRegionChange'
> {
  actions: ReturnType<typeof useSettingsActions>;
}

export function SettingsDialog({
  actions,
  savingVault,
  saveVaultError,
  primaryCurrency = defaultCurrency,
  onPrimaryCurrencyChange,
  homeRegion = 'US',
  onHomeRegionChange,
}: SettingsDialogProps) {
  const { t, setDateFormat } = useLanguage();
  const {
    action,
    dialog,
    close,
    submit,
    busy,
    pending,
    pendingTypes,
    pendingHistory,
    pendingInstitutions,
    pendingCatalogs,
    metadataOnly,
    metadataDownloaded,
    downloadMetadata,
    password,
    setPassword,
    error,
    exportFormat,
    setExportFormat,
    importMode,
    setImportMode,
    currentAssetCount,
    addedCount,
    updatedCount,
  } = actions;

  return (
    <>
      {action !== null && (
        <dialog
          ref={dialog}
          class="modal modal-middle"
          aria-labelledby="data-dialog-title"
          onCancel={(event) => {
            event.preventDefault();
            close();
          }}
        >
          <div class="modal-box bg-base-200">
            <h3 id="data-dialog-title" class="mb-4 text-lg font-semibold">
              {action === 'date'
                ? t.dateFormat
                : action === 'currency'
                  ? t.primaryCurrency
                  : action === 'region'
                    ? t.homeRegion
                    : action === 'export'
                      ? t.exportData
                      : t.importData}
            </h3>
            {action === 'date' ? (
              <>
                <DateFormatPicker
                  onChange={(format) => {
                    setDateFormat(format);
                    close();
                  }}
                />
                <div class="modal-action">
                  <button class="btn" type="button" onClick={close}>
                    {t.cancel}
                  </button>
                </div>
              </>
            ) : action === 'currency' && onPrimaryCurrencyChange ? (
              <>
                <p class="mb-4 text-sm text-base-content/65">{t.primaryCurrencyHint}</p>
                <PrimaryCurrencyPicker
                  value={primaryCurrency}
                  onChange={(currency) => {
                    onPrimaryCurrencyChange(currency);
                    close();
                  }}
                />
                <div class="modal-action">
                  <button class="btn" type="button" onClick={close}>
                    {t.cancel}
                  </button>
                </div>
              </>
            ) : action === 'region' && onHomeRegionChange ? (
              <>
                <p class="mb-4 text-sm text-base-content/65">{t.homeRegionHint}</p>
                <RegionPicker
                  value={homeRegion}
                  onChange={(region) => {
                    onHomeRegionChange(region);
                    close();
                  }}
                />
                <div class="modal-action">
                  <button class="btn" type="button" onClick={close}>
                    {t.cancel}
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={submit}>
                <fieldset disabled={busy || savingVault} class="flex flex-col gap-4">
                  {action === 'export' && (
                    <label class="fieldset">
                      <span class="fieldset-label">{t.exportFormat}</span>
                      <select
                        class="select w-full"
                        value={exportFormat}
                        onChange={(event) => setExportFormat(event.currentTarget.value as 'web' | 'csv' | 'tdf')}
                      >
                        <option value="web">{t.webBackup}</option>
                        <option value="csv">{t.csvBackup}</option>
                        <option value="tdf">{t.iosVault}</option>
                      </select>
                    </label>
                  )}
                  {action === 'confirm' && !metadataOnly && (
                    <label class="fieldset">
                      <span class="fieldset-label">{t.importMode}</span>
                      <select class="select w-full" value={importMode} onChange={(event) => setImportMode(event.currentTarget.value as 'replace' | 'merge')}>
                        <option value="replace">{t.replace}</option>
                        <option value="merge">{t.merge}</option>
                      </select>
                    </label>
                  )}
                  {action === 'confirm' ? (
                    <p>
                      {metadataOnly ? t.metadataRestoreHint : importMode === 'merge' ? t.mergeHint : t.restoreConfirmation} {pending.length}
                      <br />
                      {t.currentAssets}: {currentAssetCount} · {t.resultingAssets}: {importMode === 'merge' ? currentAssetCount + addedCount : pending.length}
                      {importMode === 'merge' && (
                        <>
                          <br />
                          {t.addedAssets}: {addedCount} · {t.updatedAssets}: {updatedCount}
                        </>
                      )}
                      <br />
                      {t.assetTypes}: {pendingTypes.length}
                      <br />
                      {t.historyTitle} ({pendingHistory.length})
                      <br />
                      {t.institutions}: {pendingInstitutions?.length ?? 0}
                      <br />
                      {t.unitTypes}: {pendingCatalogs?.unitTypes?.length ?? 0}
                      <br />
                      {t.cryptocurrencies}: {pendingCatalogs?.cryptocurrencies?.length ?? 0}
                      <br />
                      {t.exchangeRates}: {Object.keys(pendingCatalogs?.exchangeRates ?? {}).length}
                    </p>
                  ) : action === 'export' && exportFormat === 'csv' ? (
                    <p>{t.csvBackupHint}</p>
                  ) : (
                    <>
                      <p>{action === 'export' ? (exportFormat === 'tdf' ? t.iosVaultHint : t.exportPasswordHint) : t.importPasswordHint}</p>
                      <label class="fieldset">
                        <span class="fieldset-label text-base-content">
                          {action === 'export' && exportFormat !== 'tdf' ? t.optionalPassword : t.backupPassword}
                        </span>
                        <input
                          autoFocus
                          class="input w-full"
                          type="password"
                          autoComplete="off"
                          required={action === 'import' || exportFormat === 'tdf'}
                          value={password}
                          onInput={(event) => setPassword(event.currentTarget.value)}
                        />
                      </label>
                    </>
                  )}
                  {action === 'export' && exportFormat === 'tdf' && (
                    <div class="mt-3 space-y-2">
                      <p class="text-sm text-base-content/65">{t.metadataTransferHint}</p>
                      <button class="btn btn-outline" type="button" disabled={!password} onClick={() => void downloadMetadata()}>
                        {t.exportMetadata}
                      </button>
                      {metadataDownloaded && <p role="status">{t.metadataDownloaded}</p>}
                    </div>
                  )}
                  <div class="modal-action">
                    <button class="btn" type="button" onClick={close}>
                      {t.cancel}
                    </button>
                    <button
                      class={action === 'confirm' && importMode === 'replace' ? 'btn btn-error' : 'btn btn-primary'}
                      type="submit"
                      disabled={(action === 'import' || (action === 'export' && exportFormat === 'tdf')) && !password}
                    >
                      {action === 'export' ? t.exportData : action === 'confirm' ? (importMode === 'merge' ? t.merge : t.replace) : t.importData}
                    </button>
                  </div>
                </fieldset>
                {error && (
                  <p class="mt-4" role="alert">
                    {error}
                  </p>
                )}
                {action === 'confirm' && saveVaultError && (
                  <p class="mt-4" role="alert">
                    {t.assetSaveFailed}: {saveVaultError}
                  </p>
                )}
              </form>
            )}
          </div>
        </dialog>
      )}
    </>
  );
}
