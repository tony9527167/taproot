import { useEffect, useRef, useState } from 'preact/hooks';

import { formatCurrencyTotal } from '@/finance/currencyTotal';
import { validateCustomRates, type CustomExchangeRates } from '@/finance/customExchangeRates';
import { effectiveExchangeRates } from '@/finance/effectiveExchangeRates';
import type { Asset } from '@/models/asset';
import type { CustomCryptocurrency } from '@/models/cryptocurrency';
import { assertUnusedAssetTypes, type CustomAssetType } from '@/models/customAssetType';
import type { CustomUnitType } from '@/models/customUnitType';
import type { CustomFiatCurrency } from '@/models/fiatCurrency';
import type { Institution } from '@/models/institution';
import type { Snapshot, SnapshotTrigger } from '@/models/snapshot';
import type { VaultCatalogs } from '@/models/vaultCatalogs';
import { retainReferencedCryptocurrencies } from '@/onlineMetadata/merge';
import { changedSinceSnapshot, dueSnapshot, snapshotComparison, snapshotPeriodStart, type SnapshotSchedule } from '@/preferences/automaticSnapshots';
import { decodeVaultDocument, type VaultDocument } from '@/storage/vaultCodec';
import { createPlainVault, savePlainVault, type PlainVaultEnvelopeV1 } from '@/storage/vaultEnvelope';
import { createVaultEnvelope, loadVaultEnvelope, saveVaultEnvelope } from '@/storage/vaultRepository';
import { updateAssetRevisions } from './assetRevisions';

export const VaultStateLoading = 'loading';
export const VaultStateReady = 'ready';
export const VaultStateLocked = 'locked';
export const VaultStateError = 'error';

type VaultState =
  | {
      status: typeof VaultStateLoading;
    }
  //
  | ({
      status: typeof VaultStateReady;
      envelope: PlainVaultEnvelopeV1;
    } & VaultDocument)
  //
  | {
      status: typeof VaultStateLocked;
    }
  //
  | {
      status: typeof VaultStateError;
    };

export async function loadInitialVaultState(): Promise<VaultState> {
  let envelope = await loadVaultEnvelope();

  if (envelope === null) {
    const candidate = createPlainVault();

    try {
      await createVaultEnvelope(candidate);
      envelope = candidate;
    } catch (error) {
      // Another tab may have created the vault after our initial read.
      if (!(error instanceof DOMException) || error.name !== 'ConstraintError') {
        throw error;
      }

      envelope = await loadVaultEnvelope();

      if (envelope === null) {
        throw new Error('Vault was not found after concurrent creation.', { cause: error });
      }
    }
  }

  if (!('payload' in envelope)) {
    return { status: VaultStateLocked };
  }

  const document = decodeVaultDocument(envelope.payload);

  return { status: VaultStateReady, envelope, ...document };
}

