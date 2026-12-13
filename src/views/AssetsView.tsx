import { groupAssetsByCurrency } from '../finance/currencyGroups';
import { CurrencyInput } from '../components/CurrencyInput';
import { Copy, Info, Trash2 } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useLanguage } from '../language';
import type { Asset } from '../models/asset';
import { formatAmount, parseAmount } from '../finance/fixedPoint';
import { AssetTypeCash } from '../models/assetType';
import type { AssetCurrency, BuiltinAssetCurrency } from '../models/assetCurrency';
import { defaultCurrencyScale } from '../models/currency';
import { AssetUnitTypeUnit } from '../models/assetUnitType';
import { defaultCurrency } from '../configs';

interface AssetsViewProps {
  assets: readonly Asset[];
  initiallyEditing?: boolean;
  newAssetCurrency?: BuiltinAssetCurrency;
  savingVault: boolean;
  saveVaultError: string;
  saveAssets: (assets: readonly Asset[]) => Promise<boolean>;
}

export function AssetsView({ assets, savingVault, saveVaultError, saveAssets, initiallyEditing = false, newAssetCurrency = defaultCurrency }: AssetsViewProps) {
  const { t } = useLanguage();
  const [grouping, setGrouping] = useState<'none' | 'currency'>('none');
  const groups = grouping === 'currency' ? groupAssetsByCurrency(assets) : [{ currency: null, assets, total: '' }];

  const [editingAsset, setEditingAsset] = useState<Asset | 'new' | null>(initiallyEditing ? 'new' : null);

  const [duplicateSource, setDuplicateSource] = useState<Asset | null>(null);
  const creatingAsset = editingAsset === 'new' || duplicateSource !== null;

  const [deletingAsset, setDeletingAsset] = useState<Asset | null>(null);
  const [deleted, setDeleted] = useState(false);
  const [currency, setCurrency] = useState<AssetCurrency>(newAssetCurrency);
  const [currencyScale, setCurrencyScale] = useState(defaultCurrencyScale(newAssetCurrency));
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [invalidAmount, setInvalidAmount] = useState(false);
  const [saved, setSaved] = useState(false);
  const submitting = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (editingAsset === null && deletingAsset === null) return;
    const previousFocus = document.activeElement;
    const modal = dialog.current;
    modal?.showModal();
    return () => {
      modal?.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [editingAsset, deletingAsset]);

  function closeForm() {
    if (!savingVault && !submitting.current) {
      setEditingAsset(null);
      setDeletingAsset(null);
    }
  }

  function openForm(asset: Asset | 'new') {
    setDuplicateSource(null);
    setCurrency(asset === 'new' ? newAssetCurrency : asset.currency);
    setCurrencyScale(asset === 'new' ? defaultCurrencyScale(newAssetCurrency) : asset.currencyScale);
    setEditingAsset(asset);
    setAmount(asset === 'new' ? '' : formatAmount(asset.value, asset.currencyScale));
    setNote(asset === 'new' ? '' : asset.note);
    setInvalidAmount(false);
    setSaved(false);
    setDeleted(false);
  }

  async function deleteAsset() {
    if (!deletingAsset || savingVault || submitting.current) return;
    submitting.current = true;
    try {
      if (await saveAssets(assets.filter((asset) => asset.id !== deletingAsset.id))) {
        setDeletingAsset(null);
        setDeleted(true);
      }
    } finally {
      submitting.current = false;
    }
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (editingAsset === null || savingVault || submitting.current) return;
    setSaved(false);
    let value: bigint;
    try {
      value = parseAmount(amount, currencyScale);
    } catch {
      setInvalidAmount(true);
      return;
    }
    setInvalidAmount(false);
    submitting.current = true;
    try {
      const asset: Asset =
        editingAsset === 'new'
          ? {
              id: globalThis.crypto.randomUUID(),
              type: AssetTypeCash,
              value,
              currency,
              currencyScale,
              quantity: 1n,
              quantityScale: 0,
              unitType: AssetUnitTypeUnit,
              symbol: '',
              note,
            }
          : { ...editingAsset, id: duplicateSource ? globalThis.crypto.randomUUID() : editingAsset.id, value, currency, currencyScale, note };
      const nextAssets = creatingAsset ? [...assets, asset] : assets.map((existing) => (existing.id === asset.id ? asset : existing));
      if (await saveAssets(nextAssets)) {
        setAmount('');
        setNote('');
        setEditingAsset(null);
        setSaved(true);
      }
    } finally {
      submitting.current = false;
    }
  }

  return (
    <>
      <header class="page-header">
        <h2>{t.assets}</h2>
        <button class="btn btn-primary" type="button" disabled={savingVault} onClick={() => openForm('new')}>
          + {t.addAsset}
        </button>
      </header>

      {editingAsset !== null && (
        <dialog
          ref={dialog}
          class="modal modal-middle"
          aria-labelledby="asset-dialog-title"
          onCancel={(event) => {
            event.preventDefault();
            closeForm();
          }}
        >
          <div class="modal-box bg-base-200">
            <h3 id="asset-dialog-title" class="mb-4 text-lg font-semibold">
              {creatingAsset ? t.addAsset : t.assetDetails}
            </h3>
            <form onSubmit={submit} aria-label={creatingAsset ? t.addAsset : t.assetDetails}>
              <fieldset class="flex flex-col gap-4" disabled={savingVault}>
                <legend class="sr-only">{t.cash}</legend>
                <p>{t.cash}</p>
                <CurrencyInput
                  value={currency}
                  onChange={(next) => {
                    setCurrency(next);
                    setCurrencyScale(
                      editingAsset !== 'new' && next === editingAsset.currency ? editingAsset.currencyScale : defaultCurrencyScale(next as BuiltinAssetCurrency)
                    );
                    setInvalidAmount(false);
                  }}
                />
                <label class="fieldset">
                  <span class="fieldset-label text-base-content">
                    {t.assetValue} ({currency})
                  </span>
                  <input
                    autoFocus
                    class="input w-full"
                    type="text"
                    inputMode="decimal"
                    value={amount}
                    aria-invalid={invalidAmount}
                    aria-describedby={invalidAmount ? 'asset-amount-error' : undefined}
                    onInput={(event) => {
                      setAmount(event.currentTarget.value);
                      setInvalidAmount(false);
                    }}
                  />
                </label>

                {invalidAmount && (
                  <p id="asset-amount-error" role="alert">
                    {t.invalidAmount.replace('{scale}', String(currencyScale))}
                  </p>
                )}

                <label class="fieldset">
                  <span class="fieldset-label text-base-content">{t.assetNote}</span>
                  <textarea class="textarea w-full" rows={3} value={note} onInput={(event) => setNote(event.currentTarget.value)} />
                </label>

                <div class="modal-action items-center">
                  {!creatingAsset && editingAsset !== null && (
                    <button
                      class="btn btn-ghost btn-square btn-sm mr-auto text-error"
                      type="button"
                      aria-label={t.deleteAsset}
                      title={t.deleteAsset}
                      onClick={() => {
                        setDeletingAsset(editingAsset);
                        setEditingAsset(null);
                      }}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  )}
                  {!creatingAsset && editingAsset !== null && (
                    <button
                      class="btn btn-ghost btn-square btn-sm"
                      type="button"
                      aria-label={t.duplicateAsset}
                      title={t.duplicateAsset}
                      onClick={() => {
                        if (submitting.current) return;
                        setDuplicateSource(editingAsset);
                        setCurrency(editingAsset.currency);
                        setCurrencyScale(editingAsset.currencyScale);
                        setAmount(formatAmount(editingAsset.value, editingAsset.currencyScale));
                        setNote(editingAsset.note);
                        setInvalidAmount(false);
                      }}
                    >
                      <Copy size={16} aria-hidden="true" />
                    </button>
                  )}
                  <button class="btn btn-primary" type="submit">
                    {savingVault ? t.savingAsset : t.saveAsset}
                  </button>
                  <button class="btn" type="button" onClick={closeForm}>
                    {t.cancel}
                  </button>
                </div>
              </fieldset>

              {saveVaultError && (
                <p class="mt-4" role="alert">
                  {t.assetSaveFailed}: {saveVaultError}
                </p>
              )}
            </form>
          </div>
        </dialog>
      )}
      {deletingAsset !== null && (
        <dialog
          ref={dialog}
          class="modal modal-middle"
          aria-labelledby="delete-dialog-title"
          onCancel={(event) => {
            event.preventDefault();
            closeForm();
          }}
        >
          <div class="modal-box bg-base-200">
            <h3 id="delete-dialog-title" class="text-lg font-semibold">
              {t.deleteAsset}
            </h3>
            <p class="mt-4">{t.deleteAssetConfirmation}</p>
            {saveVaultError && (
              <p class="mt-4" role="alert">
                {t.assetDeleteFailed}: {saveVaultError}
              </p>
            )}
            <div class="modal-action">
              <button autoFocus class="btn" type="button" disabled={savingVault} onClick={closeForm}>
                {t.cancel}
              </button>
              <button class="btn btn-error" type="button" disabled={savingVault} onClick={() => void deleteAsset()}>
                {savingVault ? t.deletingAsset : t.confirm}
              </button>
            </div>
          </div>
        </dialog>
      )}
      {editingAsset === null && deletingAsset === null && saveVaultError && (
        <p role="alert">
          {t.assetSaveFailed}: {saveVaultError}
        </p>
      )}
      {deleted && <p role="status">{t.assetDeleted}</p>}
      {saved && <p role="status">{t.assetSaved}</p>}

      {assets.length === 0 ? (
        <p>{t.noAssets}</p>
      ) : (
        <div class="mt-6">
          <div role="group" aria-label={t.groupBy} class="mb-4 flex gap-1 rounded-[10px] border border-base-300 bg-base-200 p-1">
            {(['none', 'currency'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={grouping === mode}
                class={`min-w-0 flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${grouping === mode ? 'bg-primary/35 text-base-content' : 'text-base-content/65 hover:bg-base-300'}`}
                onClick={() => setGrouping(mode)}
              >
                {mode === 'currency' ? t.byCurrency : t.allAssets}
              </button>
            ))}
          </div>
          {groups.map((group) => (
            <section key={group.currency ?? 'all'} class="mb-6">
              {group.currency !== null && (
                <h3 class="mb-2 flex flex-wrap items-center justify-between gap-2 font-semibold">
                  <span>
                    {group.currency} <span class="text-sm font-normal text-base-content/65">({group.assets.length})</span>
                  </span>
                  <span class="tabular-nums">
                    <span class="mr-2 text-sm font-normal text-base-content/65">{t.subtotal}</span>
                    {group.total} {group.currency}
                  </span>
                </h3>
              )}
              <ul aria-label={group.currency ?? t.assets} class="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
                {group.assets.map((asset) => (
                  <li key={asset.id} class="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div class="min-w-0 flex-1">
                      <p class="font-medium">{t.cash}</p>
                      {asset.note && <p class="mt-1 whitespace-pre-wrap break-words text-sm text-base-content/65">{asset.note}</p>}
                    </div>

                    <p class="ml-auto text-right tabular-nums">
                      <span class="block text-lg font-semibold">{formatAmount(asset.value, asset.currencyScale)}</span>
                      <span class="block text-xs text-base-content/65">{asset.currency}</span>
                    </p>

                    <button
                      class="btn btn-ghost btn-square"
                      type="button"
                      aria-label={t.assetDetails}
                      title={t.assetDetails}
                      disabled={savingVault}
                      onClick={() => openForm(asset)}
                    >
                      <Info size={18} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
