import { ArrowLeft, Flag as FlagIcon, Trash2 } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { SettingsRow } from '../components/SettingsRow';
import { useLanguage } from '../language';
import { RegionFlagsView } from './RegionFlagsView';
import type { SettingsViewProps } from './settingsTypes';

export function SettingsMoreView({
  assets,
  snapshots = [],
  savingVault,
  saveVaultError,
  saveAssets,
  onBack,
}: Pick<SettingsViewProps, 'assets' | 'snapshots' | 'savingVault' | 'saveVaultError' | 'saveAssets'> & { onBack: () => void }) {
  const { t } = useLanguage();
  const [showRegionFlags, setShowRegionFlags] = useState(false);
  const regionFlagsButton = useRef<HTMLButtonElement>(null);
  const restoreRegionFlagsFocus = useRef(false);
  const [stage, setStage] = useState<'confirm' | null>(null);
  const [removedCount, setRemovedCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<'success' | 'failure' | null>(null);
  const working = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const removeButton = useRef<HTMLButtonElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (stage === null) return;
    const modal = dialog.current;
    modal?.showModal();
    cancelButton.current?.focus();
    return () => {
      modal?.close();
      (removeButton.current?.disabled ? backButton : removeButton).current?.focus();
    };
  }, [stage]);

  useEffect(() => {
    if (result === null) return;
    const timer = window.setTimeout(() => setResult(null), 5000);
    return () => window.clearTimeout(timer);
  }, [result]);

  useEffect(() => {
    if (!showRegionFlags && restoreRegionFlagsFocus.current) {
      regionFlagsButton.current?.focus();
      restoreRegionFlagsFocus.current = false;
    }
  }, [showRegionFlags]);

  function close() {
    if (!working.current && !savingVault) setStage(null);
  }

  async function removeAll() {
    if (working.current || savingVault) return;
    working.current = true;
    setBusy(true);
    setResult(null);
    const count = assets.length;
    try {
      // Clear history explicitly to prevent an automatic snapshot of the empty vault.
      if (await saveAssets([], undefined, [])) {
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

  if (showRegionFlags) {
    return (
      <RegionFlagsView
        onBack={() => {
          restoreRegionFlagsFocus.current = true;
          setShowRegionFlags(false);
        }}
      />
    );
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
      <div class="mb-6 overflow-hidden rounded-box border border-base-300 bg-base-200">
        <SettingsRow ref={regionFlagsButton} disabled={busy || savingVault} onClick={() => setShowRegionFlags(true)} icon={FlagIcon} label={t.regionFlags} />
      </div>
      <div class="overflow-hidden rounded-box border border-base-300 bg-base-200">
        <button
          ref={removeButton}
          type="button"
          class="flex w-full items-center gap-3 p-4 text-left text-error hover:bg-base-300 disabled:opacity-50"
          disabled={(!assets.length && !snapshots.length) || busy || savingVault}
          onClick={() => {
            setResult(null);
            setStage('confirm');
          }}
        >
          <Trash2 size={20} aria-hidden="true" />
          <span>{t.removeAllAssets}</span>
        </button>
      </div>
      {result !== null && (
        <p role={result === 'success' ? 'status' : 'alert'} class="mt-4">
          {result === 'success'
            ? t.assetsRemoved.replace('{count}', String(removedCount))
            : `${t.assetSaveFailed}${saveVaultError ? `: ${saveVaultError}` : ''}`}
        </p>
      )}
      {stage !== null && (
        <dialog
          ref={dialog}
          class="modal modal-middle"
          aria-labelledby="remove-assets-title"
          aria-describedby="remove-assets-message"
          onCancel={(event) => {
            event.preventDefault();
            close();
          }}
        >
          <div class="modal-box bg-base-200">
            <h3 id="remove-assets-title" class="mb-4 text-lg font-semibold">
              {t.removeAllAssets}
            </h3>
            <p id="remove-assets-message">{t.cannotUndo}</p>
            <div class="modal-action">
              <button ref={cancelButton} type="button" class="btn" disabled={busy || savingVault} onClick={close}>
                {t.cancel}
              </button>
              <button type="button" class="btn btn-error" disabled={busy || savingVault} onClick={removeAll}>
                {t.confirm}
              </button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
