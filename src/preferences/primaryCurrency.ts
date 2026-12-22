import { defaultCurrency } from '@/configs';
import type { AssetCurrency } from '@/models/assetCurrency';
import { isMetadataIdentifier } from '@/models/metadataIdentifier';

const STORAGE_KEY = 'taproot.primaryCurrency';

export function isPrimaryCurrency(value: unknown): value is AssetCurrency {
  return isMetadataIdentifier(value);
}

export function readPrimaryCurrency(): AssetCurrency {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isPrimaryCurrency(saved)) {
      return saved;
    }
  } catch {
    // Fall back to USD when storage is unavailable.
  }
  return defaultCurrency;
}

export function savePrimaryCurrency(currency: AssetCurrency): void {
  if (!isPrimaryCurrency(currency)) {
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEY, currency);
  } catch {
    // The preference remains usable in memory for this session.
  }
}
