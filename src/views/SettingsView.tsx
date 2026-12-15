import type { Snapshot } from '../models/snapshot';
import { AssetTypeSettings } from '../components/AssetTypeSettings';
import type { CustomAssetType } from '../models/customAssetType';
import { ExchangeRateSettings } from '../components/ExchangeRateSettings';
import type { CustomExchangeRates } from '../finance/customExchangeRates';
import { PrimaryCurrencyPicker } from '../components/PrimaryCurrencyPicker';
import { RegionPicker } from '../components/RegionPicker';
import { defaultCurrency } from '../configs';
import { regionFlag, type HomeRegion } from '../homeRegion';
import { DateFormatPicker } from '../components/DateFormatPicker';
import { defaultDateFormat, localDateTime } from '../dateFormat';
import { CalendarDays, Download, Upload, ChevronRight, CircleDollarSign, Globe, ArrowLeftRight, Shapes } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useLanguage } from '../language';
import type { Asset } from '../models/asset';
import type { BuiltinAssetCurrency } from '../models/assetCurrency';
import { exportBackup, importBackupDocument, parseBackup, MAX_BACKUP_BYTES } from '../storage/vaultBackup';

interface SettingsViewProps {
  snapshots?: readonly Snapshot[];
  customAssetTypes?: readonly CustomAssetType[];
  onSaveAssetTypes?: (types: readonly CustomAssetType[]) => Promise<boolean>;
  customRates?: CustomExchangeRates;
  onSaveRates?: (rates: CustomExchangeRates) => void;
  primaryCurrency?: BuiltinAssetCurrency;
  onPrimaryCurrencyChange?: (currency: BuiltinAssetCurrency) => void;
  homeRegion?: HomeRegion;
  onHomeRegionChange?: (region: HomeRegion) => void;
  assets: readonly Asset[];
  savingVault: boolean;
  saveVaultError: string;
  saveAssets: (assets: readonly Asset[], customAssetTypes?: readonly CustomAssetType[], snapshots?: readonly Snapshot[]) => Promise<boolean>;
}

type Action = 'date' | 'currency' | 'region' | 'export' | 'import' | 'confirm' | null;

