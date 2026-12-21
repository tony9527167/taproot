import type { CustomExchangeRates } from '@/finance/customExchangeRates';
import type { Asset } from '@/models/asset';
import type { BuiltinFiatCurrency } from '@/models/assetCurrency';
import type { CustomCryptocurrency } from '@/models/cryptocurrency';
import type { CustomAssetType } from '@/models/customAssetType';
import type { CustomUnitType } from '@/models/customUnitType';
import type { CustomFiatCurrency } from '@/models/fiatCurrency';
import type { Institution } from '@/models/institution';
import type { Snapshot } from '@/models/snapshot';
import type { VaultCatalogs } from '@/models/vaultCatalogs';
import type { SnapshotCycleDay, SnapshotInterval } from '@/preferences/automaticSnapshots';
import type { HomeRegion } from '@/preferences/homeRegion';

export interface SettingsViewProps {
  snapshotInterval?: SnapshotInterval;
  snapshotCycleDay?: SnapshotCycleDay;
  onSnapshotCycleDayChange?: (day: SnapshotCycleDay) => void;
  onClearHistory?: () => Promise<boolean>;
  onSnapshotIntervalChange?: (interval: SnapshotInterval) => void;
  catalogs?: VaultCatalogs;
  onSaveFiatCurrencies?: (fiatCurrencies: readonly CustomFiatCurrency[]) => Promise<boolean>;
  onSaveCryptocurrencies?: (cryptocurrencies: readonly CustomCryptocurrency[]) => Promise<boolean>;
  onSaveUnitTypes?: (units: readonly CustomUnitType[]) => Promise<boolean>;
  snapshots?: readonly Snapshot[];
  customInstitutions?: readonly Institution[];
  onSaveInstitutions?: (institutions: readonly Institution[]) => Promise<boolean>;
  customAssetTypes?: readonly CustomAssetType[];
  onSaveAssetTypes?: (types: readonly CustomAssetType[]) => Promise<boolean>;
  customRates?: CustomExchangeRates;
  onSaveRates?: (rates: CustomExchangeRates) => void | Promise<boolean>;
  primaryCurrency?: BuiltinFiatCurrency;
  onPrimaryCurrencyChange?: (currency: BuiltinFiatCurrency) => void;
  homeRegion?: HomeRegion;
  onHomeRegionChange?: (region: HomeRegion) => void;
  assets: readonly Asset[];
  savingVault: boolean;
  saveVaultError: string;
  saveAssets: (
    assets: readonly Asset[],
    customAssetTypes?: readonly CustomAssetType[],
    snapshots?: readonly Snapshot[],
    automatic?: boolean,
    customInstitutions?: readonly Institution[],
    catalogs?: VaultCatalogs
  ) => Promise<boolean>;
}