export function useVault(schedule?: SnapshotSchedule, onlineCryptocurrencies: readonly CustomCryptocurrency[] = []) {
  const [autoSnapshotFailed, setAutoSnapshotFailed] = useState(false);
  const [state, setState] = useState<VaultState>({ status: VaultStateLoading });

  const [savingVault, setSavingVault] = useState(false);
  const [saveVaultError, setSaveVaultError] = useState('');
  const saveInProgress = useRef(false);
  const mounted = useRef(false);
  const currentState = useRef(state);
  const automaticSuppression = useRef<{ currency: string; start: number } | null>(null);

  useEffect(() => {
    mounted.current = true;
    let cancelled = false;

    async function initialize() {
      try {
        const nextState = await loadInitialVaultState();

        if (!cancelled) {
          currentState.current = nextState;
          setState(nextState);
        }
      } catch {
        if (!cancelled) {
          const errorState: VaultState = { status: VaultStateError };
          currentState.current = errorState;
          setState(errorState);
        }
      }
    }

    void initialize();

    return () => {
      cancelled = true;
      mounted.current = false;
    };
  }, []);

  async function saveAssets(
    assets: readonly Asset[],
    customAssetTypes?: readonly CustomAssetType[],
    snapshots?: readonly Snapshot[],
    automatic = false,
    customInstitutions?: readonly Institution[],
    catalogs?: VaultCatalogs
  ): Promise<boolean> {
    const current = currentState.current;
    if (!mounted.current || current.status !== VaultStateReady || saveInProgress.current) {
      return false;
    }

    saveInProgress.current = true;
    setSavingVault(true);
    if (!automatic) {
      setSaveVaultError('');
    }

    try {
      const at = Date.now();
      const assetsChanged = assets !== current.assets;
      if (snapshots === undefined && assetsChanged) {
        assets = updateAssetRevisions(assets, current.assets, at);
      }
      const rates = effectiveExchangeRates(catalogs ?? current.catalogs, schedule?.customRates ?? {});
      const comparison = snapshotComparison(assets, rates);
      let history = snapshots;
      if (!automatic && history === undefined && schedule && schedule.interval !== 'off' && assetsChanged) {
        const total = formatCurrencyTotal(assets, rates, schedule.currency);
        if (total !== null && changedSinceSnapshot(comparison, current.snapshots, at)) {
          const start = snapshotPeriodStart(schedule.interval, at, schedule.cycleStartDay);
          const previous = current.snapshots.findLast(
            (item) => item.currency === schedule.currency && item.trigger === 'assetsChanged' && item.at >= start && item.at <= at
          );
          history = [
            ...current.snapshots.filter((item) => item !== previous),
            { at, total, currency: schedule.currency, rate: rates[schedule.currency], comparison, trigger: 'assetsChanged' },
          ];
        }
      }
      const candidate = savePlainVault(
        current.envelope,
        assets,
        customAssetTypes,
        history,
        customInstitutions,
        retainReferencedCryptocurrencies(assets, catalogs ?? current.catalogs, onlineCryptocurrencies)
      );

      await saveVaultEnvelope(candidate, current.envelope.revision);

      if (mounted.current) {
        const nextState: VaultState = {
          status: VaultStateReady,
          envelope: candidate,
          ...decodeVaultDocument(candidate.payload),
        };
        currentState.current = nextState;
        setAutoSnapshotFailed(false);
        setState(nextState);
      }
      return true;
    } catch (error) {
      if (mounted.current) {
        if (automatic) {
          setAutoSnapshotFailed(true);
        } else {
          setSaveVaultError(error instanceof Error ? error.message : 'Failed to save vault.');
        }
      }
      return false;
    } finally {
      saveInProgress.current = false;
      if (mounted.current) {
        setSavingVault(false);
      }
    }
  }

  async function saveCustomAssetTypes(types: readonly CustomAssetType[]): Promise<boolean> {
    const current = currentState.current;
    if (current.status !== VaultStateReady) {
      return false;
    }
    try {
      assertUnusedAssetTypes(current.assets, current.customAssetTypes, types);
    } catch (error) {
      setSaveVaultError(error instanceof Error ? error.message : 'Cannot delete asset type.');
      return false;
    }
    return saveAssets(current.assets, types);
  }

  async function saveCustomInstitutions(institutions: readonly Institution[]): Promise<boolean> {
    const current = currentState.current;
    if (current.status !== VaultStateReady) {
      return false;
    }
    const deleted = current.customInstitutions.filter((item) => !institutions.some((next) => next.id === item.id));
    if (current.assets.some((asset) => asset.institution && deleted.some((item) => item.id === asset.institution!.id))) {
      setSaveVaultError('Cannot delete an institution in use.');
      return false;
    }
    // Update embedded snapshots on rename without changing the institution identity.
    const assets = current.assets.map((asset) => {
      const institution = institutions.find((item) => asset.institution && item.id === asset.institution.id);
      return institution ? { ...asset, institution } : asset;
    });
    return saveAssets(assets, undefined, undefined, false, institutions);
  }

  async function saveCustomUnits(units: readonly CustomUnitType[]): Promise<boolean> {
    const current = currentState.current;
    if (current.status !== VaultStateReady) {
      return false;
    }
    const deleted = (current.catalogs.unitTypes ?? []).filter((item) => !units.some((next) => next.id === item.id));
    if (deleted.some((item) => current.assets.some((asset) => asset.unitType === item.id) || current.customAssetTypes.some((type) => type.unit === item.id))) {
      setSaveVaultError('Cannot delete a unit in use.');
      return false;
    }
    return saveAssets(current.assets, undefined, undefined, false, undefined, { ...current.catalogs, unitTypes: [...units] });
  }

  async function saveCryptocurrencies(cryptocurrencies: readonly CustomCryptocurrency[]): Promise<boolean> {
    const current = currentState.current;
    if (current.status !== VaultStateReady) {
      return false;
    }
    const deleted = (current.catalogs.cryptocurrencies ?? []).filter((item) => !cryptocurrencies.some((next) => next.code === item.code));
    if (deleted.some((item) => current.assets.some((asset) => asset.currency === item.code))) {
      setSaveVaultError('Cannot delete a cryptocurrency in use.');
      return false;
    }
    return saveAssets(current.assets, undefined, undefined, false, undefined, { ...current.catalogs, cryptocurrencies: [...cryptocurrencies] });
  }

  async function saveFiatCurrencies(fiatCurrencies: readonly CustomFiatCurrency[]): Promise<boolean> {
    const current = currentState.current;
    if (current.status !== VaultStateReady) {
      return false;
    }
    const deleted = (current.catalogs.fiatCurrencies ?? []).filter((item) => !fiatCurrencies.some((next) => next.code === item.code));
    if (deleted.some((item) => current.assets.some((asset) => asset.currency === item.code))) {
      setSaveVaultError('Cannot delete a fiat currency in use.');
      return false;
    }
    return saveAssets(current.assets, undefined, undefined, false, undefined, { ...current.catalogs, fiatCurrencies: [...fiatCurrencies] });
  }

  async function saveCustomExchangeRates(rates: CustomExchangeRates): Promise<boolean> {
    const current = currentState.current;
    if (current.status !== VaultStateReady) {
      return false;
    }
    try {
      const exchangeRates = validateCustomRates(rates);
      const saved = await saveAssets(current.assets, undefined, undefined, false, undefined, { ...current.catalogs, exchangeRates });
      return saved;
    } catch {
      setSaveVaultError('Invalid exchange rates.');
      return false;
    }
  }

  async function clearSnapshotHistory(): Promise<boolean> {
    const current = currentState.current;
    if (current.status !== VaultStateReady) {
      return false;
    }
    const previous = automaticSuppression.current;
    if (schedule && schedule.interval !== 'off') {
      automaticSuppression.current = { currency: schedule.currency, start: snapshotPeriodStart(schedule.interval, Date.now(), schedule.cycleStartDay) };
    }
    const saved = await saveAssets(current.assets, undefined, []);
    if (!saved) {
      automaticSuppression.current = previous;
    }
    return saved;
  }

  async function captureDueSnapshot(trigger: SnapshotTrigger): Promise<void> {
    const current = currentState.current;
    automaticSuppression.current = null;
    if (!schedule || current.status !== VaultStateReady || document.hidden || saveInProgress.current) {
      return;
    }
    const snapshot = dueSnapshot(
      { ...schedule, customRates: effectiveExchangeRates(current.catalogs, schedule.customRates) },
      current.assets,
      current.snapshots,
      Date.now(),
      trigger
    );
    if (snapshot) {
      await saveAssets(current.assets, undefined, [...current.snapshots, snapshot], true);
    }
  }

  const lastCurrency = useRef<string | undefined>(undefined);
  const cycleStartDay = schedule?.cycleStartDay;
  const interval = schedule?.interval;
  const currency = schedule?.currency;
  const customRates = schedule?.customRates;
  useEffect(() => {
    if (!interval || interval === 'off' || !currency || !customRates || state.status !== VaultStateReady) {
      setAutoSnapshotFailed(false);
      return;
    }
    const trigger: SnapshotTrigger =
      lastCurrency.current === undefined ? 'appLaunch' : lastCurrency.current !== currency ? 'primaryCurrencyChanged' : 'appForeground';
    lastCurrency.current = currency;
    const check = () => {
      // Ignore callbacks from an older revision while the next render is pending.
      if (document.hidden || state !== currentState.current || saveInProgress.current) {
        return;
      }
      const suppression = automaticSuppression.current;
      if (suppression?.currency === currency && suppression.start === snapshotPeriodStart(interval, Date.now(), cycleStartDay)) {
        return;
      }
      const snapshot = dueSnapshot(
        {
          interval,
          currency,
          cycleStartDay,
          customRates: effectiveExchangeRates(state.catalogs, customRates),
        },
        state.assets,
        state.snapshots,
        Date.now(),
        trigger
      );
      if (snapshot) {
        void saveAssets(state.assets, undefined, [...state.snapshots, snapshot], true);
      } else {
        setAutoSnapshotFailed(false);
      }
    };
    check();
    // Recheck after sleep and across local calendar boundaries without long browser timers.
    const timer = window.setInterval(check, 60000);
    const resume = () => {
      automaticSuppression.current = null;
      check();
    };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('pageshow', resume);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('pageshow', resume);
    };
  }, [state, interval, currency, customRates, cycleStartDay]);

  return {
    state,
    autoSnapshotFailed,
    savingVault,
    saveVaultError,
    saveAssets,
    saveCustomAssetTypes,
    saveCustomInstitutions,
    saveCustomUnits,
    saveFiatCurrencies,
    saveCryptocurrencies,
    captureDueSnapshot,
    clearSnapshotHistory,
    saveCustomExchangeRates,
  };
}
