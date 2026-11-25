import { useEffect, useRef, useState } from 'preact/hooks';

import type { Asset } from './models/asset';

import { createPlainVault, readPlainVaultAssets, savePlainVault, type PlainVaultEnvelopeV1 } from './storage/vaultEnvelope';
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
    assets: readPlainVaultAssets(envelope),
  };
}

export function useVault() {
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

  async function saveAssets(assets: readonly Asset[]): Promise<boolean> {
    const current = currentState.current;
    if (!mounted.current || current.status !== VaultStateReady || saveInProgress.current) {
      return false;
    }

    saveInProgress.current = true;
    setSavingVault(true);
    setSaveVaultError('');

    try {
      const candidate = savePlainVault(current.envelope, assets);
      const savedAssets = readPlainVaultAssets(candidate);
      await saveVaultEnvelope(candidate, current.envelope.revision);

      if (mounted.current) {
        const nextState: VaultState = {
          status: VaultStateReady,
          envelope: candidate,
          assets: savedAssets,
        };
        currentState.current = nextState;
        setState(nextState);
      }
      return true;
    } catch (error) {
      if (mounted.current) {
        setSaveVaultError(error instanceof Error ? error.message : 'Failed to save vault.');
      }
      return false;
    } finally {
      saveInProgress.current = false;
      if (mounted.current) setSavingVault(false);
    }
  }

  return { state, savingVault, saveVaultError, saveAssets };
}