export function SettingsView({
  assets,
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
  onSaveAssetTypes,
}: SettingsViewProps) {
  const { t, dateFormat = defaultDateFormat, setDateFormat } = useLanguage();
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
  const [action, setAction] = useState<Action>(null);
  const [password, setPassword] = useState('');
  const [backup, setBackup] = useState('');
  const [pendingHistory, setPendingHistory] = useState<Snapshot[]>([]);
  const [pendingTypes, setPendingTypes] = useState<CustomAssetType[]>([]);
  const [pending, setPending] = useState<Asset[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [restored, setRestored] = useState(false);
  const working = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (action === null) return;
    const previousFocus = document.activeElement;
    const modal = dialog.current;
    modal?.showModal();
    return () => {
      modal?.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [action]);

  function close() {
    if (working.current || savingVault) return;
    setAction(null);
    setPassword('');
    setBackup('');
    setPending([]);
    setPendingTypes([]);
    setPendingHistory([]);
    setError('');
  }

  async function run(task: () => Promise<void>) {
    if (working.current || savingVault) return;
    working.current = true;
    setBusy(true);
    setError('');
    setRestored(false);
    try {
      await task();
    } catch {
      setError(t.backupFailed);
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  async function download() {
    await run(async () => {
      const text = await exportBackup(assets, password, customAssetTypes, snapshots);
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `taproot-backup-${localDateTime(Date.now(), dateFormat).split(' ')[0].replaceAll('/', '-')}.json`;
      document.body.append(anchor);
      try {
        anchor.click();
      } finally {
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setPassword('');
      setAction(null);
    });
  }

  async function selectFile(file: File) {
    await run(async () => {
      if (file.size > MAX_BACKUP_BYTES) throw new Error('Backup too large.');
      const text = await file.text();
      const envelope = parseBackup(text);
      if ('payload' in envelope) {
        const document = await importBackupDocument(text);
        setPending(document.assets);
        setPendingTypes(document.customAssetTypes);
        setPendingHistory(document.snapshots);
        setAction('confirm');
      } else {
        setBackup(text);
        setPassword('');
        setAction('import');
      }
    });
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (action === 'export') {
      await download();
    } else if (action === 'import') {
      if (!password) return;
      await run(async () => {
        const document = await importBackupDocument(backup, password);
        setPending(document.assets);
        setPendingTypes(document.customAssetTypes);
        setPendingHistory(document.snapshots);
        setPassword('');
        setBackup('');
        setAction('confirm');
      });
    } else if (action === 'confirm') {
      await run(async () => {
        if (await saveAssets(pending, pendingTypes, pendingHistory)) {
          setPending([]);
          setPendingTypes([]);
          setPendingHistory([]);
          setAction(null);
          setRestored(true);
        }
      });
    }
  }

  if (showTypes && onSaveAssetTypes) {
    return (
      <AssetTypeSettings
        types={customAssetTypes}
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
      {onPrimaryCurrencyChange && (
        <section class="mb-6" aria-labelledby="general-title">
          <h3 id="general-title" class="mb-3 text-lg font-semibold">
            {t.general}
          </h3>
          <div class="overflow-hidden rounded-box border border-base-300 bg-base-200">
            <button
              class="flex w-full items-center gap-3 p-4 text-left hover:bg-base-300 disabled:opacity-50"
              type="button"
              disabled={busy || savingVault}
              onClick={() => {
                setError('');
                setAction('currency');
              }}
            >
              <CircleDollarSign size={20} aria-hidden="true" />
              <span class="flex-1">{t.primaryCurrency}</span>
              <span class="text-sm text-base-content/65">{primaryCurrency}</span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </section>
      )}
      {onHomeRegionChange && (
        <section class="mb-6" aria-labelledby="region-title">
          <h3 id="region-title" class="mb-3 text-lg font-semibold">
            {t.languageAndRegion}
          </h3>
          <div class="overflow-hidden rounded-box border border-base-300 bg-base-200">
            <button
              class="flex w-full items-center gap-3 p-4 text-left hover:bg-base-300 disabled:opacity-50"
              type="button"
              disabled={busy || savingVault}
              onClick={() => {
                setError('');
                setAction('region');
              }}
            >
              <Globe size={20} aria-hidden="true" />
              <span class="flex-1">{t.homeRegion}</span>
              <span class="text-sm text-base-content/65">
                <span aria-hidden="true">{regionFlag(homeRegion)}</span> {homeRegion}
              </span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
            <button
              class="flex w-full items-center gap-3 border-t border-base-300 p-4 text-left hover:bg-base-300 disabled:opacity-50"
              type="button"
              disabled={busy || savingVault}
              onClick={() => setAction('date')}
            >
              <CalendarDays size={20} aria-hidden="true" />
              <span class="flex-1">{t.dateFormat}</span>
              <span class="text-sm text-base-content/65">{dateFormat}</span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </section>
      )}
      {(onSaveRates || onSaveAssetTypes) && (
        <section class="mb-6" aria-labelledby="rates-section-title">
          <h3 id="rates-section-title" class="mb-3 text-lg font-semibold">
            {t.metadata}
          </h3>
          <div class="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
            {onSaveAssetTypes && (
              <button
                ref={typesButton}
                type="button"
                disabled={busy || savingVault}
                class="flex w-full items-center gap-3 p-4 text-left hover:bg-base-300 disabled:opacity-50"
                onClick={() => setShowTypes(true)}
              >
                <Shapes size={20} aria-hidden="true" />
                <span class="flex-1">{t.assetTypes}</span>
                <span class="text-sm text-base-content/65">{customAssetTypes.length}</span>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            )}
            {onSaveRates && (
              <button
                ref={ratesButton}
                type="button"
                disabled={busy || savingVault}
                class="flex w-full items-center gap-3 p-4 text-left hover:bg-base-300 disabled:opacity-50"
                onClick={() => setShowRates(true)}
              >
                <ArrowLeftRight size={20} aria-hidden="true" />
                <span class="flex-1">{t.exchangeRates}</span>
                <span class="text-sm text-base-content/65">
                  {Object.keys(customRates).length} {t.customRates}
                </span>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      )}
      <section aria-labelledby="data-title">
        <h3 id="data-title" class="mb-3 text-lg font-semibold">
          {t.data}
        </h3>
        <div class="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
          <button
            class="flex w-full items-center gap-3 p-4 text-left hover:bg-base-300 disabled:opacity-50"
            type="button"
            disabled={busy || savingVault}
            onClick={() => {
              setError('');
              setRestored(false);
              setPassword('');
              setAction('export');
            }}
          >
            <Upload size={20} aria-hidden="true" />
            <span class="flex-1">{t.exportData}</span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <button
            class="flex w-full items-center gap-3 p-4 text-left hover:bg-base-300 disabled:opacity-50"
            type="button"
            disabled={busy || savingVault}
            onClick={() => {
              setError('');
              setRestored(false);
              fileInput.current?.click();
            }}
          >
            <Download size={20} aria-hidden="true" />
            <span class="flex-1">{t.importData}</span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
        <input
          ref={fileInput}
          class="hidden"
          aria-label={t.backupFile}
          type="file"
          accept=".json,application/json"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void selectFile(file);
          }}
        />
      </section>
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
                  {action === 'confirm' ? (
                    <p>
                      {t.restoreConfirmation} {pending.length}
                      <br />
                      {t.assetTypes}: {pendingTypes.length}
                      <br />
                      {t.historyTitle} ({pendingHistory.length})
                    </p>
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
                    <button class={action === 'confirm' ? 'btn btn-error' : 'btn btn-primary'} type="submit" disabled={action === 'import' && !password}>
                      {action === 'export' ? t.exportData : action === 'confirm' ? t.replace : t.importData}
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
      {(busy || savingVault) && <p role="status">{t.loading}</p>}
      {action === null && error && <p role="alert">{error}</p>}
      {restored && <p role="status">{t.backupRestored}</p>}
    </>
  );
}
