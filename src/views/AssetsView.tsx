import { useRef, useState } from 'preact/hooks';
import { useLanguage } from '../language';
import type { Asset } from '../models/asset';
import { formatAmount, parseAmount } from '../finance/fixedPoint';
import { AssetTypeCash } from '../models/assetType';
import { AssetCurrencyUSD } from '../models/assetCurrency';
import { AssetUnitTypeUnit } from '../models/assetUnitType';
import { defaultCurrency } from '../configs';

interface AssetsViewProps {
  assets: readonly Asset[];
  initiallyEditing?: boolean;
  savingVault: boolean;
  saveVaultError: string;
  saveAssets: (assets: readonly Asset[]) => Promise<boolean>;
}

export function AssetsView({ assets, savingVault, saveVaultError, saveAssets, initiallyEditing = false }: AssetsViewProps) {
  const { t } = useLanguage();
  const [editing, setEditing] = useState(initiallyEditing);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [invalidAmount, setInvalidAmount] = useState(false);
  const [saved, setSaved] = useState(false);
  const submitting = useRef(false);

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (savingVault || submitting.current) return;
    setSaved(false);
    let value: bigint;
    try {
      value = parseAmount(amount, 2);
    } catch {
      setInvalidAmount(true);
      return;
    }
    setInvalidAmount(false);
    submitting.current = true;
    try {
      const asset: Asset = {
        id: globalThis.crypto.randomUUID(),
        type: AssetTypeCash,
        value,
        currency: AssetCurrencyUSD,
        currencyScale: 2,
        quantity: 1n,
        quantityScale: 0,
        unitType: AssetUnitTypeUnit,
        symbol: '',
        note,
      };
      if (await saveAssets([...assets, asset])) {
        setAmount('');
        setNote('');
        setEditing(false);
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
        <button
          class="btn btn-primary"
          type="button"
          disabled={savingVault}
          onClick={() => {
            setEditing(true);
            setSaved(false);
          }}
        >
          + {t.addAsset}
        </button>
      </header>

      {editing && (
        <form class="card bg-base-200 border border-base-300" onSubmit={submit} aria-label={t.addAsset}>
          <fieldset class="card-body gap-4" disabled={savingVault}>
            <legend class="sr-only">{t.cash}</legend>
            <p>{t.cash}</p>
            <label class="flex flex-col gap-2">
              <span>
                {t.assetValue} ({defaultCurrency})
              </span>
              <input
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
                {t.invalidAmount}
              </p>
            )}
            <label class="flex flex-col gap-2">
              <span>{t.assetNote}</span>
              <textarea class="textarea w-full" value={note} onInput={(event) => setNote(event.currentTarget.value)} />
            </label>
            <div class="flex gap-2">
              <button class="btn btn-primary" type="submit">
                {savingVault ? t.savingAsset : t.saveAsset}
              </button>
              <button class="btn" type="button" onClick={() => setEditing(false)}>
                {t.cancel}
              </button>
            </div>
          </fieldset>
        </form>
      )}
      {saveVaultError && (
        <p role="alert">
          {t.assetSaveFailed}: {saveVaultError}
        </p>
      )}
      {saved && <p role="status">{t.assetSaved}</p>}

      {assets.length === 0 ? (
        <p>{t.noAssets}</p>
      ) : (
        <ul class="flex flex-col gap-3 mt-4">
          {assets.map((asset) => (
            <li key={asset.id} class="card bg-base-200 border border-base-300">
              <div class="card-body">
                <p class="font-bold">
                  {formatAmount(asset.value, asset.currencyScale)} {asset.currency}
                </p>
                {asset.note && <p class="whitespace-pre-wrap break-words">{asset.note}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
