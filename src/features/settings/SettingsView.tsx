import { ArrowLeftRight, CalendarDays, CircleDollarSign, Download, Ellipsis, Globe, Hash, Landmark, Shapes, Upload } from 'lucide-preact';

import { routes, useAppRoute } from '@/app/routing/routing';
import { useRouteFocus } from '@/app/routing/useRouteFocus';
import { Flag } from '@/components/icons/Flag';
import { SettingsDialog } from '@/components/settings/SettingsDialog';
import { SettingsRow } from '@/components/settings/SettingsRow';
import { defaultCurrency } from '@/configs';
import { AssetTypeSettings } from '@/features/metadata/components/AssetTypeSettings';
import { CryptocurrencySettings } from '@/features/metadata/components/CryptocurrencySettings';
import { ExchangeRateSettings } from '@/features/metadata/components/ExchangeRateSettings';
import { FiatCurrencySettings } from '@/features/metadata/components/FiatCurrencySettings';
import { InstitutionSettings } from '@/features/metadata/components/InstitutionSettings';
import { OnlineMetadataToggle } from '@/features/metadata/components/OnlineMetadataToggle';
import { UnitTypeSettings } from '@/features/metadata/components/UnitTypeSettings';
import { SnapshotSettings } from '@/features/settings/components/SnapshotSettings';
import { effectiveExchangeRates } from '@/finance/effectiveExchangeRates';
import { useLanguage } from '@/i18n/language';
import { cryptocurrencyName, cryptocurrencyRates } from '@/models/cryptocurrency';
import { fiatCurrencyName } from '@/models/currency';
import { fiatCurrencyRates } from '@/models/fiatCurrency';
import type { CustomFiatCurrency } from '@/models/fiatCurrency';
import { assetTypes, assetUnits, cryptocurrencies, currencies, fiatCurrencies, institutions } from '@/models/metadata';
import { useOnlineMetadata } from '@/onlineMetadata/context';
import { mergeAssetTypes, mergeCryptocurrencies, mergeFiatCurrencies, mergeUnitTypes } from '@/onlineMetadata/merge';
import { defaultDateFormat } from '@/preferences/dateFormat';
import { fiatCurrencyCodeToRegionCode, regionDisplayName } from '@/preferences/homeRegion';
import { DataMoreView } from './DataMoreView';
import { OnlineMetadataView } from './OnlineMetadataView';
import type { SettingsViewProps } from './settingsTypes';
import { useSettingsActions } from './useSettingsActions';

