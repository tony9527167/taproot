import { Copy, Info, Trash2 } from 'lucide-preact';
import { useEffect, useRef, useState } from 'preact/hooks';

import { clearNavigationBlocker, setNavigationBlocker } from '@/app/routing/navigationGuard';
import { CurrencyIcon } from '@/components/icons/CurrencyIcon';
import { Flag } from '@/components/icons/Flag';
import { CurrencyInput } from '@/components/inputs/CurrencyInput';
import { SearchableSelect } from '@/components/inputs/SearchableSelect';
import { defaultCurrency } from '@/configs';
import { AssetTypeIcon } from '@/features/metadata/components/AssetTypeIcon';
import { accountKey, groupAssetsByAccount } from '@/finance/accountGroups';
import { assetRowNote } from '@/finance/assetDisplay';
import { assetNoteInputMaxCharacters, parseAssetQuantity, parseValuationInput, valuationInput } from '@/finance/assetForm';
import { summarizeAssetsByType } from '@/finance/assetTypeSummary';
import { isCurrencyAvailable } from '@/finance/currencyAvailability';
import { groupAssetsByCurrency } from '@/finance/currencyGroups';
import { formatAmount, formatQuantity, parseAmount } from '@/finance/fixedPoint';
import { groupAssetsByInstitution } from '@/finance/institutionGroups';
import { validateAsset } from '@/finance/validateAsset';
import { useLanguage } from '@/i18n/language';
import type { Asset } from '@/models/asset';
import type { AssetCurrency } from '@/models/assetCurrency';
import { assetTypeName, assetTypeSearchNames, assetUnitName, defaultAssetUnit, requiresQuantity, requiresValuation } from '@/models/assetMetadata';
import type { AssetType } from '@/models/assetType';
import { isCustomAssetTypeIdentifier } from '@/models/assetTypeIdentifier';
import type { AssetUnitType } from '@/models/assetUnitType';
import type { CustomCryptocurrency } from '@/models/cryptocurrency';
import { currencySearchNames, defaultCurrencyScale } from '@/models/currency';
import type { CustomAssetType } from '@/models/customAssetType';
import type { CustomUnitType } from '@/models/customUnitType';
import type { CustomFiatCurrency } from '@/models/fiatCurrency';
import { institutionKey, type Institution } from '@/models/institution';
import { institutionDisplayName, institutionSearchNames } from '@/models/institutionCatalog';
import { assetTypes, assetUnits, defaultInstitution, institutions as metadataInstitutions } from '@/models/metadata';
import { metadataDisplayNameValues } from '@/models/metadataDisplayName';
import { isCustomUnitTypeIdentifier } from '@/models/unitTypeIdentifier';
import { defaultDateFormat, formatDate } from '@/preferences/dateFormat';
import { displayFiatAmount, groupAmountDigits } from '@/preferences/fiatDecimals';

export type AssetGrouping = 'none' | 'currency' | 'type' | 'institution' | 'account';

interface AssetsViewProps {
  primaryCurrency?: AssetCurrency;
  rates?: Readonly<Record<string, string>>;
  assets: readonly Asset[];
  customAssetTypes?: readonly CustomAssetType[];
  customInstitutions?: readonly Institution[];
  customUnits?: readonly CustomUnitType[];
  fiatCurrencies?: readonly CustomFiatCurrency[];
  cryptocurrencies?: readonly CustomCryptocurrency[];
  initiallyEditing?: boolean;
  newAssetCurrency?: AssetCurrency;
  query?: string;
  onQueryChange?: (query: string) => void;
  grouping?: AssetGrouping;
  onGroupingChange?: (grouping: AssetGrouping) => void;
  savingVault: boolean;
  saveVaultError: string;
  saveAssets: (assets: readonly Asset[]) => Promise<boolean>;
}

