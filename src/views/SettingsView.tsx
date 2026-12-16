import { AssetTypeSettings } from '../components/AssetTypeSettings';
import { InstitutionSettings } from '../components/InstitutionSettings';
import { SettingsDialog } from '../components/SettingsDialog';
import { SettingsRow } from '../components/SettingsRow';
import { SnapshotSettings } from '../components/SnapshotSettings';
import { defaultCurrency } from '../configs';
import { defaultDateFormat } from '../dateFormat';
import { Flag } from '../components/Flag';
import { CalendarDays, Download, Upload, CircleDollarSign, Globe, Shapes, Landmark, Hash, Ellipsis } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useLanguage } from '../language';
import { institutions, assetTypes } from '../models/metadata';
import { useSettingsActions } from './useSettingsActions';
import { DataMoreView } from './DataMoreView';
import { MetadataMoreView } from './MetadataMoreView';
import type { SettingsViewProps } from './settingsTypes';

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

  const [showInstitutions, setShowInstitutions] = useState(false);
  const institutionButton = useRef<HTMLButtonElement>(null);
  const restoreInstitutionFocus = useRef(false);

  useEffect(() => {
    if (!showInstitutions && restoreInstitutionFocus.current) {
      institutionButton.current?.focus();
      restoreInstitutionFocus.current = false;
    }
  }, [showInstitutions]);

  const [moreView, setMoreView] = useState<'metadata' | 'data' | null>(null);
  const moreButton = useRef<HTMLButtonElement>(null);
  const metadataMoreButton = useRef<HTMLButtonElement>(null);
  const restoreMoreFocus = useRef(false);
  const restoreMetadataMoreFocus = useRef(false);

  useEffect(() => {
    if (moreView !== null) return;
    if (restoreMetadataMoreFocus.current) {
      metadataMoreButton.current?.focus();
      restoreMetadataMoreFocus.current = false;
    } else if (restoreMoreFocus.current) {
      moreButton.current?.focus();
      restoreMoreFocus.current = false;
    }
  }, [moreView]);

  const [showTypes, setShowTypes] = useState(false);
  const typesButton = useRef<HTMLButtonElement>(null);
  const restoreTypesFocus = useRef(false);

  useEffect(() => {
    if (!showTypes && restoreTypesFocus.current) {
      typesButton.current?.focus();
      restoreTypesFocus.current = false;
    }
  }, [showTypes]);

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

  if (moreView === 'metadata') {
    return (
      <MetadataMoreView
        assets={assets}
        catalogs={catalogs}
        customAssetTypes={customAssetTypes}
        customRates={customRates}
        savingVault={savingVault}
        onSaveUnits={onSaveUnits}
        onSaveCryptocurrencies={onSaveCryptocurrencies}
        onSaveRates={onSaveRates}
        onBack={() => setMoreView(null)}
      />
    );
  }

  if (moreView === 'data') {
    return (
      <DataMoreView
        assets={assets}
        snapshots={snapshots}
        savingVault={savingVault}
        saveVaultError={saveVaultError}
        saveAssets={saveAssets}
        onBack={() => setMoreView(null)}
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
          <SettingsRow
            ref={metadataMoreButton}
            disabled={busy || savingVault}
            onClick={() => {
              restoreMetadataMoreFocus.current = true;
              restoreMoreFocus.current = false;
              setMoreView('metadata');
            }}
            icon={Ellipsis}
            label={t.more}
          />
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
              setMoreView('data');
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