export function SettingsView({
  assets,
  snapshotInterval = 'off',
  onSnapshotIntervalChange,
  snapshotCycleDay = 1,
  onSnapshotCycleDayChange,
  onClearHistory,
  savingVault,
  saveVaultError,
  saveAssets,
  homeRegion = 'US',
  onHomeRegionChange,
  customRates = {},
  onSaveRates,
  primaryCurrency = defaultCurrency,
  onPrimaryCurrencyChange,
  customAssetTypes = [],
  snapshots = [],
  customInstitutions,
  onSaveInstitutions,
  catalogs,
  onSaveUnitTypes,
  onSaveFiatCurrencies,
  onSaveCryptocurrencies,
  onSaveAssetTypes,
}: SettingsViewProps) {
  const { showFiatDecimals = true, setShowFiatDecimals, t, dateFormat = defaultDateFormat, language = 'en' } = useLanguage();
  const [route, navigate] = useAppRoute();
  const online = useOnlineMetadata();
  const effectiveAssetTypes = mergeAssetTypes(customAssetTypes, online.data.assetTypes);

  const effectiveCryptocurrencies = mergeCryptocurrencies(catalogs?.cryptocurrencies, online.data.cryptocurrencies);
  const effectiveFiatCurrencies: readonly CustomFiatCurrency[] = mergeFiatCurrencies(catalogs?.fiatCurrencies, online.data.fiatCurrencies);
  const effectiveUnitTypes = mergeUnitTypes(catalogs?.unitTypes, online.data.unitTypes);

  const showOnline = route === routes.onlineMetadata;
  const onlineButton = useRouteFocus(showOnline);

  const showSnapshots = route === routes.snapshots;
  const snapshotsButton = useRouteFocus(showSnapshots);

  const showInstitutions = route === routes.institutions;
  const institutionButton = useRouteFocus(showInstitutions);

  const showTypes = route === routes.assetTypes;
  const typesButton = useRouteFocus(showTypes);

  const showUnitTypes = route === routes.unitTypes;
  const unitsButton = useRouteFocus(showUnitTypes);

  const showFiat = route === routes.fiatCurrencies;
  const fiatButton = useRouteFocus(showFiat);

  const showCrypto = route === routes.cryptocurrencies;
  const cryptoButton = useRouteFocus(showCrypto);

  const showRates = route === routes.exchangeRates;
  const ratesButton = useRouteFocus(showRates);

  const showDataMore = route === routes.data;
  const moreButton = useRouteFocus(showDataMore);

  const actions = useSettingsActions({ assets, savingVault, saveAssets, customAssetTypes, snapshots, customInstitutions, catalogs });
  const { action, setAction, setPassword, busy, error, setError, fileInput, selectFile } = actions;

  if (showOnline) {
    return <OnlineMetadataView onBack={() => navigate(routes.settings)} />;
  }

  if (showSnapshots && onSnapshotIntervalChange && onSnapshotCycleDayChange && onClearHistory) {
    return (
      <SnapshotSettings
        interval={snapshotInterval}
        cycleStartDay={snapshotCycleDay}
        count={snapshots.length}
        saving={savingVault}
        onIntervalChange={onSnapshotIntervalChange}
        onDayChange={onSnapshotCycleDayChange}
        onClear={onClearHistory}
        onBack={() => {
          navigate(routes.settings);
        }}
      />
    );
  }

  if (showInstitutions && onSaveInstitutions) {
    return (
      <InstitutionSettings
        institutions={customInstitutions ?? []}
        assets={assets}
        saving={savingVault}
        onSave={onSaveInstitutions}
        onBack={() => {
          navigate(routes.settings);
        }}
      />
    );
  }

  if (showUnitTypes && onSaveUnitTypes) {
    return (
      <UnitTypeSettings
        unitTypes={catalogs?.unitTypes ?? []}
        assets={assets}
        assetTypes={effectiveAssetTypes}
        saving={savingVault}
        onSave={onSaveUnitTypes}
        onBack={() => {
          navigate(routes.settings);
        }}
      />
    );
  }

  if (showFiat) {
    return (
      <FiatCurrencySettings
        reservedCurrencyCodes={currencies(effectiveFiatCurrencies, effectiveCryptocurrencies)}
        fiatCurrencies={catalogs?.fiatCurrencies ?? []}
        assets={assets}
        saving={savingVault}
        onSave={onSaveFiatCurrencies}
        onBack={() => {
          navigate(routes.settings);
        }}
      />
    );
  }

  if (showCrypto && onSaveCryptocurrencies) {
    return (
      <CryptocurrencySettings
        reservedCurrencyCodes={currencies(effectiveFiatCurrencies, effectiveCryptocurrencies)}
        cryptocurrencies={catalogs?.cryptocurrencies ?? []}
        assets={assets}
        saving={savingVault}
        onSave={onSaveCryptocurrencies}
        onBack={() => {
          navigate(routes.settings);
        }}
      />
    );
  }

  if (showRates && onSaveRates) {
    return (
      <ExchangeRateSettings
        rates={customRates}
        fallbackRates={{ ...fiatCurrencyRates(catalogs?.fiatCurrencies), ...cryptocurrencyRates(catalogs?.cryptocurrencies) }}
        fiatCurrencies={effectiveFiatCurrencies}
        cryptocurrencies={effectiveCryptocurrencies}
        onSave={onSaveRates}
        onBack={() => {
          navigate(routes.settings);
        }}
      />
    );
  }

  if (showDataMore) {
    return (
      <DataMoreView
        assets={assets}
        snapshots={snapshots}
        customAssetTypes={customAssetTypes}
        customInstitutions={customInstitutions}
        catalogs={catalogs}
        savingVault={savingVault}
        saveVaultError={saveVaultError}
        saveAssets={saveAssets}
        onBack={() => navigate(routes.settings)}
      />
    );
  }

  if (showTypes && onSaveAssetTypes) {
    return (
      <AssetTypeSettings
        types={customAssetTypes}
        customUnits={catalogs?.unitTypes}
        assets={assets}
        saving={savingVault}
        saveError={saveVaultError}
        onSave={onSaveAssetTypes}
        onBack={() => {
          navigate(routes.settings);
        }}
      />
    );
  }

  return (
    <>
      <header class="page-header">
        <h2 data-page-heading tabIndex={-1}>
          {t.settings}
        </h2>
      </header>

      {(onPrimaryCurrencyChange || onHomeRegionChange) && (
        <div class="mb-6 divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
          {onPrimaryCurrencyChange && (
            <SettingsRow
              disabled={busy || savingVault}
              onClick={() => {
                setError('');
                setAction('currency');
              }}
              value={
                <>
                  <Flag code={fiatCurrencyCodeToRegionCode(primaryCurrency) ?? '🏳️'} class="mr-1 inline-block h-5 w-5 align-middle" />{' '}
                  {fiatCurrencyName(primaryCurrency, language, effectiveFiatCurrencies) ??
                    cryptocurrencyName(primaryCurrency, language, effectiveCryptocurrencies) ??
                    primaryCurrency}{' '}
                  ({primaryCurrency})
                </>
              }
              icon={CircleDollarSign}
              label={t.primaryCurrency}
            />
          )}
          {onHomeRegionChange && (
            <>
              <SettingsRow
                disabled={busy || savingVault}
                onClick={() => {
                  setError('');
                  setAction('region');
                }}
                value={
                  <>
                    <Flag code={homeRegion} class="mr-1 inline-block h-5 w-5 align-middle" /> {regionDisplayName(homeRegion, language)} ({homeRegion})
                  </>
                }
                icon={Globe}
                label={t.homeRegion}
              />
              <SettingsRow disabled={busy || savingVault} onClick={() => setAction('date')} value={dateFormat} icon={CalendarDays} label={t.dateFormat} />
            </>
          )}
        </div>
      )}
      <div class="mb-6 overflow-hidden rounded-box border border-base-300 bg-base-200">
        <label class="flex cursor-pointer items-center gap-3 p-4">
          <Hash size={20} class="text-teal-500" aria-hidden="true" />
          <span class="flex-1 font-medium">{t.useFiatDecimals}</span>
          <input
            type="checkbox"
            class="toggle toggle-primary"
            checked={showFiatDecimals}
            onChange={(event) => setShowFiatDecimals(event.currentTarget.checked)}
          />
        </label>
        <OnlineMetadataToggle buttonRef={onlineButton} onOpen={() => navigate(routes.onlineMetadata)} />
      </div>

      {onSnapshotIntervalChange && onSnapshotCycleDayChange && onClearHistory && (
        <div class="mb-6 rounded-box border border-base-300 bg-base-200">
          <SettingsRow
            ref={snapshotsButton}
            icon={CalendarDays}
            label={t.autoSnapshots}
            value={t[snapshotInterval]}
            disabled={busy || savingVault}
            onClick={() => navigate(routes.snapshots)}
          />
        </div>
      )}

      <section class="mb-6" aria-labelledby="rates-section-title">
        <h3 id="rates-section-title" class="mb-3 text-lg font-semibold">
          {t.metadata}
        </h3>
        <div class="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
          {onSaveAssetTypes && (
            <SettingsRow
              ref={typesButton}
              disabled={busy || savingVault}
              onClick={() => navigate(routes.assetTypes)}
              value={assetTypes(effectiveAssetTypes).length}
              icon={Shapes}
              label={t.assetTypes}
            />
          )}

          {onSaveInstitutions && (
            <SettingsRow
              ref={institutionButton}
              disabled={busy || savingVault}
              onClick={() => navigate(routes.institutions)}
              value={institutions(customInstitutions, online.data.institutions).length}
              icon={Landmark}
              label={t.institutions}
            />
          )}

          {onSaveUnitTypes && (
            <SettingsRow
              ref={unitsButton}
              disabled={savingVault}
              onClick={() => navigate(routes.unitTypes)}
              value={assetUnits(effectiveUnitTypes).length}
              icon={Hash}
              label={t.unitTypes}
            />
          )}

          <SettingsRow
            ref={fiatButton}
            disabled={savingVault}
            onClick={() => navigate(routes.fiatCurrencies)}
            icon={Globe}
            label={t.fiatCurrencies}
            value={fiatCurrencies(effectiveFiatCurrencies).length}
          />

          {onSaveCryptocurrencies && (
            <SettingsRow
              ref={cryptoButton}
              disabled={savingVault}
              onClick={() => navigate(routes.cryptocurrencies)}
              icon={CircleDollarSign}
              label={t.cryptocurrencies}
              value={cryptocurrencies(effectiveCryptocurrencies).length}
            />
          )}

          {onSaveRates && (
            <SettingsRow
              ref={ratesButton}
              disabled={savingVault}
              onClick={() => navigate(routes.exchangeRates)}
              value={currencies(effectiveFiatCurrencies, effectiveCryptocurrencies).length}
              icon={ArrowLeftRight}
              label={t.exchangeRates}
            />
          )}
        </div>
      </section>

      <section aria-labelledby="data-title">
        <h3 id="data-title" class="mb-3 text-lg font-semibold">
          {t.data}
        </h3>
        <div class="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
          <SettingsRow
            disabled={busy || savingVault}
            onClick={() => {
              setError('');
              setPassword('');
              setAction('export');
            }}
            icon={Upload}
            label={t.exportData}
          />
          <SettingsRow
            disabled={busy || savingVault}
            onClick={() => {
              setError('');
              fileInput.current?.click();
            }}
            icon={Download}
            label={t.importData}
          />
          <SettingsRow
            ref={moreButton}
            disabled={busy || savingVault}
            onClick={() => {
              navigate(routes.data);
            }}
            icon={Ellipsis}
            label={t.more}
          />
        </div>
        <input
          ref={fileInput}
          class="hidden"
          aria-label={t.backupFile}
          type="file"
          accept=".json,.csv,application/json,text/csv"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) {
              void selectFile(file);
            }
          }}
        />
      </section>

      <SettingsDialog
        fiatCurrencies={effectiveFiatCurrencies}
        cryptocurrencies={effectiveCryptocurrencies}
        rates={effectiveExchangeRates({ ...catalogs, exchangeRates: customRates }, online.rates)}
        actions={actions}
        savingVault={savingVault}
        saveVaultError={saveVaultError}
        primaryCurrency={primaryCurrency}
        onPrimaryCurrencyChange={onPrimaryCurrencyChange}
        homeRegion={homeRegion}
        onHomeRegionChange={onHomeRegionChange}
      />

      {(busy || savingVault) && <p role="status">{t.loading}</p>}

      {action === null && error && <p role="alert">{error}</p>}
    </>
  );
}
