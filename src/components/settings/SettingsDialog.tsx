import type { CurrencyOptionsProps } from '@/components/inputs/useCurrencyOptions';
import { defaultCurrency } from '@/configs';
import { DateFormatPicker } from '@/features/settings/components/DateFormatPicker';
import { PrimaryCurrencyPicker } from '@/features/settings/components/PrimaryCurrencyPicker';
import { RegionPicker } from '@/features/settings/components/RegionPicker';
import type { SettingsViewProps } from '@/features/settings/settingsTypes';
import type { useSettingsActions } from '@/features/settings/useSettingsActions';
import { useLanguage } from '@/i18n/language';

interface SettingsDialogProps
  extends
    CurrencyOptionsProps,
    Pick<SettingsViewProps, 'savingVault' | 'saveVaultError' | 'primaryCurrency' | 'onPrimaryCurrencyChange' | 'homeRegion' | 'onHomeRegionChange'> {
  actions: ReturnType<typeof useSettingsActions>;
}

export function SettingsDialog({
  actions,
  fiatCurrencies,
  cryptocurrencies,
  rates,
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
                  fiatCurrencies={fiatCurrencies}
                  cryptocurrencies={cryptocurrencies}
                  rates={rates}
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
                    <fieldset class="fieldset">
                      <legend class="fieldset-label">{t.exportFormat}</legend>
                      <div class="flex gap-4">
                        {(['json', 'csv'] as const).map((format) => (
                          <label class="flex items-center gap-2" key={format}>
                            <input
                              class="radio"
                              type="radio"
                              name="exportFormat"
                              value={format}
                              checked={exportFormat === format}
                              onChange={() => setExportFormat(format)}
                            />
                            {format.toUpperCase()}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}
                  {action === 'confirm' && !metadataOnly && currentAssetCount > 0 && (
                    <fieldset class="fieldset">
                      <legend class="fieldset-label">{t.importMode}</legend>
                      <div class="flex gap-4">
                        {(['replace', 'merge'] as const).map((mode) => (
                          <label class="flex items-center gap-2" key={mode}>
                            <input
                              class="radio"
                              type="radio"
                              name="importMode"
                              value={mode}
                              checked={importMode === mode}
                              onChange={() => setImportMode(mode)}
                            />
                            {t[mode]}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}
                  {action === 'confirm' ? (
                    <p>
                      {metadataOnly
                        ? t.metadataRestoreHint
                        : currentAssetCount === 0
                          ? t.assets + ':'
                          : importMode === 'merge'
                            ? t.mergeHint
                            : t.restoreConfirmation}{' '}
                      {pending.length}
                      {currentAssetCount > 0 && (
                        <>
                          <br />
                          {t.currentAssets}: {currentAssetCount} · {t.resultingAssets}:{' '}
                          {importMode === 'merge' ? currentAssetCount + addedCount : pending.length}
                        </>
                      )}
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
                      <p>{action === 'export' ? t.exportPasswordHint : t.importPasswordHint}</p>
                      <label class="fieldset">
                        <span class="fieldset-label text-base-content">{action === 'export' ? t.optionalPassword : t.backupPassword}</span>
                        <input
                          autoFocus
                          class="input w-full"
                          type="password"
                          autoComplete="off"
                          required={action === 'import'}
                          value={password}
                          onInput={(event) => setPassword(event.currentTarget.value)}
                        />
                      </label>
                    </>
                  )}
                  <div class="modal-action">
                    <button class="btn" type="button" onClick={close}>
                      {t.cancel}
                    </button>
                    <button
                      class={action === 'confirm' && currentAssetCount > 0 && importMode === 'replace' ? 'btn btn-error' : 'btn btn-primary'}
                      type="submit"
                      disabled={action === 'import' && !password}
                    >
                      {action === 'export'
                        ? t.exportData
                        : action === 'confirm' && currentAssetCount > 0
                          ? importMode === 'merge'
                            ? t.merge
                            : t.replace
                          : t.importData}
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
