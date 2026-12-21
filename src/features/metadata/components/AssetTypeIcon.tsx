import { indexCatalogEntries } from '../../../models/catalogEntries';
import assetTypesEntries from '../../../../metadata/asset-types.json';
import { Banknote, Bitcoin, Car, ChartNoAxesCombined, Gem, House, Landmark, Laptop, Package, Shapes } from 'lucide-preact';
import type { AssetType, BuiltinAssetType } from '../../../models/assetType';

const assetTypes = indexCatalogEntries(assetTypesEntries, 'id');

const icons = {
  banknote: Banknote,
  landmark: Landmark,
  'chart-no-axes-combined': ChartNoAxesCombined,
  bitcoin: Bitcoin,
  house: House,
  car: Car,
  gem: Gem,
  laptop: Laptop,
  package: Package,
  shapes: Shapes,
};

export function AssetTypeIcon({ type }: { type: AssetType }) {
  const Icon = Object.hasOwn(assetTypes, type) ? icons[assetTypes[type as BuiltinAssetType].icon as keyof typeof icons] : Shapes;

  return <Icon size={20} aria-hidden="true" />;
}
