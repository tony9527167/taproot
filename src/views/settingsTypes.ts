import type { CustomCryptocurrency } from '../models/cryptocurrency';
import type { CustomUnitType, VaultCatalogs } from '../models/customUnitType';
import type { Institution } from '../models/institution';
import type { SnapshotInterval } from '../automaticSnapshots';
import type { Snapshot } from '../models/snapshot';
import type { CustomAssetType } from '../models/customAssetType';
import type { CustomExchangeRates } from '../finance/customExchangeRates';
import type { BuiltinAssetCurrency } from '../models/assetCurrency';
import type { HomeRegion } from '../homeRegion';
import type { Asset } from '../models/asset';

export interface SettingsViewProps {
  snapshotInterval?: SnapshotInterval;
  onSnapshotIntervalChange?: (interval: SnapshotInterval) => void;
  catalogs?: VaultCatalogs;
  onSaveCryptocurrencies?: (cryptocurrencies: readonly CustomCryptocurrency[]) => Promise<boolean>;
  onSaveUnits?: (units: readonly CustomUnitType[]) => Promise<boolean>;
  snapshots?: readonly Snapshot[];
  customInstitutions?: readonly Institution[];
  onSaveInstitutions?: (institutions: readonly Institution[]) => Promise<boolean>;
  customAssetTypes?: readonly CustomAssetType[];
  onSaveAssetTypes?: (types: readonly CustomAssetType[]) => Promise<boolean>;
  customRates?: CustomExchangeRates;
  onSaveRates?: (rates: CustomExchangeRates) => void;
  primaryCurrency?: BuiltinAssetCurrency;
  onPrimaryCurrencyChange?: (currency: BuiltinAssetCurrency) => void;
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