export function AssetsView({
  assets,
  customAssetTypes = [],
  customInstitutions = [],
  customUnits = [],
  fiatCurrencies = [],
  cryptocurrencies = [],
  savingVault,
  saveVaultError,
  saveAssets,
  initiallyEditing = false,
  primaryCurrency = defaultCurrency,
  rates,
  newAssetCurrency = defaultCurrency,
  query: controlledQuery,
  onQueryChange,
  grouping: controlledGrouping,
  onGroupingChange,
}: AssetsViewProps) {
  const { t, dateFormat = defaultDateFormat, language = 'en', showFiatDecimals = true } = useLanguage();
  const [localQuery, setLocalQuery] = useState('');
  const [localGrouping, setLocalGrouping] = useState<AssetGrouping>('type');
  const query = controlledQuery ?? localQuery;
  const hasMultipleAccounts = new Set(assets.map(accountKey)).size > 1;
  const selectedGrouping = controlledGrouping ?? localGrouping;
  const grouping = selectedGrouping === 'account' && !hasMultipleAccounts ? 'type' : selectedGrouping;
  const groupingModes: readonly AssetGrouping[] = ['type', 'currency', 'institution', ...(hasMultipleAccounts ? (['account'] as const) : []), 'none'];
  const setQuery = onQueryChange ?? setLocalQuery;
  const setGrouping = onGroupingChange ?? setLocalGrouping;
  const searchInput = useRef<HTMLInputElement>(null);
  // Assets are stored in creation order (newest appended last); show newest first.
  const orderedAssets = [...assets].reverse().filter((asset) => {
    const searchable = [
      asset.type,
      assetTypeName(asset.type, 'en', customAssetTypes),
      assetTypeName(asset.type, 'zh-CN', customAssetTypes),
      ...assetTypeSearchNames(asset.type),
      asset.currency,
      ...currencySearchNames(asset.currency),
      ...cryptocurrencies.filter((item) => item.code === asset.currency).flatMap((item) => metadataDisplayNameValues(item.displayName)),
      ...fiatCurrencies.filter((item) => item.code === asset.currency).flatMap((item) => metadataDisplayNameValues(item.displayName)),
      asset.institution?.id,
      asset.institution?.regionCode,
      asset.institution?.displayName,
      asset.institution?.description,
      ...(asset.institution ? institutionSearchNames(asset.institution) : []),
      asset.accountName,
      asset.symbol,
      asset.note,
    ];
    return searchable.some((value) => value?.toLowerCase().includes(query.trim().toLowerCase()));
  });
  const groups =
    grouping === 'type'
      ? summarizeAssetsByType(orderedAssets, rates, primaryCurrency, language, customAssetTypes, showFiatDecimals).map((row) => ({
          id: row.type,
          label: row.name,
          assets: row.assets,
          percent: row.percent,
          subtotal: row.amount === null ? t.totalUnavailable : groupAmountDigits(row.amount) + ' ' + primaryCurrency,
        }))
      : grouping === 'institution' || grouping === 'account'
        ? (grouping === 'account' ? groupAssetsByAccount : groupAssetsByInstitution)(orderedAssets, rates, primaryCurrency, language, showFiatDecimals).map(
            (group) => ({
              ...group,
              subtotal: group.amount === null ? t.totalUnavailable : groupAmountDigits(group.amount) + ' ' + primaryCurrency,
            })
          )
        : grouping === 'currency'
          ? groupAssetsByCurrency(orderedAssets).map((group) => ({
              id: group.currency,
              label: group.currency,
              assets: group.assets,
              percent: '',
              subtotal: displayFiatAmount(group.total, group.currency, showFiatDecimals) + ' ' + group.currency,
            }))
          : [{ id: 'all', label: null, assets: orderedAssets, percent: '', subtotal: '' }];

  const [editingAsset, setEditingAsset] = useState<Asset | 'new' | null>(initiallyEditing ? 'new' : null);

  const [duplicateSource, setDuplicateSource] = useState<Asset | null>(null);
  const creatingAsset = editingAsset === 'new' || duplicateSource !== null;

  const [deletingAsset, setDeletingAsset] = useState<Asset | null>(null);
  const [deleted, setDeleted] = useState(false);
  const [currency, setCurrency] = useState<AssetCurrency>(newAssetCurrency);
  const customCurrencies = [...fiatCurrencies, ...cryptocurrencies];
  const [currencyScale, setCurrencyScale] = useState(defaultCurrencyScale(newAssetCurrency, customCurrencies));
  const [amount, setAmount] = useState('');
  const [institution, setInstitution] = useState<Institution | undefined>(defaultInstitution);
  const [accountName, setAccountName] = useState('');
  const institutions = [
    ...new Map(
      [...assets.flatMap((asset) => (asset.institution ? [asset.institution] : [])), ...metadataInstitutions([], [], language), ...customInstitutions].map(
        (item) => [institutionKey(item), { ...item, displayName: institutionDisplayName(item, language) }]
      )
    ).values(),
  ];
  const [note, setNote] = useState('');
  const [assetType, setAssetType] = useState<AssetType>('CASH');
  const [quantity, setQuantity] = useState('1');
  const [unitType, setUnitType] = useState<AssetUnitType>('UNIT');
  const [symbol, setSymbol] = useState('');
  const [valuation, setValuation] = useState(() => valuationInput(Date.now(), dateFormat));
  const [fieldError, setFieldError] = useState<{ field: string; message: string } | null>(null);
  const [formDirty, setFormDirty] = useState(false);
  const original = editingAsset && editingAsset !== 'new' ? editingAsset : undefined;
  const types: readonly AssetType[] = [
    ...new Set<AssetType>([...assetTypes(customAssetTypes), ...(isCustomAssetTypeIdentifier(assetType) ? [assetType] : [])]),
  ];
  const units: readonly AssetUnitType[] = [...new Set([...assetUnits(customUnits), ...(isCustomUnitTypeIdentifier(unitType) ? [unitType] : [])])];

  const [invalidAmount, setInvalidAmount] = useState(false);
  const [saved, setSaved] = useState(false);
  const submitting = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (editingAsset === null && deletingAsset === null) {
      return;
    }
    const previousFocus = document.activeElement;
    const modal = dialog.current;
    modal?.showModal();
    return () => {
      modal?.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, [editingAsset, deletingAsset]);

  useEffect(() => {
    if (!saved && !deleted) {
      return;
    }
    const timer = window.setTimeout(() => {
      setSaved(false);
      setDeleted(false);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [saved, deleted]);

  useEffect(() => {
    if (!formDirty || editingAsset === null) {
      return;
    }

    setNavigationBlocker(() => formDirty, t.unsavedChanges);

    return clearNavigationBlocker;
  }, [formDirty, editingAsset, t.unsavedChanges]);

  function closeForm() {
    if (!savingVault && !submitting.current) {
      setEditingAsset(null);
      setDeletingAsset(null);
      setFormDirty(false);
    }
  }

  function openForm(asset: Asset | 'new') {
    setDuplicateSource(null);
    setCurrency(asset === 'new' ? newAssetCurrency : asset.currency);
    setCurrencyScale(asset === 'new' ? defaultCurrencyScale(newAssetCurrency, customCurrencies) : asset.currencyScale);
    setEditingAsset(asset);
    setAmount(asset === 'new' ? '' : formatAmount(asset.value, asset.currencyScale));
    setNote(asset === 'new' ? '' : asset.note);
    loadMetadata(asset === 'new' ? undefined : asset);
    setInvalidAmount(false);
    setSaved(false);
    setDeleted(false);
    setFormDirty(false);
  }

  function markFormDirty() {
    setFormDirty(true);
  }

  function loadMetadata(asset?: Asset) {
    setInstitution(asset ? asset.institution : defaultInstitution);
    setAccountName(asset?.accountName ?? '');
    setAssetType(asset?.type ?? 'CASH');
    setQuantity(asset ? formatQuantity(asset.quantity, asset.quantityScale) : '1');
    setUnitType(asset?.unitType ?? 'UNIT');
    setSymbol(asset?.symbol ?? '');
    setValuation(valuationInput(asset?.valuationAtUnixMs ?? Date.now(), dateFormat));
    setFieldError(null);
  }

  async function deleteAsset() {
    if (!deletingAsset || savingVault || submitting.current) {
      return;
    }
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
    if (editingAsset === null || savingVault || submitting.current) {
      return;
    }
    if ((editingAsset === 'new' || editingAsset.currency !== currency) && !isCurrencyAvailable(currency, rates, fiatCurrencies, cryptocurrencies)) {
      setFieldError({ field: 'currency', message: t.currencyRateMissing });
      return;
    }
    setSaved(false);
    let value: bigint;
    try {
      value = parseAmount(amount, currencyScale);
    } catch {
      setInvalidAmount(true);
      return;
    }
    setInvalidAmount(false);
    setFieldError(null);
    let parsedQuantity: ReturnType<typeof parseAssetQuantity>;
    let valuationAtUnixMs = original?.valuationAtUnixMs;
    try {
      parsedQuantity = parseAssetQuantity(quantity, original);
    } catch {
      setFieldError({ field: 'quantity', message: t.invalidQuantity });
      return;
    }
    if (requiresQuantity(assetType) && parsedQuantity.quantity === 0n) {
      setFieldError({ field: 'quantity', message: t.positiveQuantityRequired });
      return;
    }
    if (requiresValuation(assetType)) {
      try {
        valuationAtUnixMs = parseValuationInput(valuation, original?.valuationAtUnixMs, dateFormat);
      } catch {
        setFieldError({ field: 'valuation', message: t.invalidValuationTime.replace('{date}', formatDate('1970-01-01', dateFormat)) });
        return;
      }
    }
    submitting.current = true;
    try {
      const asset: Asset =
        editingAsset === 'new'
          ? {
              id: globalThis.crypto.randomUUID(),
              type: assetType,
              value,
              currency,
              currencyScale,
              ...parsedQuantity,
              unitType,
              symbol,
              note,
            }
          : {
              ...editingAsset,
              id: duplicateSource ? globalThis.crypto.randomUUID() : editingAsset.id,
              type: assetType,
              value,
              currency,
              currencyScale,
              ...parsedQuantity,
              unitType,
              symbol,
              note,
            };
      if (institution) {
        asset.institution = institution;
      } else {
        delete asset.institution;
      }
      if (accountName || original?.accountName !== undefined) {
        asset.accountName = accountName;
      }
      if (valuationAtUnixMs !== undefined) {
        asset.valuationAtUnixMs = valuationAtUnixMs;
      }
      if (validateAsset(asset).length) {
        setFieldError({ field: 'asset', message: t.assetValidationFailed });
        return;
      }
      const nextAssets = creatingAsset ? [...assets, asset] : assets.map((existing) => (existing.id === asset.id ? asset : existing));
      if (await saveAssets(nextAssets)) {
        setAmount('');
        setNote('');
        setEditingAsset(null);
        setFormDirty(false);
        setSaved(true);
      }
    } finally {
      submitting.current = false;
    }
  }

  return (
    <>
      <header class="page-header">
        <h2 data-page-heading tabIndex={-1}>
          {t.assets}
        </h2>
        <button class="btn btn-primary" type="button" disabled={savingVault} onClick={() => openForm('new')}>
          + {t.add}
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
          <div class="modal-box w-11/12 max-w-4xl bg-base-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <h3 id="asset-dialog-title" class="mb-4 text-lg font-semibold">
              {creatingAsset ? t.addAsset : t.details}
            </h3>
            <form onSubmit={submit} aria-label={creatingAsset ? t.addAsset : t.details}>
              <fieldset class="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2" disabled={savingVault}>
                <legend class="sr-only">{t.details}</legend>
                <div class="sm:col-span-2">
                  <SearchableSelect
                    label={t.assetType}
                    value={assetType}
                    displayValue={assetTypeName(assetType, language, customAssetTypes)}
                    emptyMessage={t.noAssetTypesFound}
                    options={types.map((type) => ({
                      value: type,
                      label: assetTypeName(type, language, customAssetTypes),
                      leadingContent: <AssetTypeIcon type={type} />,
                      searchText: `${type} ${assetTypeName(type, 'en', customAssetTypes)} ${assetTypeName(type, 'zh-CN', customAssetTypes)} ${customAssetTypes.find((item) => item.id === type)?.description ?? ''}`,
                    }))}
                    onChange={(type) => {
                      setAssetType(type);
                      if (!original) {
                        setUnitType(defaultAssetUnit(type, customAssetTypes));
                      }
                      setFieldError(null);
                      markFormDirty();
                    }}
                  />
                </div>
                <div class="grid min-w-0 grid-cols-2 gap-x-6 sm:col-span-2">
                  <label class="fieldset">
                    <span class="fieldset-label text-base-content">
                      {t.assetValue} ({currency})
                    </span>
                    <input
                      autoFocus
                      class="input w-full"
                      type="text"
                      inputMode="decimal"
                      value={/^[0-9]*(?:\.[0-9]*)?$/.test(amount) ? groupAmountDigits(amount) : amount}
                      aria-invalid={invalidAmount}
                      aria-describedby={invalidAmount ? 'asset-amount-error' : undefined}
                      onInput={(event) => {
                        setAmount(event.currentTarget.value.replaceAll(',', ''));
                        setInvalidAmount(false);
                        markFormDirty();
                      }}
                    />
                  </label>
                  <CurrencyInput
                    rates={rates}
                    value={currency}
                    fiatCurrencies={fiatCurrencies}
                    cryptocurrencies={cryptocurrencies}
                    onChange={(next) => {
                      setCurrency(next);
                      setCurrencyScale(
                        editingAsset !== 'new' && next === editingAsset.currency ? editingAsset.currencyScale : defaultCurrencyScale(next, customCurrencies)
                      );
                      setInvalidAmount(false);
                      markFormDirty();
                    }}
                  />
                </div>

                {invalidAmount && (
                  <p id="asset-amount-error" class="sm:col-span-2" role="alert">
                    {t.invalidAmount.replace('{scale}', String(currencyScale))}
                  </p>
                )}

                <div class="sm:col-span-2">
                  <SearchableSelect
                    label={t.institution}
                    value={institution ? institutionKey(institution) : ''}
                    displayValue={institution ? institutionDisplayName(institution, language) : t.none}
                    emptyMessage={t.noInstitutionsFound}
                    options={institutions.map((item) => ({
                      value: institutionKey(item),
                      label: item.displayName,
                      searchText: institutionSearchNames(item).join(' '),
                      leadingContent: <Flag code={item.regionCode} class="h-full w-full" />,
                      description: item.description ?? '',
                    }))}
                    onChange={(key) => {
                      setInstitution(institutions.find((item) => institutionKey(item) === key));
                      markFormDirty();
                    }}
                  />
                </div>
                <label class="fieldset">
                  <span class="fieldset-label text-base-content">{t.accountName}</span>
                  <input
                    class="input w-full"
                    type="text"
                    value={accountName}
                    onInput={(event) => {
                      setAccountName(event.currentTarget.value);
                      markFormDirty();
                    }}
                  />
                </label>
                {requiresValuation(assetType) && (
                  <>
                    <label class="fieldset">
                      <span class="fieldset-label text-base-content">{t.valuationTime}</span>
                      <input
                        class="input w-full"
                        type="text"
                        placeholder={dateFormat + ' HH:mm:ss'}
                        autoComplete="off"
                        value={valuation}
                        aria-invalid={fieldError?.field === 'valuation'}
                        aria-describedby={fieldError?.field === 'valuation' ? 'asset-field-error' : undefined}
                        onInput={(event) => {
                          setValuation(event.currentTarget.value);
                          setFieldError(null);
                          markFormDirty();
                        }}
                      />
                    </label>
                    <p class="text-sm text-base-content/65 sm:col-span-2">{t.marketValueHint}</p>
                  </>
                )}
                {fieldError && (
                  <p id="asset-field-error" class="sm:col-span-2" role="alert">
                    {fieldError.message}
                  </p>
                )}

                <label class="fieldset sm:col-span-2">
                  <span class="fieldset-label text-base-content">{t.assetNote}</span>
                  <textarea
                    class="textarea w-full"
                    rows={3}
                    maxLength={assetNoteInputMaxCharacters}
                    aria-describedby="asset-note-length"
                    value={note}
                    onInput={(event) => {
                      setNote(event.currentTarget.value);
                      markFormDirty();
                    }}
                  />
                  <span id="asset-note-length" class="text-sm text-base-content/65">
                    {note.length} / {assetNoteInputMaxCharacters}
                  </span>
                </label>

                <details
                  key={requiresQuantity(assetType) ? 'required' : 'optional'}
                  open={requiresQuantity(assetType) || assetType === 'OTHER' || isCustomAssetTypeIdentifier(assetType)}
                  class="rounded-box border border-base-300 p-3 sm:col-span-2"
                >
                  <summary class="cursor-pointer font-medium">{requiresQuantity(assetType) ? t.quantity : t.assetMetadata}</summary>
                  <div class="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <label class="fieldset">
                      <span class="fieldset-label text-base-content">{t.assetSymbol}</span>
                      <input
                        class="input w-full"
                        type="text"
                        value={symbol}
                        onInput={(event) => {
                          setSymbol(event.currentTarget.value);
                          markFormDirty();
                        }}
                      />
                    </label>
                    <label class="fieldset">
                      <span class="fieldset-label text-base-content">{t.quantity}</span>
                      <input
                        class="input w-full"
                        type="text"
                        inputMode="decimal"
                        value={quantity}
                        aria-invalid={fieldError?.field === 'quantity'}
                        aria-describedby={fieldError?.field === 'quantity' ? 'asset-field-error' : 'asset-quantity-hint'}
                        onInput={(event) => {
                          setQuantity(event.currentTarget.value);
                          setFieldError(null);
                          markFormDirty();
                        }}
                      />
                    </label>
                    <SearchableSelect
                      label={t.unitType}
                      value={unitType}
                      displayValue={assetUnitName(unitType, language, customUnits)}
                      emptyMessage={t.noUnitsFound}
                      options={units.map((unit) => ({
                        value: unit,
                        label: assetUnitName(unit, language, customUnits),
                        searchText: `${unit} ${assetUnitName(unit, 'en', customUnits)} ${assetUnitName(unit, 'zh-CN', customUnits)}`,
                      }))}
                      onChange={(nextUnitType) => {
                        setUnitType(nextUnitType);
                        markFormDirty();
                      }}
                    />
                    <p id="asset-quantity-hint" class="text-sm text-base-content/65 sm:col-span-3">
                      {t.quantityValueHint}
                    </p>
                  </div>
                </details>

                <div class="modal-action mt-1 items-center sm:col-span-2">
                  {!creatingAsset && editingAsset !== null && (
                    <button
                      class="btn btn-ghost btn-square btn-sm mr-auto text-error"
                      type="button"
                      aria-label={t.delete}
                      title={t.delete}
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
                      aria-label={t.duplicate}
                      title={t.duplicate}
                      onClick={() => {
                        if (submitting.current) {
                          return;
                        }
                        setDuplicateSource(editingAsset);
                        setCurrency(editingAsset.currency);
                        setCurrencyScale(editingAsset.currencyScale);
                        setAmount(formatAmount(editingAsset.value, editingAsset.currencyScale));
                        setNote(editingAsset.note);
                        loadMetadata(editingAsset);
                        setInvalidAmount(false);
                        markFormDirty();
                      }}
                    >
                      <Copy size={16} aria-hidden="true" />
                    </button>
                  )}
                  <button class="btn btn-primary" type="submit">
                    {savingVault ? t.saving : t.save}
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
              {t.delete}
            </h3>
            <p class="mt-4">{t.deleteConfirmation}</p>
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
                {savingVault ? t.deleting : t.confirm}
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
          <div class="mb-4 flex gap-2">
            <input
              ref={searchInput}
              type="search"
              class="input w-full"
              aria-label={t.searchAssets}
              placeholder={t.searchAssets}
              value={query}
              onInput={(event) => setQuery(event.currentTarget.value)}
            />
            {query && (
              <button
                type="button"
                class="btn btn-ghost"
                onClick={() => {
                  setQuery('');
                  searchInput.current?.focus();
                }}
              >
                {t.clearSearch}
              </button>
            )}
          </div>
          {!orderedAssets.length && (
            <p role="status" class="mb-4">
              {t.noAssetsFound}
            </p>
          )}
          <div
            role="group"
            aria-label={t.groupBy}
            class={`mb-4 grid grid-cols-2 gap-1 ${hasMultipleAccounts ? 'sm:grid-cols-5' : 'sm:grid-cols-4'} rounded-[10px] border border-base-300 bg-base-200 p-1`}
          >
            {groupingModes.map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={grouping === mode}
                class={`min-w-0 flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${grouping === mode ? 'bg-primary/35 text-base-content' : 'text-base-content/65 hover:bg-base-300'}`}
                onClick={() => setGrouping(mode)}
              >
                {mode === 'currency'
                  ? t.byCurrency
                  : mode === 'type'
                    ? t.byType
                    : mode === 'institution'
                      ? t.byInstitution
                      : mode === 'account'
                        ? t.byAccount
                        : t.allAssets}
              </button>
            ))}
          </div>
          {groups.map((group) => (
            <section key={group.id} class="mb-6">
              {group.label !== null && (
                <h3 class="mb-2 flex flex-wrap items-center justify-between gap-2 font-semibold">
                  <span>
                    {group.label}{' '}
                    <span class="text-sm font-normal text-base-content/65">
                      ({group.assets.length}) {group.percent}
                    </span>
                  </span>
                  <span class="tabular-nums">
                    <span class="mr-2 text-sm font-normal text-base-content/65">{t.subtotal}</span>
                    {group.subtotal}
                  </span>
                </h3>
              )}
              <ul aria-label={group.label ?? t.assets} class="divide-y divide-base-300 overflow-hidden rounded-box border border-base-300 bg-base-200">
                {group.assets.map((asset) => {
                  const note = assetRowNote(asset.note);
                  return (
                    <li key={asset.id} class="flex flex-wrap items-center justify-between gap-3 p-4">
                      <div class="min-w-0 flex-1">
                        <p class="font-medium">{assetTypeName(asset.type, language, customAssetTypes)}</p>
                        {asset.institution && (
                          <p class="text-sm text-base-content/65">
                            {institutionDisplayName(asset.institution, language)} · {asset.institution.regionCode}
                          </p>
                        )}
                        {asset.accountName && <p class="text-sm text-base-content/65">{asset.accountName}</p>}
                        {asset.symbol && <p class="text-sm text-base-content/65">{asset.symbol}</p>}
                        {note && <p class="mt-1 whitespace-pre-wrap break-words text-sm text-base-content/65">{note}</p>}
                      </div>

                      <p class="ml-auto text-right tabular-nums">
                        <span class="block text-lg font-semibold">
                          {displayFiatAmount(formatAmount(asset.value, asset.currencyScale), asset.currency, showFiatDecimals)}
                        </span>
                        <span class="flex items-center justify-end gap-1 text-xs text-base-content/65">
                          <CurrencyIcon code={asset.currency} class="h-4 w-4" />
                          {asset.currency}
                        </span>
                      </p>

                      <button
                        class="btn btn-ghost btn-square"
                        type="button"
                        aria-label={t.details}
                        title={t.details}
                        disabled={savingVault}
                        onClick={() => openForm(asset)}
                      >
                        <Info size={18} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
