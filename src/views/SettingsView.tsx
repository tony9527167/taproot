import { ExchangeRateSettings } from '../components/ExchangeRateSettings';
import type { CustomExchangeRates } from '../finance/customExchangeRates';
import { RegionPicker } from '../components/RegionPicker';
import { regionFlag, type HomeRegion } from '../homeRegion';
import { Download, Upload, ChevronRight, Globe, ArrowLeftRight } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useLanguage } from '../language';
import type { Asset } from '../models/asset';
import { exportBackup, importBackup, parseBackup, MAX_BACKUP_BYTES } from '../storage/vaultBackup';

interface SettingsViewProps {
  customRates?: CustomExchangeRates;
  onSaveRates?: (rates: CustomExchangeRates) => void;
  homeRegion?: HomeRegion;
  onHomeRegionChange?: (region: HomeRegion) => void;
  assets: readonly Asset[];
  savingVault: boolean;
  saveVaultError: string;
  saveAssets: (assets: readonly Asset[]) => Promise<boolean>;
}

type Action = 'region' | 'export' | 'import' | 'confirm' | null;

export function SettingsView({
  assets,
  savingVault,
  saveVaultError,
  saveAssets,
  homeRegion = 'US',
  onHomeRegionChange,
  customRates = {},
  onSaveRates,
}: SettingsViewProps) {
  const { t } = useLanguage();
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
      const text = await exportBackup(assets, password);
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `taproot-backup-${new Date().toISOString().slice(0, 10)}.json`;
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
        setPending(await importBackup(text));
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
        setPending(await importBackup(backup, password));
        setPassword('');
        setBackup('');
        setAction('confirm');
      });
    } else if (action === 'confirm') {
      await run(async () => {
        if (await saveAssets(pending)) {
          setPending([]);
          setAction(null);
          setRestored(true);
        }
      });
    }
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
          </div>
        </section>
      )}
      {onSaveRates && (
        <section class="mb-6" aria-labelledby="rates-section-title">
          <h3 id="rates-section-title" class="mb-3 text-lg font-semibold">
            {t.metadata}
          </h3>
          <button
            ref={ratesButton}
            type="button"
            disabled={busy || savingVault}
            class="flex w-full items-center gap-3 rounded-box border border-base-300 bg-base-200 p-4 text-left hover:bg-base-300 disabled:opacity-50"
            onClick={() => setShowRates(true)}
          >
            <ArrowLeftRight size={20} aria-hidden="true" />
            <span class="flex-1">{t.exchangeRates}</span>
            <span class="text-sm text-base-content/65">
              {Object.keys(customRates).length} {t.customRates}
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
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
              {action === 'region' ? t.homeRegion : action === 'export' ? t.exportData : t.importData}
            </h3>
            {action === 'region' && onHomeRegionChange ? (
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
                      {action === 'export' ? t.exportData : action === 'confirm' ? t.restoreBackup : t.importData}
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
