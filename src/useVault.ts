import { useEffect, useState } from 'preact/hooks';

import type { Asset } from './models/asset';

import { createPlainVault, openPlainVault, type PlainVaultEnvelopeV1 } from './storage/vaultEnvelope';
import { create, load } from './storage/vaultRepository';

type VaultState =
  | {
      status: 'loading';
    }
  //
  | {
      status: 'ready';
      envelope: PlainVaultEnvelopeV1;
      assets: Asset[];
    }
  //
  | {
      status: 'locked';
    }
  //
  | {
      status: 'error';
      message: string;
    };

export async function loadInitialVaultState(): Promise<VaultState> {
  let envelope = await load();

  if (envelope === null) {
    const candidate = createPlainVault();

    try {
      await create(candidate);
      envelope = candidate;
    } catch (error) {
      // Another tab may have created the vault after our initial read.
      if (!(error instanceof DOMException) || error.name !== 'ConstraintError') {
        throw error;
      }

      envelope = await load();

      if (envelope === null) {
        throw new Error('Vault was not found after concurrent creation.', { cause: error });
      }
    }
  }

  if (!('payload' in envelope)) {
    return { status: 'locked' };
  }

  return {
    status: 'ready',
    envelope,
    assets: openPlainVault(envelope),
  };
}

export function useVault() {
  const [state, setState] = useState<VaultState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        const nextState = await loadInitialVaultState();

        if (!cancelled) {
          setState(nextState);
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            status: 'error',
            message: error instanceof Error ? error.message : 'Failed to load vault.',
          });
        }
      }
    }

    void initialize();

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
