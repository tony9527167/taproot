import { ArrowLeft, RotateCcw, Trash2 } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useLanguage } from '../../i18n/language';
import { consumeSettingsResetNotice, markSettingsReset, resetAllSettings } from '../../preferences/resetSettings';
import type { SettingsViewProps } from './settingsTypes';

type Props = Pick<
  SettingsViewProps,
  'assets' | 'snapshots' | 'customAssetTypes' | 'customInstitutions' | 'catalogs' | 'savingVault' | 'saveVaultError' | 'saveAssets'
> & { onBack: () => void };

export function DataMoreView({
  assets,
  snapshots = [],
  customAssetTypes = [],
  customInstitutions = [],
  catalogs = {},
  savingVault,
  saveVaultError,
  saveAssets,
  onBack,
}: Props) {
  const { t } = useLanguage();

  const hasCustomMetadata =
    customAssetTypes.length > 0 ||
    customInstitutions.length > 0 ||
    (catalogs.unitTypes?.length ?? 0) > 0 ||
    (catalogs.cryptocurrencies?.length ?? 0) > 0 ||
    Object.keys(catalogs.exchangeRates ?? {}).length > 0;

  const [stage, setStage] = useState<'remove' | 'reset' | null>(null);
  const [removedCount, setRemovedCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<'success' | 'failure' | null>(null);
  const [resetNotice, setResetNotice] = useState(consumeSettingsResetNotice);
  const [resetError, setResetError] = useState('');

  const working = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const removeButton = useRef<HTMLButtonElement>(null);
  const resetButton = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (stage === null) {
      return;
    }

    const modal = dialog.current;
    modal?.showModal();
    cancelButton.current?.focus();

    return () => {
      modal?.close();

      const focusTarget = stage === 'remove' ? (removeButton.current?.disabled ? backButton : removeButton) : resetButton;
      focusTarget.current?.focus();
    };
  }, [stage]);

  useEffect(() => {
    if (result === null) {
      return;
    }

    const timer = window.setTimeout(() => setResult(null), 5000);
    return () => window.clearTimeout(timer);
  }, [result]);

  useEffect(() => {
    if (!resetNotice) {
      return;
    }

    const timer = window.setTimeout(() => setResetNotice(false), 5000);
    return () => window.clearTimeout(timer);
  }, [resetNotice]);

  useEffect(() => {
    if (!resetError) {
      return;
    }

    const timer = window.setTimeout(() => setResetError(''), 5000);
    return () => window.clearTimeout(timer);
  }, [resetError]);

  function close() {
    if (!working.current && !savingVault) {
      setStage(null);
    }
  }

  async function removeAll() {
    if (working.current || savingVault) {
      return;
    }

    working.current = true;
    setBusy(true);
    setResult(null);

    const count = assets.length;

    try {
      // Clear history explicitly to prevent an automatic snapshot of the empty vault.
      if (await saveAssets([], [], [], false, [], {})) {
        setRemovedCount(count);
        setResult('success');
      } else {
        setResult('failure');
      }
    } catch {
      setResult('failure');
    } finally {
      working.current = false;
      setBusy(false);
      setStage(null);
    }
  }

  function resetSettings() {
    if (working.current || savingVault) {
      return;
    }

    working.current = true;
    setBusy(true);
    setResult(null);
    setResetError('');

    try {
      resetAllSettings();
      markSettingsReset();
      window.location.reload();
    } catch (failure) {
      setResetError(failure instanceof Error ? failure.message : String(failure));
      working.current = false;
      setBusy(false);
      setStage(null);
    }
  }

  return (
    <>
      <header class="page-header">
        <div class="flex items-center gap-3">
          <button ref={backButton} type="button" class="btn btn-ghost btn-square" disabled={busy || savingVault} onClick={onBack} aria-label={t.back}>
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <h2>{t.more}</h2>
        </div>
      </header>
      <div class="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
        <button
          ref={removeButton}
          type="button"
          class="flex w-full items-center gap-3 p-4 text-left text-error hover:bg-base-300 disabled:opacity-50"
          disabled={(!assets.length && !snapshots.length && !hasCustomMetadata) || busy || savingVault}
          onClick={() => {
            setResult(null);
            setStage('remove');
          }}
        >
          <Trash2 size={20} aria-hidden="true" />
          <span>{t.removeAllAssets}</span>
        </button>
        <button
          ref={resetButton}
          type="button"
          class="flex w-full items-center gap-3 p-4 text-left hover:bg-base-300 disabled:opacity-50"
          disabled={busy || savingVault}
          onClick={() => {
            setResult(null);
            setStage('reset');
          }}
        >
          <RotateCcw size={20} aria-hidden="true" />
          <span>{t.resetAllSettings}</span>
        </button>
      </div>
      {result !== null && (
        <p role={result === 'success' ? 'status' : 'alert'} class="mt-4">
          {result === 'success'
            ? t.assetsRemoved.replace('{count}', String(removedCount))
            : `${t.assetSaveFailed}${saveVaultError ? `: ${saveVaultError}` : ''}`}
        </p>
      )}
      {resetNotice && (
        <p role="status" class="mt-4">
          {t.metadataSaved}
        </p>
      )}
      {resetError && (
        <p role="alert" class="mt-4">
          {resetError}
        </p>
      )}
      {stage !== null && (
        <dialog
          ref={dialog}
          class="modal modal-middle"
          aria-labelledby="more-action-title"
          aria-describedby="more-action-message"
          onCancel={(event) => {
            event.preventDefault();
            close();
          }}
        >
          <div class="modal-box bg-base-200">
            <h3 id="more-action-title" class="mb-4 text-lg font-semibold">
              {stage === 'remove' ? t.removeAllAssets : t.resetAllSettings}
            </h3>
            <p id="more-action-message">{t.cannotUndo}</p>
            <div class="modal-action">
              <button ref={cancelButton} type="button" class="btn" disabled={busy || savingVault} onClick={close}>
                {t.cancel}
              </button>
              <button
                type="button"
                class={`btn ${stage === 'remove' ? 'btn-error' : 'btn-primary'}`}
                disabled={busy || savingVault}
                onClick={stage === 'remove' ? removeAll : resetSettings}
              >
                {t.confirm}
              </button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
