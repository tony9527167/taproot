import { cryptocurrencyRates, type CustomCryptocurrency } from './models/cryptocurrency';
import type { CustomUnitType, VaultCatalogs } from './models/customUnitType';
import type { Institution } from './models/institution';
import { dueSnapshot, type SnapshotSchedule } from './automaticSnapshots';
import type { Snapshot } from './models/snapshot';
import { assertUnusedAssetTypes, type CustomAssetType } from './models/customAssetType';
import { decodeVaultDocument } from './storage/vaultCodec';
import { useEffect, useRef, useState } from 'preact/hooks';

import type { Asset } from './models/asset';

import { createPlainVault, savePlainVault, type PlainVaultEnvelopeV1 } from './storage/vaultEnvelope';
import { createVaultEnvelope, loadVaultEnvelope, saveVaultEnvelope } from './storage/vaultRepository';

export const VaultStateLoading = 'loading';
export const VaultStateReady = 'ready';
export const VaultStateLocked = 'locked';
export const VaultStateError = 'error';

type VaultState =
  | {
      status: typeof VaultStateLoading;
    }
  //
  | {
      status: typeof VaultStateReady;
      envelope: PlainVaultEnvelopeV1;
      assets: Asset[];
      customAssetTypes: CustomAssetType[];
      snapshots: Snapshot[];
      customInstitutions?: Institution[];
      catalogs?: VaultCatalogs;
    }
  //
  | {
      status: typeof VaultStateLocked;
    }
  //
  | {
      status: typeof VaultStateError;
      message: string;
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

  return {
    status: VaultStateReady,
    envelope,
    ...decodeVaultDocument(envelope.payload),
  };
}

export function useVault(schedule?: SnapshotSchedule) {
  const [autoSnapshotFailed, setAutoSnapshotFailed] = useState(false);
  const [state, setState] = useState<VaultState>({ status: VaultStateLoading });

  const [savingVault, setSavingVault] = useState(false);
  const [saveVaultError, setSaveVaultError] = useState('');
  const saveInProgress = useRef(false);
  const mounted = useRef(false);
  const currentState = useRef(state);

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
      } catch (error) {
        if (!cancelled) {
          const errorState: VaultState = {
            status: VaultStateError,
            message: error instanceof Error ? error.message : 'Failed to load vault.',
          };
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
    if (!automatic) setSaveVaultError('');

    try {
      const candidate = savePlainVault(current.envelope, assets, customAssetTypes, snapshots, customInstitutions, catalogs);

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
        if (automatic) setAutoSnapshotFailed(true);
        else setSaveVaultError(error instanceof Error ? error.message : 'Failed to save vault.');
      }
      return false;
    } finally {
      saveInProgress.current = false;
      if (mounted.current) setSavingVault(false);
    }
  }

  async function saveCustomAssetTypes(types: readonly CustomAssetType[]): Promise<boolean> {
    const current = currentState.current;
    if (current.status !== VaultStateReady) return false;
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
    if (current.status !== VaultStateReady) return false;
    const deleted = (current.customInstitutions ?? []).filter((item) => !institutions.some((next) => next.id === item.id));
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
    if (current.status !== VaultStateReady) return false;
    const deleted = (current.catalogs?.unitTypes ?? []).filter((item) => !units.some((next) => next.id === item.id));
    if (
      deleted.some(
        (item) => current.assets.some((asset) => asset.unitType === item.id) || current.customAssetTypes.some((type) => type.defaultUnitType === item.id)
      )
    ) {
      setSaveVaultError('Cannot delete a unit in use.');
      return false;
    }
    return saveAssets(current.assets, undefined, undefined, false, undefined, { ...current.catalogs, unitTypes: [...units] });
  }

  async function saveCryptocurrencies(cryptocurrencies: readonly CustomCryptocurrency[]): Promise<boolean> {
    const current = currentState.current;
    if (current.status !== VaultStateReady) return false;
    const deleted = (current.catalogs?.cryptocurrencies ?? []).filter((item) => !cryptocurrencies.some((next) => next.code === item.code));
    if (deleted.some((item) => current.assets.some((asset) => asset.currency === item.code))) {
      setSaveVaultError('Cannot delete a cryptocurrency in use.');
      return false;
    }
    return saveAssets(current.assets, undefined, undefined, false, undefined, { ...current.catalogs, cryptocurrencies: [...cryptocurrencies] });
  }

  const interval = schedule?.interval;
  const currency = schedule?.currency;
  const customRates = schedule?.customRates;
  useEffect(() => {
    if (!interval || interval === 'off' || !currency || !customRates || state.status !== VaultStateReady || !state.assets.length) {
      setAutoSnapshotFailed(false);
      return;
    }
    const check = () => {
      // Ignore callbacks from an older revision while the next render is pending.
      if (document.hidden || state !== currentState.current || saveInProgress.current) return;
      const snapshot = dueSnapshot(
        { interval, currency, customRates: { ...cryptocurrencyRates(state.catalogs?.cryptocurrencies), ...customRates } },
        state.assets,
        state.snapshots,
        Date.now()
      );
      if (snapshot) void saveAssets(state.assets, undefined, [...state.snapshots, snapshot], true);
      else setAutoSnapshotFailed(false);
    };
    check();
    // Recheck after sleep and across local calendar boundaries without long browser timers.
    const timer = window.setInterval(check, 60000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pageshow', check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pageshow', check);
    };
  }, [state, interval, currency, customRates]);

  return {
    state,
    autoSnapshotFailed,
    savingVault,
    saveVaultError,
    saveAssets,
    saveCustomAssetTypes,
    saveCustomInstitutions,
    saveCustomUnits,
    saveCryptocurrencies,
  };
}
