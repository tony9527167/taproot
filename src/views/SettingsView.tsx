import { FiatCurrencySettings } from '../components/FiatCurrencySettings';
import { builtinCurrencies } from '../models/currency';
import { cryptocurrencyRates } from '../models/cryptocurrency';
import { SnapshotSettings } from '../components/SnapshotSettings';
import { CryptocurrencySettings } from '../components/CryptocurrencySettings';
import { UnitTypeSettings } from '../components/UnitTypeSettings';
import { InstitutionSettings } from '../components/InstitutionSettings';
import { SettingsMoreView } from './SettingsMoreView';
import { AssetTypeSettings } from '../components/AssetTypeSettings';
import { ExchangeRateSettings } from '../components/ExchangeRateSettings';
import { SettingsDialog } from '../components/SettingsDialog';
import { SettingsRow } from '../components/SettingsRow';
import { defaultCurrency } from '../configs';
import { Flag } from '../components/Flag';
import { defaultDateFormat } from '../dateFormat';
import { CalendarDays, Download, Upload, CircleDollarSign, Globe, ArrowLeftRight, Shapes, Landmark, Hash, Ellipsis } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useLanguage } from '../language';
import { useSettingsActions } from './useSettingsActions';
import type { SettingsViewProps } from './settingsTypes';
import { assetTypes, assetUnits, institutions, cryptocurrencies, currencies } from '../models/metadata';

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
  onSaveUnits,
  onSaveCryptocurrencies,
  onSaveAssetTypes,
}: SettingsViewProps) {
  const { showFiatDecimals = true, setShowFiatDecimals, t, dateFormat = defaultDateFormat } = useLanguage();
  const [showSnapshots, setShowSnapshots] = useState(false);
  const snapshotsButton = useRef<HTMLButtonElement>(null);
  const restoreSnapshotsFocus = useRef(false);

  useEffect(() => {
    if (!showSnapshots && restoreSnapshotsFocus.current) {
      snapshotsButton.current?.focus();
      restoreSnapshotsFocus.current = false;
    }
  }, [showSnapshots]);

  const [showFiat, setShowFiat] = useState(false);
  const fiatButton = useRef<HTMLButtonElement>(null);
  const restoreFiatFocus = useRef(false);

  useEffect(() => {
    if (!showFiat && restoreFiatFocus.current) {
      fiatButton.current?.focus();
      restoreFiatFocus.current = false;
    }
  }, [showFiat]);

  const [showCrypto, setShowCrypto] = useState(false);
  const cryptoButton = useRef<HTMLButtonElement>(null);
  const restoreCryptoFocus = useRef(false);

  useEffect(() => {
    if (!showCrypto && restoreCryptoFocus.current) {
      cryptoButton.current?.focus();
      restoreCryptoFocus.current = false;
    }
  }, [showCrypto]);

  const [showUnits, setShowUnits] = useState(false);
  const unitsButton = useRef<HTMLButtonElement>(null);
  const restoreUnitsFocus = useRef(false);

  useEffect(() => {
    if (!showUnits && restoreUnitsFocus.current) {
      unitsButton.current?.focus();
      restoreUnitsFocus.current = false;
    }
  }, [showUnits]);

  const [showInstitutions, setShowInstitutions] = useState(false);
  const institutionButton = useRef<HTMLButtonElement>(null);
  const restoreInstitutionFocus = useRef(false);
  useEffect(() => {
    if (!showInstitutions && restoreInstitutionFocus.current) {
      institutionButton.current?.focus();
      restoreInstitutionFocus.current = false;
    }
  }, [showInstitutions]);
  const [showMore, setShowMore] = useState(false);
  const moreButton = useRef<HTMLButtonElement>(null);
  const restoreMoreFocus = useRef(false);
  const metadataMoreButton = useRef<HTMLButtonElement>(null);
  const restoreMetadataMoreFocus = useRef(false);

  useEffect(() => {
    if (showMore) return;
    if (restoreMetadataMoreFocus.current) {
      metadataMoreButton.current?.focus();
      restoreMetadataMoreFocus.current = false;
    } else if (restoreMoreFocus.current) {
      moreButton.current?.focus();
      restoreMoreFocus.current = false;
    }
  }, [showMore]);

  const [showTypes, setShowTypes] = useState(false);
  const typesButton = useRef<HTMLButtonElement>(null);
  const restoreTypesFocus = useRef(false);

  useEffect(() => {
    if (!showTypes && restoreTypesFocus.current) {
      typesButton.current?.focus();
      restoreTypesFocus.current = false;
    }
  }, [showTypes]);

  const [showRates, setShowRates] = useState(false);
  const ratesButton = useRef<HTMLButtonElement>(null);
  const restoreRatesFocus = useRef(false);

  useEffect(() => {
    if (!showRates && restoreRatesFocus.current) {
      ratesButton.current?.focus();
      restoreRatesFocus.current = false;
    }
  }, [showRates]);

  const actions = useSettingsActions({ assets, savingVault, saveAssets, customAssetTypes, snapshots, customInstitutions, catalogs, primaryCurrency });
  const { action, setAction, setPassword, busy, error, setError, restored, setRestored, fileInput, selectFile } = actions;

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
          restoreSnapshotsFocus.current = true;
          setShowSnapshots(false);
        }}
      />
    );
  }

  if (showFiat)
    return (
      <FiatCurrencySettings
        onBack={() => {
          restoreFiatFocus.current = true;
          setShowFiat(false);
        }}
      />
    );

  if (showCrypto && onSaveCryptocurrencies) {
    return (
      <CryptocurrencySettings
        cryptocurrencies={catalogs?.cryptocurrencies ?? []}
        assets={assets}
        saving={savingVault}
        onSave={onSaveCryptocurrencies}
        onBack={() => {
          restoreCryptoFocus.current = true;
          setShowCrypto(false);
        }}
      />
    );
  }

  if (showUnits && onSaveUnits) {
    return (
      <UnitTypeSettings
        units={catalogs?.unitTypes ?? []}
        assets={assets}
        assetTypes={customAssetTypes}
        saving={savingVault}
        onSave={onSaveUnits}
        onBack={() => {
          restoreUnitsFocus.current = true;
          setShowUnits(false);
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
          restoreInstitutionFocus.current = true;
          setShowInstitutions(false);
        }}
      />
    );
  }

  if (showMore) {
    return (
      <SettingsMoreView
        assets={assets}
        snapshots={snapshots}
        savingVault={savingVault}
        saveVaultError={saveVaultError}
        saveAssets={saveAssets}
        onBack={() => {
          restoreMoreFocus.current = true;
          setShowMore(false);
        }}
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
          restoreTypesFocus.current = true;
          setShowTypes(false);
        }}
      />
    );
  }

  if (showRates && onSaveRates) {
    return (
      <ExchangeRateSettings
        rates={customRates}
        fallbackRates={cryptocurrencyRates(catalogs?.cryptocurrencies)}
        cryptocurrencies={catalogs?.cryptocurrencies}
        onSave={onSaveRates}
        onBack={() => {
          restoreRatesFocus.current = true;
          setShowRates(false);
        }}
      />
    );
  }

  return (
    <>
      <header class="page-header">
        <h2>{t.settings}</h2>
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
              value={primaryCurrency}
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
                    <Flag code={homeRegion} class="mr-1 inline-block h-5 w-5 align-middle" /> {homeRegion}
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
      </div>
      {onSnapshotIntervalChange && onSnapshotCycleDayChange && onClearHistory && (
        <div class="mb-6 rounded-box border border-base-300 bg-base-200">
          <SettingsRow
            ref={snapshotsButton}
            icon={CalendarDays}
            label={t.autoSnapshots}
            value={t[snapshotInterval]}
            disabled={busy || savingVault}
            onClick={() => setShowSnapshots(true)}
          />
        </div>
      )}
      {
        <section class="mb-6" aria-labelledby="rates-section-title">
          <h3 id="rates-section-title" class="mb-3 text-lg font-semibold">
            {t.metadata}
          </h3>
          <div class="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
            {onSaveAssetTypes && (
              <SettingsRow
                ref={typesButton}
                disabled={busy || savingVault}
                onClick={() => setShowTypes(true)}
                value={assetTypes(customAssetTypes).length}
                icon={Shapes}
                label={t.assetTypes}
              />
            )}

            {onSaveInstitutions && (
              <SettingsRow
                ref={institutionButton}
                disabled={busy || savingVault}
                onClick={() => setShowInstitutions(true)}
                value={institutions(customInstitutions).length}
                icon={Landmark}
                label={t.institutions}
              />
            )}

            {onSaveUnits && (
              <SettingsRow
                ref={unitsButton}
                disabled={busy || savingVault}
                onClick={() => setShowUnits(true)}
                value={assetUnits(catalogs?.unitTypes).length}
                icon={Hash}
                label={t.unitTypes}
              />
            )}

            <SettingsRow
              ref={fiatButton}
              disabled={busy || savingVault}
              onClick={() => setShowFiat(true)}
              icon={Globe}
              label={t.fiatCurrencies}
              value={builtinCurrencies.length}
            />

            {onSaveCryptocurrencies && (
              <SettingsRow
                ref={cryptoButton}
                disabled={busy || savingVault}
                onClick={() => setShowCrypto(true)}
                icon={CircleDollarSign}
                label={t.cryptocurrencies}
                value={cryptocurrencies(catalogs?.cryptocurrencies).length}
              />
            )}

            {onSaveRates && (
              <SettingsRow
                ref={ratesButton}
                disabled={busy || savingVault}
                onClick={() => setShowRates(true)}
                value={currencies(catalogs?.cryptocurrencies).length}
                icon={ArrowLeftRight}
                label={t.exchangeRates}
              />
            )}

            <SettingsRow
              ref={metadataMoreButton}
              disabled={busy || savingVault}
              onClick={() => {
                restoreMetadataMoreFocus.current = true;
                restoreMoreFocus.current = false;
                setShowMore(true);
              }}
              icon={Ellipsis}
              label={t.more}
            />
          </div>
        </section>
      }
      <section aria-labelledby="data-title">
        <h3 id="data-title" class="mb-3 text-lg font-semibold">
          {t.data}
        </h3>
        <div class="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
          <SettingsRow
            disabled={busy || savingVault}
            onClick={() => {
              setError('');
              setRestored(false);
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
              setRestored(false);
              fileInput.current?.click();
            }}
            icon={Download}
            label={t.importData}
          />
          <SettingsRow
            ref={moreButton}
            disabled={busy || savingVault}
            onClick={() => {
              restoreMoreFocus.current = true;
              restoreMetadataMoreFocus.current = false;
              setShowMore(true);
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
          accept=".json,.csv,.tdf,application/json,text/csv,application/octet-stream"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void selectFile(file);
          }}
        />
      </section>
      <SettingsDialog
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
      {restored && <p role="status">{t.backupRestored}</p>}
    </>
  );
}
